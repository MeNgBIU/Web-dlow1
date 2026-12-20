"""Build dist/dlow-market-vps.zip, the folder to copy to the VPS. Only the listed program files are packed.

    npm run market:pack
"""
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
FILES = ["README.md", "RUNBOOK-KH.md", "requirements.txt", "config.example.json"]
PATTERNS = ["*.cmd", "dlow_market/*.py", "vps/*.ps1"]  # never config.json, bridge.secret, the terminal, logs or tests

if __name__ == "__main__":
    out = HERE / "dist" / "dlow-market-vps.zip"
    out.parent.mkdir(exist_ok=True)
    names = FILES + sorted(f.relative_to(HERE).as_posix() for p in PATTERNS for f in HERE.glob(p))
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for n in names:
            data = (HERE / n).read_bytes()
            if n.endswith((".cmd", ".ps1")):  # Windows wants its own line ends in scripts
                data = data.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
            z.writestr("market-data/" + n, data)
    print(f"{out}: {len(names)} files")
