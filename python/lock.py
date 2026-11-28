# Makes requirements.txt and build.txt, beside it: the Python packages the tool's two Russian voice models run on
# (AGENTS.md, "Offline"), each at one version, each file with its sha256, as `setup` installs them (src/python.ts).
# It asks pip what it would install for WANTED, installs nothing, and writes what pip answers. Run it when a
# version below changes, with the network on, by the Python the packages are for (3.12, on Windows):
#   py -3.12 python/lock.py
import json
import os
import subprocess
import sys
import tempfile

# The models' own programs, and the torch they were tried with: its build for CUDA 12.6, from PyTorch's index.
# transformers and accelerate are as qwen-tts 0.1.1 pins them, so that the second model shares the environment.
WANTED = [
    "f5-tts==1.2.0",
    "ruaccent==1.6.0",
    "soundfile",
    "torch==2.12.0+cu126",
    "torchaudio==2.11.0+cu126",
    "transformers==4.57.3",
    "accelerate==1.12.0",
]
# What builds the few packages that are published as sources alone: installed first, so their build is pinned too.
BUILD = ["setuptools", "wheel"]
INDEX = "https://download.pytorch.org/whl/cu126"

here = os.path.dirname(os.path.abspath(__file__))


def main() -> None:
    if sys.version_info[:2] != (3, 12) or sys.platform != "win32":
        sys.exit("the packages are pinned for Python 3.12 on Windows: run this by that Python")
    with tempfile.TemporaryDirectory() as tmp:
        report = os.path.join(tmp, "report.json")
        pip = [sys.executable, "-m", "pip", "install", "--dry-run", "--ignore-installed", "--no-input", "--disable-pip-version-check", "--quiet"]
        subprocess.run([*pip, "--report", report, "--extra-index-url", INDEX, *WANTED, *BUILD], check=True)
        installed = json.load(open(report, encoding="utf-8"))["install"]
    rows = {}
    for item in installed:
        name, version = item["metadata"]["name"], item["metadata"]["version"]
        info = item["download_info"]
        rows[name.lower().replace("_", "-")] = (f"{name}=={version} --hash=sha256:{info['archive_info']['hashes']['sha256']}", info["url"].endswith(".whl"))
    built = sorted(name for name, (_, wheel) in rows.items() if not wheel)
    head = "# Made by lock.py, beside it, and not by hand: what `setup` installs for the tool's Russian voice models.\n"
    with open(os.path.join(here, "build.txt"), "w", encoding="utf-8", newline="\n") as out:
        out.write(head + f"# What builds the packages published as sources alone ({', '.join(built)}): installed first.\n")
        out.writelines(rows[name][0] + "\n" for name in BUILD)
    with open(os.path.join(here, "requirements.txt"), "w", encoding="utf-8", newline="\n") as out:
        out.write(head + f"# For Python 3.12 on Windows, torch for CUDA 12.6. {len(rows)} packages, asked for: {', '.join(WANTED)}.\n")
        out.write(f"--extra-index-url {INDEX}\n")
        out.writelines(rows[name][0] + "\n" for name in sorted(rows))
    print(f"{len(rows)} packages, {len(built)} of them built from their sources: {', '.join(built)}")


main()
