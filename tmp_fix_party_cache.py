from pathlib import Path

p = Path("app/Support/DesignGallery.php")
t = p.read_text(encoding="utf-8")
idx = t.find("function partyCardDesigns")
if idx < 0:
    raise SystemExit("missing partyCardDesigns")
# Replace only the first cache after partyCardDesigns
end = idx + 1200
chunk = t[idx:end]
old = "        $cache = '?v=2';"
new = "        $cache = '?v=3';"
if old not in chunk:
    if new in chunk:
        print("already v3")
    else:
        raise SystemExit(repr(chunk[chunk.find("$cache") : chunk.find("$cache") + 40]))
else:
    t = t[:idx] + chunk.replace(old, new, 1) + t[end:]
    tmp = p.with_suffix(".php.tmp_pc")
    tmp.write_text(t, encoding="utf-8")
    tmp.replace(p)
    print("party cache -> v3")
