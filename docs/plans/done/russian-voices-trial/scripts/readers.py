# A trial, not part of the tool: LibriVox's recordings in Russian, as archive.org lists them (refs/librivox/search.json),
# by who reads each: a recording read by one person names the reader in its description, "Read in Russian by <name>".
#   python scripts/readers.py            the readers, each with their recordings, the most downloaded first
import collections
import html
import json
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
docs = json.load(open(os.path.join(root, "refs/librivox/search.json"), encoding="utf-8"))["response"]["docs"]
by = collections.defaultdict(list)
none = 0
for d in docs:
    text = html.unescape(re.sub(r"<[^>]+>", " ", " ".join(d["description"]) if isinstance(d.get("description"), list) else d.get("description", "")))
    m = re.search(r"Read (?:in Russian )?by ([^.\n(]{2,60}?)(?:\.|\s{2,}|$|\()", text)
    if not m:
        none += 1
        continue
    by[m.group(1).strip()].append((d.get("downloads", 0), d["identifier"], d.get("title", ""), d.get("creator", "")))
print(f"{len(docs)} recordings, {none} with no one reader named, {len(by)} readers")
for reader, items in sorted(by.items(), key=lambda kv: -sum(i[0] for i in kv[1])):
    items.sort(reverse=True)
    print(f"{reader}: {len(items)} recordings, {sum(i[0] for i in items)} downloads")
    for downloads, identifier, title, creator in items[:3]:
        print(f"    {identifier} | {title} | {creator} | {downloads}")
