"""Write a SHA-256 MANIFEST.json for a vendored directory.

Usage: python -I scripts/write_manifest.py <vendor_dir> <source_repo> <source_commit> [excluded ...]

Run once, when vendoring. The hash tests read the manifest; they never rewrite it.
"""
import hashlib
import json
import sys
from pathlib import Path


def main():
    root = Path(sys.argv[1])
    repo, commit = sys.argv[2], sys.argv[3]
    excluded = sys.argv[4:]
    hashes = {
        p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
        for p in sorted(root.rglob("*"))
        if p.is_file() and p.name != "MANIFEST.json"
    }
    manifest = {"excluded": excluded, "sha256": hashes, "source_commit": commit, "source_repo": repo}
    (root / "MANIFEST.json").write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"{len(hashes)} files hashed into {root / 'MANIFEST.json'}")


if __name__ == "__main__":
    main()
