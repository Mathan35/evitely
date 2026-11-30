from pathlib import Path

p = Path(r"C:\Users\Abcom\Sites\wedding-invitation\resources\js\components\marketing\site-previews\site-header-nav.tsx")
t = p.read_text(encoding="utf-8")
old = "<header className={cn(shell,"
new = "<header ref={headerRef} className={cn(shell,"
if old not in t:
    raise SystemExit("pattern not found")
p.write_text(t.replace(old, new), encoding="utf-8")
print("patched", t.count(old), "headers")
