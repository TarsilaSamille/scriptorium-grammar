#!/usr/bin/env python3
"""
ERR-35: Sanitização de títulos de perícope e marcadores [n] em textos bíblicos.

- RSV2CE: Remove títulos de perícope vazados no início dos versículos.
  Exemplo: "Crossing the Red Sea Then the Lord said to Moses,"
           → "Then the Lord said to Moses,"
           "Genealogy of Jesus the Messiah The book of the genealogy..."
           → "The book of the genealogy..."

  Estratégia: deteta um título de 2-8 palavras em estilo title-case (permitindo
  artigos/preposições minúsculas dentro do título, p. ex. "of", "the", "and"),
  sem vírgulas, seguido pelo texto real do versículo que começa com letra
  maiúscula e uma palavra típica de início de versículo bíblico. Fica com o
  título MAIS LONGO válido (evita cortar "Sin and" quando é "Sin and Its
  Punishment") e não engole uma palavra inicial de versículo (ex. "Then") no
  final do título.

  Não recupera cortes de texto-fonte que deixam o versículo a começar em
  minúscula (ex. Lv 1:1 "Lord called...", Ap 1:4 "in heaven..."), que exigiriam
  a fonte original da tradução.

- GNTD e NIVUK: Remove marcadores de nota de rodapé [n] vazados no texto.
  Exemplo: "universe,[1]" → "universe"
           "set you [32] free" → "set you free"
           "[33] God did" → "God did"

Uso:
  python3 sanitize-bibles-err35.py --public-dir ./bible-reader-web/public --dry-run
  python3 sanitize-bibles-err35.py --public-dir ./bible-reader-web/public
"""

import argparse
import json
import re
from pathlib import Path

# Marcador de nota de rodapé: [1], [32], etc.
FOOTNOTE_MARKER_RE = re.compile(r"\s*\[\d+\]\s*")

# Palavras que podem aparecer minúsculas DENTRO de um título de perícope
# (estilo title-case: "Genealogy of Jesus the Messiah", "Proclamation of John the Baptist").
_LOWER_ALLOWED_IN_TITLE = {
    "of", "the", "and", "at", "in", "to", "a", "an", "by", "with", "from", "for",
    "on", "or", "as", "is", "its", "upon", "into", "over", "under", "than", "vs",
    "per", "nor", "but", "yet", "so", "via",
}

# Palavras que tipicamente iniciam versículos bíblicos em inglês (o resto depois
# do título começa com uma dessas, com letra maiúscula).
_VERSE_STARTERS = {
    "in", "the", "and", "but", "then", "for", "now", "so", "or", "when", "if",
    "on", "at", "by", "with", "from", "to", "of", "a", "an", "as", "is", "it",
    "he", "she", "they", "we", "you", "i", "this", "that", "these", "those",
    "my", "your", "his", "her", "its", "our", "their", "there", "behold", "verily",
    "truly", "amen", "lo", "come", "go", "say", "said", "says", "hear", "listen",
    "see", "look", "blessed", "thus", "therefore", "however", "nevertheless",
    "indeed", "also", "even", "just", "only", "still", "yet", "already", "soon",
    "today", "tonight", "tomorrow", "here", "where", "when", "why", "how", "what",
    "who", "whom", "whose", "which", "whether", "no", "not", "never", "ever",
    "shall", "will", "would", "could", "should", "may", "might", "can", "must",
    "do", "does", "did", "have", "has", "had", "am", "are", "was", "were", "been",
    "being", "again",
}


def _clean(word: str) -> str:
    return word.strip("\",.!?;:()[]“”‘’")


def _is_title_word(word: str) -> bool:
    w = _clean(word)
    if not w:
        return False
    low = w.lower()
    if low in _LOWER_ALLOWED_IN_TITLE:
        return True
    return w[0].isupper() and (len(w) == 1 or w[1:].lower() == w[1:])


