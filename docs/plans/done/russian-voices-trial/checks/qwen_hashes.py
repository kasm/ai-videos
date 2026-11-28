# A check, not part of the tool: each file the Qwen fine-tune is run from, as the trial fetched it, with its size and
# sha256; and what Hugging Face has at the pinned revision: a small file fetched again and compared, a big one's
# sha256 read from its headers (X-Linked-ETag). Prints the rows for src/qwen.ts.
#   python qwen_hashes.py <local model dir> <folder for README.md>
import hashlib
import os
import sys
import urllib.request

REPO = "siriusfreak/qwen3-tts-12hz-1.7b-ru-stress-cf"
REVISION = "c16b3af3db3095120efc1ebb73f6522442bcb3b1"
FILES = [
    "config.json", "generation_config.json", "merges.txt", "model.safetensors", "preprocessor_config.json", "tokenizer_config.json", "vocab.json",
    "speech_tokenizer/config.json", "speech_tokenizer/configuration.json", "speech_tokenizer/model.safetensors", "speech_tokenizer/preprocessor_config.json",
    "README.md",
]
local, extra = sys.argv[1], sys.argv[2]


def sha(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for piece in iter(lambda: f.read(1 << 22), b""):
            h.update(piece)
    return h.hexdigest()


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *_, **__):
        return None


for file in FILES:
    url = f"https://huggingface.co/{REPO}/resolve/{REVISION}/{file}"
    path = os.path.join(local, file)
    if not os.path.exists(path):
        path = os.path.join(extra, file)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        urllib.request.urlretrieve(url, path)
    size, digest = os.path.getsize(path), sha(path)
    if size > 10_000_000:
        # Its bytes are elsewhere: the first answer names them by their sha256.
        request = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "python-urllib"})
        try:
            answer = urllib.request.build_opener(NoRedirect).open(request)
        except urllib.error.HTTPError as err:
            answer = err
        theirs = (answer.headers.get("X-Linked-ETag") or "").strip('"')
        their_size = int(answer.headers.get("X-Linked-Size") or 0)
        same = theirs == digest and their_size == size
    else:
        data = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "python-urllib"})).read()
        same = hashlib.sha256(data).hexdigest() == digest and len(data) == size
    print(f'    "{file}": {{ size: {size}, sha256: "{digest}" }},{"" if same else "   // NOT what Hugging Face has"}', flush=True)
