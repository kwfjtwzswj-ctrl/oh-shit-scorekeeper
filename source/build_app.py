"""Builds the installable app from index.html (the same source the claude.ai page uses).

    python3 build_app.py      ->  app/   (upload the whole folder to any https host)

Needs app-parts/: caveat-500.woff2, caveat-700.woff2, icon-1024.png, OFL.txt
"""
import hashlib, json, pathlib, re, shutil
from PIL import Image

here = pathlib.Path(__file__).parent
parts, out = here / "app-parts", here / "app"
out.mkdir(exist_ok=True)

html = (here / "index.html").read_text(encoding="utf-8")


def swap(old, new):
    global html
    assert html.count(old) == 1, f"expected once in index.html: {old[:60]}"
    html = html.replace(old, new)


swap('<html lang="en">', '<html lang="en" data-app>')
swap('content="width=device-width,initial-scale=1">', 'content="width=device-width,initial-scale=1,viewport-fit=cover">')
html, n = re.subn(r'<link href="https://fonts\.googleapis[^>]*>', """<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Oh Shit"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#b90f2b"><meta name="robots" content="noindex">""", html)
assert n == 1
swap("</style>", """
@font-face{font-family:Caveat;font-weight:500;src:url(caveat-500.woff2) format("woff2")}
@font-face{font-family:Caveat;font-weight:700;src:url(caveat-700.woff2) format("woff2")}
/* full screen: keep clear of the notch and the home bar */
html{background:var(--bg)}
body::before{content:"";position:fixed;inset:0 0 auto;height:env(safe-area-inset-top);background:var(--red);z-index:9}
body:has(.tricks)::before{background:light-dark(#231a1c,#3a2f32)}
.felt{padding-top:calc(14px + env(safe-area-inset-top))}
.felt,.set,.sheet{padding-left:max(16px,4vw,env(safe-area-inset-left));padding-right:max(16px,4vw,env(safe-area-inset-right))}
.set,.sheet{padding-bottom:calc(48px + env(safe-area-inset-bottom))}
button{-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
</style>""")
swap("</body>", """<script>
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
navigator.storage?.persist?.();
</script></body>""")
(out / "index.html").write_text(html, encoding="utf-8")

for name in ("caveat-500.woff2", "caveat-700.woff2", "OFL.txt"):
    shutil.copyfile(parts / name, out / name)
icon = Image.open(parts / "icon-1024.png").convert("RGB")
for size in (180, 192, 512):
    icon.resize((size, size), Image.LANCZOS).save(out / f"icon-{size}.png")

(out / "manifest.webmanifest").write_text(json.dumps({
    "id": "./", "name": "Oh Shit scorekeeper", "short_name": "Oh Shit", "start_url": "./", "scope": "./",
    "display": "standalone", "background_color": "#b90f2b", "theme_color": "#b90f2b",
    "icons": [{"src": f"icon-{s}.png", "sizes": f"{s}x{s}", "type": "image/png", "purpose": p}
              for s in (192, 512) for p in ("any", "maskable")],
}, indent=1))

files = ["index.html", "manifest.webmanifest", "caveat-500.woff2", "caveat-700.woff2", "icon-180.png", "icon-192.png", "icon-512.png"]
version = hashlib.sha256(b"".join((out / f).read_bytes() for f in files)).hexdigest()[:10]
(out / "sw.js").write_text("""// Keeps the whole app on the phone so it opens with no signal. Made by build_app.py.
const CACHE='ohshit-%s',FILES=%s;
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ohshit-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.open(CACHE).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
""" % (version, json.dumps(["./"] + files[1:])))
print("built", version, sum(p.stat().st_size for p in out.iterdir()) // 1024, "KB")
