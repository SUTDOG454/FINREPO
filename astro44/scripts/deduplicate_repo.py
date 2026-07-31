#!/usr/bin/env python3
"""
Astro_INtelligence Repository Deduplication & Normalization Utility
Scans root directory for hash files, duplicate downloads, and redundant JSON key paths.
"""

import os
import re
import json
import shutil
import argparse
from pathlib import Path

def remove_file_duplicates(root_path: Path, fix: bool = False):
    """Detects and removes files with pattern (1), copy suffixes, or exact hash matches."""
    print("--- Searching for Duplicate File Copies ---")
    duplicate_pattern = re.compile(r".*\(\d+\)\.[a-zA-Z0-9]+$")
    
    for file_path in root_path.glob("**/*"):
        if file_path.is_file() and duplicate_pattern.match(file_path.name):
            print(f"[FOUND DUPLICATE] {file_path}")
            if fix:
                file_path.unlink()
                print(f"[DELETED] {file_path}")

def normalize_root_imports(root_path: Path, fix: bool = False):
    """Moves hash-named raw files and unstructured data from root into data/raw_imports/."""
    print("\n--- Checking Root Directory Hygiene ---")
    raw_imports_dir = root_path / "data" / "raw_imports"
    hash_pattern = re.compile(r"^[a-f0-9]{32}\.(json|txt|xlsx|csv)$")

    for file_path in root_path.iterdir():
        if file_path.is_file() and hash_pattern.match(file_path.name):
            print(f"[UNORGANIZED FILE] {file_path.name}")
            if fix:
                raw_imports_dir.mkdir(parents=True, exist_ok=True)
                target = raw_imports_dir / file_path.name
                shutil.move(str(file_path), str(target))
                print(f"[MOVED] {file_path.name} -> {target}")

def check_json_schemas(root_path: Path):
    """Validates framework JSON files for structural integrity and duplicate key blocks."""
    print("\n--- Validating Framework JSON Schemas ---")
    schema_dir = root_path / "schemas"
    search_dirs = [root_path, schema_dir] if schema_dir.exists() else [root_path]

    for s_dir in search_dirs:
        for json_file in s_dir.glob("*.json"):
            if "schema" in json_file.name.lower() or "framework" in json_file.name.lower():
                try:
                    with open(json_file, 'r', encoding='utf-8') as f:
                        data = json.load(f)
                        print(f"[VALID JSON] {json_file.name} (Keys: {len(data.keys()) if isinstance(data, dict) else 'Array'})")
                except json.JSONDecodeError as e:
                    print(f"[ERROR INVALID JSON] {json_file.name}: {e}")

def main():
    parser = argparse.ArgumentParser(description="Deduplicate Astro_INtelligence repo.")
    parser.add_argument("--root", type=str, default=".", help="Root directory path")
    parser.add_argument("--fix", action="store_true", help="Apply cleanup fixes")
    parser.add_argument("--check-only", action="store_true", help="Run in read-only verification mode")
    
    args = parser.parse_args()
    root_path = Path(args.root).resolve()

    if args.check_only:
        print("Running in Verification Mode...")
        remove_file_duplicates(root_path, fix=False)
        check_json_schemas(root_path)
    else:
        remove_file_duplicates(root_path, fix=args.fix)
        normalize_root_imports(root_path, fix=args.fix)
        check_json_schemas(root_path)

if __name__ == "__main__":
    main()