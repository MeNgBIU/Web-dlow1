"""Build dist/angkor-mt5-vps.zip, the folder to copy to the VPS. Only the listed program files are packed.

    npm run mt5:pack
"""
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
FILES = ["README.md", "RUNBOOK-KH.md", "requirements.txt", "config.example.json"]
FOLDERS = {"angkor_mt5": "*.py", "tests": "*.py", "vps": "*.ps1"}  # never config.json, worker.secret, slots or logs

if __name__ == "__main__":
    out = HERE / "dist" / "angkor-mt5-vps.zip"
    out.parent.mkdir(exist_ok=True)
    names = FILES + [f.relative_to(HERE).as_posix() for d, p in FOLDERS.items() for f in sorted((HERE / d).glob(p))]
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for n in names:
            z.write(HERE / n, "mt5-connector/" + n)
    print(f"{out}: {len(names)} files")