def _has_trailing_punct(word: str) -> bool:
    # Listas de nomes ("Reuben, Simeon,") trazem vírgula: não são títulos.
    return word.endswith((",", ";", ":", "—", "-")) or "," in word or ";" in word


def strip_pericope_title(text: str) -> str:
    """Remove título de perícope colado no início do versículo.

    Devolve apenas o texto do versículo (sem o título). Se não detetar título,
    devolve o texto inalterado.
    """
    words = text.split()
    if len(words) < 5:
        return text

    n = len(words)
    best = None  # (k, right_side, title)
    for k in range(2, min(8, n - 2) + 1):  # título de 2-8 palavras, deixa ≥2 no resto
        prefix = words[:k]
        if any(_has_trailing_punct(w) for w in prefix):
            continue
        if not all(_is_title_word(w) for w in prefix):
            continue
        # a última palavra do título não deve ser um iniciador de versículo
        if _clean(prefix[-1]).lower() in _VERSE_STARTERS:
            continue
        right = " ".join(words[k:])
        if not right or not right[0].isupper():
            continue
        first = _clean(right.split()[0]).lower()
        if first not in _VERSE_STARTERS:
            continue
        # Ficar com o título MAIS LONGO válido
        if best is None or k > best[0]:
            best = (k, right, " ".join(prefix))

    return best[1] if best else text


TRANSLATIONS_TO_FIX = {
    "RSV2CE": "pericope_title",     # Remove títulos de perícope
    "GNTD": "footnote_marker",      # Remove marcadores [n]
    "NIVUK": "footnote_marker",     # Remove marcadores [n]
}


def strip_footnote_markers(text: str) -> str:
    """Remove marcadores [n] do texto, limpando espaços duplos resultantes."""
    text = FOOTNOTE_MARKER_RE.sub(" ", text)
    text = re.sub(r"\s{2,}", " ", text)
    return text.strip()


def clean_verse_text(text: str, mode: str) -> str:
    if mode == "footnote_marker":
        return strip_footnote_markers(text)
    elif mode == "pericope_title":
        return strip_pericope_title(text)
    return text


def process_file(path: Path, mode: str, dry_run: bool) -> dict:
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, list):
        return {"skipped": True, "reason": "not a list"}

    changes = 0
    for item in data:
        if not isinstance(item, dict) or "text" not in item:
            continue
        original = item["text"]
        cleaned = clean_verse_text(original, mode)
        if cleaned != original:
            item["text"] = cleaned
            changes += 1

    if changes > 0 and not dry_run:
        path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    return {"changes": changes, "total_verses": len(data)}


def main():
    ap = argparse.ArgumentParser(description="ERR-35: Sanitize bible texts (pericope titles + footnote markers)")
    ap.add_argument("--public-dir", required=True, help="Diretório public/ contendo data/bolls")
    ap.add_argument("--dry-run", action="store_true", help="Simula sem gravar")
    args = ap.parse_args()

    pub = Path(args.public_dir)
    bolls_dir = pub / "data" / "bolls"

    total_changes = 0
    files_processed = 0

    if not bolls_dir.exists():
        print(f"ERRO: {bolls_dir} não encontrado")
        return

    for lang_dir in sorted(bolls_dir.iterdir()):
        if lang_dir.name not in TRANSLATIONS_TO_FIX:
            continue
        mode = TRANSLATIONS_TO_FIX[lang_dir.name]
        for jf in sorted(lang_dir.glob("*/*.json")):
            res = process_file(jf, mode, args.dry_run)
            if res.get("skipped"):
                continue
            if res["changes"] > 0:
                files_processed += 1
                total_changes += res["changes"]
                print(f"  {jf.relative_to(bolls_dir)}: {res['changes']} versículos corrigidos de {res['total_verses']}")

    mode_str = "DRY-RUN" if args.dry_run else "APLICADO"
    print(f"\n=== ERR-35 [{mode_str}] ===")
    print(f"Arquivos processados: {files_processed}")
    print(f"Versículos corrigidos: {total_changes}")


if __name__ == "__main__":
    main()
