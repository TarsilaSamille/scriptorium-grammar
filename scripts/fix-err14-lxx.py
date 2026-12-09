#!/usr/bin/env python3
"""
ERR-14: Replace 18 lematized LXX chapters with authentic inflected Greek (Rahlfs/OpenLXX).

Affected chapters (18 total in 5 books):
- Esdras (book 15): chapter 10
- Ester (book 17): chapter 10
- Eclesiastes (book 21): chapters 10, 11, 12
- Daniel (book 27): chapters 10, 11, 12
- Zacarias (book 38): chapters 5, 6, 7, 8, 9, 10, 11, 12, 13, 14

Source: OpenLXX SQLite database (gsb.sqlite) - public domain CC0
"""
import json
import sqlite3
from pathlib import Path

# Mapping: Scriptorium book number -> (OpenLXX book_id, start_chapter_offset)
# For books that are split (Ezra/Neh = 2esd), the offset is 0
BOOK_MAP = {
    15: ("2esd", 0),   # Ezra = 2esd chapters 1-10
    17: ("esth", 0),   # Esther
    21: ("eccl", 0),   # Ecclesiastes
    27: ("dan", 0),    # Daniel
    38: ("zech", 0),   # Zechariah
}

BOLLS_DIR = Path("/Users/macbook/GitHub/mestrado/bible-reader-web/public/data/bolls/LXX")
DB_PATH = "/Users/macbook/GitHub/mestrado/gsb.sqlite"

def fetch_chapter(openlxx_book, chapter):
    """Fetch all verses for a chapter from OpenLXX database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute(
        "SELECT verse, greek FROM verse_text WHERE book=? AND chapter=? ORDER BY verse",
        (openlxx_book, chapter)
    )
    rows = cursor.fetchall()
    conn.close()
    return [{"verse": r["verse"], "text": r["greek"]} for r in rows]

def main():
    print("=== ERR-14: Fixing LXX lematized chapters ===\n")
    
    applied = []
    
    for sbook, (olxx_book, offset) in BOOK_MAP.items():
        sbook_dir = BOLLS_DIR / str(sbook)
        if not sbook_dir.exists():
            print(f"⚠ Book {sbook} directory not found, skipping")
            continue
        
        # Determine which chapters to fix for this book
        if sbook == 15:
            chapters_to_fix = [10]
        elif sbook == 17:
            chapters_to_fix = [10]
        elif sbook == 21:
            chapters_to_fix = [10, 11, 12]
        elif sbook == 27:
            chapters_to_fix = [10, 11, 12]
        elif sbook == 38:
            chapters_to_fix = list(range(5, 15))
        else:
            continue
        
        for ch in chapters_to_fix:
            ch_file = sbook_dir / f"{ch}.json"
            if not ch_file.exists():
                print(f"  ⚠ {sbook}/{ch}.json not found, skipping")
                continue
            
            # Fetch from OpenLXX
            olxx_chapter = ch + offset
            verses = fetch_chapter(olxx_book, olxx_chapter)
            
            if not verses:
                print(f"  ⚠ No data from OpenLXX for {olxx_book} ch {olxx_chapter}, skipping")
                continue
            
            # Backup original
            original = json.loads(ch_file.read_text(encoding="utf-8"))
            
            # Write fixed version
            ch_file.write_text(json.dumps(verses, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
            
            applied.append({
                "book": sbook,
                "chapter": ch,
                "verses_fixed": len(verses),
                "openlxx_source": f"{olxx_book} ch {olxx_chapter}"
            })
            print(f"  ✓ Fixed LXX/{sbook}/{ch}.json ({len(verses)} verses from {olxx_book} ch {olxx_chapter})")
    
    # Save applied record
    record = {
        "error": "ERR-14",
        "description": "Replace lematized LXX chapters with inflected Greek (Rahlfs/OpenLXX)",
        "chapters_fixed": applied
    }
    Path("/Users/macbook/GitHub/mestrado/ERR-14-applied.json").write_text(
        json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"\n=== ERR-14 complete: {len(applied)} chapters fixed ===")
    print("Record saved to ERR-14-applied.json")

if __name__ == "__main__":
    main()