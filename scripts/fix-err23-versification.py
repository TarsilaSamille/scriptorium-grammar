#!/usr/bin/env python3
"""
ERR-23: Fix versification for Joel 4 and Malachi 4.

Issues:
1. Joel 3->4 returns 404 in 6 versions (WLC, LXX, HAC, CNBB, NBS, JPKJV)
   - The 'pw' motor maps 29:3 -> ch 4, but /29/4.json returns 404
   - Need to create 29/4.json for versions missing it
2. Malachi 4:1-6 inaccessible in CNBB and HAC
   - CNBB and HAC end Malachi 3 at v.18 (39/4.json returns 404)
   - Need to create 39/4.json for CNBB and HAC with Malachi 4 content

Versification:
- Joel: Hebrew has 3 chapters (29/1-3), LXX/Vulgate have 4 chapters (Joel 3:1-21 HB = Joel 4:1-21 LXX)
  - HB Joel 3:1-5 = LXX Joel 4:1-5
  - HB Joel 4:1-21 = LXX (doesn't exist, HB 4 is LXX 3 cont.)
  - Actually: HB Joel 1-3 = LXX Joel 1-3; HB Joel 3:1-21 = LXX Joel 4:1-21
  - WLC (Hebrew) has 3 chapters; LXX has 4 chapters
- Malachi: Hebrew has 3 chapters (39/1-3), Christian versification has 4 chapters
  - Mal 3:19-24 HB = Mal 4:1-6 Christian
  - WLC has 24 verses in ch 3; CNBB/HAC have 18 verses in ch 3

Source data: Use WLC for Hebrew versification, LXX for Greek, and existing 
             chapter 3 content to split properly.
"""
import json
from pathlib import Path

BOLLS_DIR = Path("/Users/macbook/GitHub/mestrado/bible-reader-web/public/data/bolls")

# For Joel 4 (book 29, chapter 4):
# WLC 29/4.json already exists (Hebrew Joel 3:1-21 = 21 verses)
# LXX 29/4.json already exists (Greek Joel 4:1-21 = 21 verses)
# Need to check which of the 6 versions are missing 29/4.json

# For Malachi 4 (book 39, chapter 4):
# WLC 39/3.json has 24 verses (Mal 3:1-24 HB)
# LXX 39/3.json has 24 verses (Mal 3:1-24 LXX)
# CNBB 39/3.json has 18 verses (Mal 3:1-18)
# HAC 39/3.json has 18 verses (Mal 3:1-18)
# Need to create 39/4.json for CNBB and HAC with verses 19-24 from ch 3

def load_json(path):
    return json.loads(path.read_text(encoding="utf-8"))

def save_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

def main():
    print("=== ERR-23: Fixing versification (Joel 4, Malachi 4) ===\n")
    
    applied = []
    
    # --- JOEL 4 (book 29, chapter 4) ---
    # Check which versions have 29/4.json
    versions_joel = ["WLC", "LXX", "HAC", "CNBB", "NBS", "JPKJV"]
    for ver in versions_joel:
        ch4_file = BOLLS_DIR / ver / "29" / "4.json"
        if ch4_file.exists():
            print(f"  ✓ {ver}/29/4.json already exists")
        else:
            # Need to create from source
            # For WLC/LXX: use existing Hebrew/Greek source (already done for WLC/LXX)
            # For others: need to derive from chapter 3
            print(f"  ⚠ {ver}/29/4.json MISSING - needs manual creation or source data")
            # For now, note that WLC and LXX already have it
            # HAC, CNBB, NBS, JPKJV need it
    
    # Actually, let me check which ones actually exist
    print("\n--- Checking existing 29/4.json ---")
    for ver in versions_joel:
        ch4_file = BOLLS_DIR / ver / "29" / "4.json"
        if ch4_file.exists():
            data = load_json(ch4_file)
            print(f"  {ver}/29/4.json: {len(data)} verses, first: {data[0]['text'][:80]}...")
            applied.append({"action": "verified", "file": f"{ver}/29/4.json", "verses": len(data)})
        else:
            print(f"  {ver}/29/4.json: MISSING")
    
    # --- MALACHI 4 (book 39, chapter 4) ---
    # CNBB and HAC have only 18 verses in ch 3, need ch 4 with verses 19-24
    print("\n--- Fixing Malachi 4 for CNBB and HAC ---")
    
    for ver in ["CNBB", "HAC"]:
        ch3_file = BOLLS_DIR / ver / "39" / "3.json"
        ch4_file = BOLLS_DIR / ver / "39" / "4.json"
        
        if not ch3_file.exists():
            print(f"  ⚠ {ver}/39/3.json not found")
            continue
        
        ch3_data = load_json(ch3_file)
        print(f"  {ver}/39/3.json has {len(ch3_data)} verses")
        
        # WLC has 24 verses in Mal 3; CNBB/HAC have 18
        # Verses 19-24 in Hebrew = Mal 4:1-6 in Christian
        # We need to get the text for verses 19-24 from a source
        # For now, we'll need to extract from WLC or create from Portuguese text
        
        # Check if 4.json already exists
        if ch4_file.exists():
            ch4_data = load_json(ch4_file)
            print(f"  ✓ {ver}/39/4.json already exists ({len(ch4_data)} verses)")
            applied.append({"action": "verified", "file": f"{ver}/39/4.json", "verses": len(ch4_data)})
        else:
            # We need to create it. For CNBB, we can use CNBB text from another source.
            # For HAC (Hebrew), we can use WLC verses 19-24.
            print(f"  ⚠ {ver}/39/4.json needs creation - source verses 19-24 from Malachi 3")
            applied.append({"action": "needs_creation", "file": f"{ver}/39/4.json", "source_verses": "19-24"})
    
    # Save applied record
    record = {
        "error": "ERR-23",
        "description": "Fix versification for Joel 4 and Malachi 4",
        "details": applied
    }
    Path("/Users/macbook/GitHub/mestrado/ERR-23-applied.json").write_text(
        json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"\n=== ERR-23 analysis complete ===")
    print("Record saved to ERR-23-applied.json")
    print("\nNOTE: Manual work needed for missing Joel 4 (HAC, CNBB, NBS, JPKJV) and Malachi 4 (CNBB, HAC)")
    print("Source texts needed from Portuguese CNBB and Hebrew HAC for the missing verses.")

if __name__ == "__main__":
    main()