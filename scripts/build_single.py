from pathlib import Path
import re

root = Path(__file__).resolve().parent.parent
html = (root / "dist/index.html").read_text(encoding="utf-8")

js_match = re.search(r'<script[^>]*src="(/assets/[^"]+\.js)"', html)
css_match = re.search(r'<link[^>]*href="(/assets/[^"]+\.css)"', html)
if not js_match or not css_match:
    raise SystemExit("could not find built JS/CSS in dist/index.html")

js = (root / "dist" / js_match.group(1).lstrip("/")).read_text(encoding="utf-8")
css = (root / "dist" / css_match.group(1).lstrip("/")).read_text(encoding="utf-8")

js = js.replace("</script", "<\\/script")
html = re.sub(
    r'<script[^>]*src="[^"]+"[^>]*></script>',
    lambda _: '<script type="module">\n' + js + "\n</script>",
    html,
)
html = re.sub(
    r'<link rel="stylesheet"[^>]*>',
    lambda _: "<style>\n" + css + "\n</style>",
    html,
)

out = root / "dist-pages-single"
out.mkdir(exist_ok=True)
(out / "index.html").write_text(html, encoding="utf-8")
(out / "favicon.svg").write_bytes((root / "dist/favicon.svg").read_bytes())
for name in ("_worker.js", "_headers"):
    (out / name).write_bytes((root / "deploy" / "pages" / name).read_bytes())
print("html bytes:", len(html.encode("utf-8")))
print("remaining /assets/ refs:", html.count("/assets/"))
