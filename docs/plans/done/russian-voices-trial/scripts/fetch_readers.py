# A trial, not part of the tool: the first minutes of a section read by each of LibriVox's Russian readers tried for a
# voice, from archive.org (each recording is in the public domain; who reads a section is LibriVox's catalogue's
# word, refs/librivox/meta). Only a file's first 3 MB are asked for: three minutes at 128 kbps, six at 64.
# Writes refs/librivox/<key>.mp3 (the piece as fetched), <key>.wav (its first 170 s; 24 kHz, mono) and
# refs/librivox/candidates.json: for each key the reader, the book, the section and the file.
#   python scripts/fetch_readers.py
import json
import os
import subprocess
import sys
import urllib.parse
import urllib.request

sys.stdout.reconfigure(encoding="utf-8")
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
folder = os.path.join(root, "refs/librivox")

# key, the reader as LibriVox names them, the archive.org item, the section's file without its bitrate, the book
READERS = [
    ("yakovlev", "Yakovlev Valery", "white_nights_librivox", "1-fm-dostoevsky-belye-nochi-night1", "Достоевский, «Белые ночи», ночь первая"),
    ("chulsky", "Mark Chulsky", "yuletide_stories_1812_librivox", "yuletidestories_01_leskov", "Лесков, «Святочные рассказы», «Дух госпожи Жанлис»"),
    ("anyanov", "Vladimir Anyanov", "teachingsofchrist_1204_librivox", "teachingsofchrist_1_tolstoy", "Толстой, «Учение Христа, изложенное для детей»"),
    ("kazbek", "Kazbek", "vekhi_2011_librivox", "vekhi_01_various", "«Вехи», предисловие"),
    ("xenium5", "Xenium5", "belkintales_1406_librivox", "belkintales_01_pushkin", "Пушкин, «Повести Белкина», «Выстрел»"),
    ("solokha", "Anastasiia Solokha", "yaponskienarodnyeskazki_1607_librivox", "yaponskienarodnyeskazki_01_fyodorov-davydov", "«Японские народные сказки», «Краб и обезьяна»"),
    ("sukhaya", "Лена Сухая", "russianfairytales1_2007_librivox", "russianfairytales1_01_afanasyev", "Афанасьев, «Народные русские сказки», «Лиса»"),
    ("ponomarenko", "Hanna Ponomarenko", "russianfairytales1_2007_librivox", "russianfairytales1_12_afanasyev", "Афанасьев, «Народные русские сказки», «Норка-зверь»"),
    ("belova", "Elizaveta Belova", "russianfairytales1_2007_librivox", "russianfairytales1_13_afanasyev", "Афанасьев, «Народные русские сказки», «Василиса-Поповна»"),
    ("vakhter", "Vladimir Vakhter", "russianfairytales1_2007_librivox", "russianfairytales1_14_afanasyev", "Афанасьев, «Народные русские сказки», «Разбойники»"),
    ("mytcul", "Anna Mytcul", "russianfairytales1_2007_librivox", "russianfairytales1_15_afanasyev", "Афанасьев, «Народные русские сказки», «Сказка о злой жене»"),
    ("seregina", "Galina Seregina", "russianfairytales1_2007_librivox", "russianfairytales1_16_afanasyev", "Афанасьев, «Народные русские сказки», «Сказка о правде и кривде»"),
    ("strekalov", "Alex Strekalov", "russianfairytales1_2007_librivox", "russianfairytales1_17_afanasyev", "Афанасьев, «Народные русские сказки», «Василий Буславич»"),
    ("sivokhina", "Евгения Сивохина", "selkuncikimysinyjcar_2210_librivox", "selkuncikimysinyjcar_03_gofman", "Гофман, «Щелкунчик и мышиный царь», «Щелкунчик»"),
    ("seremet", "Victor Seremet", "childhood_2312_librivox", "detstvo_02_tolstoy", "Толстой, «Детство», глава II"),
    ("sosnovskaya", "Anna Sosnovskaya", "childhood_2312_librivox", "detstvo_23_tolstoy", "Толстой, «Детство», глава XXIII"),
    ("myltsev", "Alexander Myltsev", "childhood_2312_librivox", "detstvo_21_tolstoy", "Толстой, «Детство», глава XXI"),
    ("missoksana", "MissOksana", "childhood_2312_librivox", "detstvo_22_tolstoy", "Толстой, «Детство», глава XXII"),
    ("helga35", "Helga35", "childhood_2312_librivox", "detstvo_08_tolstoy", "Толстой, «Детство», глава VIII"),
    ("honcharyk", "T.Honcharyk", "selkuncikimysinyjcar_2210_librivox", "selkuncikimysinyjcar_01_gofman", "Гофман, «Щелкунчик и мышиный царь», «Рождественский вечер»"),
]

out = {}
for key, reader, item, base, book in READERS:
    meta = json.load(open(os.path.join(folder, "meta", f"{item}.json"), encoding="utf-8"))
    names = [f["name"] for f in meta["files"]]
    name = next((n for n in (f"{base}_128kb.mp3", f"{base}.mp3", f"{base}_64kb.mp3") if n in names), None)
    if not name:
        print(f"{key}: none of {base}'s files is in {item}")
        continue
    mp3 = os.path.join(folder, f"{key}.mp3")
    if not os.path.exists(mp3):
        url = f"https://archive.org/download/{item}/{urllib.parse.quote(name)}"
        with urllib.request.urlopen(urllib.request.Request(url, headers={"Range": "bytes=0-2999999"}), timeout=120) as got:
            data = got.read()
        open(mp3, "wb").write(data)
    wav = os.path.join(folder, f"{key}.wav")
    done = subprocess.run(["ffmpeg", "-y", "-v", "error", "-t", "170", "-i", mp3, "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", wav], capture_output=True, text=True)
    seconds = os.path.getsize(wav) / 48000 if os.path.exists(wav) else 0
    out[key] = {"reader": reader, "item": item, "file": name, "book": book, "page": f"https://archive.org/details/{item}"}
    print(f"{key}: {name}, {os.path.getsize(mp3)} bytes, {seconds:.0f} s{'  ' + done.stderr.strip()[:120] if done.stderr.strip() else ''}", flush=True)
json.dump(out, open(os.path.join(folder, "candidates.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
