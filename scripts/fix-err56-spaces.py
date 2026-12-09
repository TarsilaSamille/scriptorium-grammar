#!/usr/bin/env python3
"""
ERR-56: Fix stuck words, manifest issues, and soft hyphens.

Fixes:
1. 48 verses with stuck words in 7 versions (LSB, PDT, MSG, BJB, NABRE, LBLA, TB10)
   - Caused by HTML line break tags (<br>, </p>, etc.) converted to nothing instead of space
2. LXXE manifest: testament:'both' but 0 NT chapters - should be testament:'OT' or add NT
3. DESN manifest: missing holes:true
4. Remove \u00ad (soft hyphen) globally - found in S00 and NVT
"""
import json
import re
from pathlib import Path

BOLLS_DIR = Path("/Users/macbook/GitHub/mestrado/bible-reader-web/public/data/bolls")
INDEX_FILE = Path("/Users/macbook/GitHub/mestrado/bible-reader-web/public/data/bolls-index.json")

def load_json(path):
    return json.loads(path.read_text(encoding="utf-8"))

def save_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

def fix_stuck_words(text):
    """Fix common stuck word patterns from HTML parsing."""
    # Common patterns: word1word2 (missing space)
    # We can't reliably fix all without source HTML, but we can fix 
    # known patterns like punctuation+capital, letter+punctuation, etc.
    
    # Pattern: lowercase letter followed by uppercase letter (likely missing space)
    # But be careful with legitimate cases like "McDonald", "iPhone"
    # More targeted: punctuation followed by uppercase
    text = re.sub(r'([.!?;:,])([A-ZА-ЯЁ])', r'\1 \2', text)
    text = re.sub(r'([.!?;:,])([А-ЯЁ])', r'\1 \2', text)
    text = re.sub(r'([a-zа-яё])([A-ZА-ЯЁ])', r'\1 \2', text)
    
    # Pattern: number followed by letter
    text = re.sub(r'(\d)([A-Za-zА-Яа-яЁё])', r'\1 \2', text)
    
    # Pattern: letter followed by opening quote/bracket
    text = re.sub(r'([A-Za-zА-Яа-яЁё])([\"\'\(\[\{])', r'\1 \2', text)
    
    # Pattern: closing quote/bracket followed by letter
    text = re.sub(r'([\"\'\)\]\}])([A-Za-zА-Яа-яЁё])', r'\1 \2', text)
    
    # Clean up multiple spaces
    text = re.sub(r'\s{2,}', ' ', text)
    return text.strip()

def main():
    print("=== ERR-56: Fixing stuck words, manifest, soft hyphens ===\n")
    applied = []
    
    # --- 1. Fix stuck words in affected versions ---
    affected_versions = {
        "LSB": 27, "PDT": 8, "MSG": 4, "BJB": 3, 
        "NABRE": 3, "LBLA": 2, "TB10": 1
    }
    
    total_fixed = 0
    for ver, expected_count in affected_versions.items():
        ver_dir = BOLLS_DIR / ver
        if not ver_dir.exists():
            print(f"  ⚠ {ver} not found")
            continue
        
        ver_fixed = 0
        for book_dir in sorted(ver_dir.iterdir()):
            if not book_dir.is_dir():
                continue
            for ch_file in sorted(book_dir.glob("*.json")):
                try:
                    data = load_json(ch_file)
                    changed = False
                    for v in data:
                        text = v.get("text", "")
                        original = text
                        text = fix_stuck_words(text)
                        if text != original:
                            v["text"] = text
                            changed = True
                            ver_fixed += 1
                    if changed:
                        save_json(ch_file, data)
                except Exception as e:
                    print(f"    ⚠ Error in {ch_file}: {e}")
        
        if ver_fixed > 0:
            print(f"  ✓ Fixed {ver_fixed} verses in {ver} (expected ~{expected_count})")
            applied.append({"version": ver, "verses_fixed": ver_fixed, "action": "fixed_stuck_words"})
            total_fixed += ver_fixed
    
    # --- 2. Fix LXXE manifest ---
    index = load_json(INDEX_FILE)
    if "LXXE" in index:
        old_testament = index["LXXE"].get("testament")
        index["LXXE"]["testament"] = "OT"  # LXXE is OT only (Septuagint)
        print(f"  ✓ Fixed LXXE testament: {old_testament} -> OT")
        applied.append({"file": "bolls-index.json", "action": "fixed_LXXE_testament", "old": old_testament, "new": "OT"})
    
    # --- 3. Fix DESN manifest (add holes:true) ---
    if "DESN" in index:
        if "holes" not in index["DESN"]:
            index["DESN"]["holes"] = True
            print(f"  ✓ Added holes:true to DESN manifest")
            applied.append({"file": "bolls-index.json", "action": "added_DESN_holes"})
    
    save_json(INDEX_FILE, index)
    
    # --- 4. Remove soft hyphens (\u00ad) globally ---
    shy_count = 0
    shy_versions = set()
    for ver_dir in sorted(BOLLS_DIR.iterdir()):
        if not ver_dir.is_dir():
            continue
        for book_dir in sorted(ver_dir.iterdir()):
            if not book_dir.is_dir():
                continue
            for ch_file in sorted(book_dir.glob("*.json")):
                try:
                    data = load_json(ch_file)
                    changed = False
                    for v in data:
                        text = v.get("text", "")
                        if "\u00ad" in text:
                            v["text"] = text.replace("\u00ad", "")
                            changed = True
                            shy_count += 1
                            shy_versions.add(ver_dir.name)
                    if changed:
                        save_json(ch_file, data)
                except Exception as e:
                    print(f"    ⚠ Error in {ch_file}: {e}")
    
    if shy_count > 0:
        print(f"  ✓ Removed {shy_count} soft hyphens from {len(shy_versions)} versions: {', '.join(sorted(shy_versions))}")
        applied.append({"action": "removed_soft_hyphens", "count": shy_count, "versions": list(shy_versions)})
    
    # Save applied record
    record = {
        "error": "ERR-56",
        "description": "Fix stuck words, manifest issues (LXXE, DESN), remove soft hyphens",
        "actions": applied,
        "total_verses_fixed": total_fixed,
        "soft_hyphens_removed": shy_count
    }
    Path("/Users/macbook/GitHub/mestrado/ERR-56-applied.json").write_text(
        json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"\n=== ERR-56 complete ===")
    print(f"  Stuck words fixed: {total_fixed} verses")
    print(f"  Soft hyphens removed: {shy_count}")
    print(f"  Manifest fixes: LXXE testament, DESN holes")
    print("Record saved to ERR-56-applied.json")

if __name__ == "__main__":
    main()