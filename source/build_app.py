"""Builds the installable app from index.html (the same source the claude.ai page uses).

    python3 build_app.py      ->  app/   (upload the whole folder to any https host)

join.html is the page other players open to enter their own calls. It borrows its styles and
a few functions from index.html (the // <shared ...> blocks).

openings.js draws the neon sign, the opening animations and the menu's artwork, and makes their sounds.

holdem.js is the rules of betting in Texas Holdem and holdem-ui.js its screens, for the host and for players' phones.

winner-scene.js is the winner's cut scene. Players' phones load it only when somebody looks at their own.

score-sounds.js is the right and wrong call sounds on the Score page; the recorded ones are the MP3s in app-parts/.

Needs app-parts/: the Caveat, Bowlby One, Tilt Neon and Knewave fonts, icon-1024.png, peerjs.min.js, paho-mqtt.min.js, qrcode.js and the licences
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
<meta name="apple-mobile-web-app-title" content="Keep Score"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#070304"><meta name="robots" content="noindex">""", html)
assert n == 1
swap("</style>", """
@font-face{font-family:Caveat;font-weight:500;src:url(caveat-500.woff2) format("woff2")}
@font-face{font-family:Caveat;font-weight:700;src:url(caveat-700.woff2) format("woff2")}
/* full screen: keep clear of the notch and the home bar */
html{background:var(--bg)}
body::before{content:"";position:fixed;inset:0 0 auto;height:calc(env(safe-area-inset-top));background:var(--red);z-index:9}
body:has(.tricks)::before{background:#041019}
.felt{padding-top:calc(.875rem + env(safe-area-inset-top))}
.felt,.set,.sheet{padding-left:max(1rem,4vw,env(safe-area-inset-left));padding-right:max(1rem,4vw,env(safe-area-inset-right))}
.set,.sheet{padding-bottom:calc(3rem + env(safe-area-inset-bottom))}
/* with the ticker on, it is the one that keeps clear of the clock */
/* iPads report a shorter status bar than they draw, so on the Home Screen the ticker starts a little lower than asked */
:root{--clock:env(safe-area-inset-top)}@media(min-height:500px){:root.home{--clock:max(36px,env(safe-area-inset-top) + 10px)}}
.air body::before{content:none}.air .felt{padding-top:.875rem}.np{box-sizing:content-box;padding-top:var(--clock);padding-left:max(1rem,4vw,env(safe-area-inset-left));padding-right:max(1rem,4vw,env(safe-area-inset-right))}
.air .felt.hand{padding-bottom:1rem}.air .show{min-height:max(4.5rem,16dvh)}
.air .felt:last-child,.air .felt.hand{min-height:calc(100dvh - var(--np) - var(--clock))}
/* the menu of games keeps clear of the clock too */
#ks{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}.air #ks{padding-top:calc(var(--np) + var(--clock))}.menu body::before{content:none}
button{-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
</style>""")
swap("</body>", """<script>
if('serviceWorker' in navigator){const had=navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)location.reload()});navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{})}
navigator.storage?.persist?.();
</script></body>""")
(out / "index.html").write_text(html, encoding="utf-8")

join = (here / "join.html").read_text(encoding="utf-8")
shared = re.findall(r"// <shared [a-z]+>\n(.*?)// </shared>", html, re.S)
assert len(shared) == 8 and join.count("/*STYLE*/") == join.count("/*SHARED*/") == 1
join = join.replace("/*STYLE*/", re.search(r"<style>(.*?)</style>", html, re.S)[1]).replace("/*SHARED*/", "".join(shared))
(out / "join.html").write_text(join, encoding="utf-8")

sounds = sorted(p.name for p in parts.glob("*.mp3"))
for name in ("openings.js", "winner-scene.js", "holdem.js", "holdem-ui.js", "score-sounds.js"):
    shutil.copyfile(here / name, out / name)
for name in ("bowlby-one.woff2", "tilt-neon.woff2", "knewave.woff2", "caveat-500.woff2", "caveat-700.woff2", "OFL.txt", "OFL-knewave.txt", "peerjs.min.js", "peerjs-LICENSE.txt", "qrcode.js", "paho-mqtt.min.js", "paho-mqtt-LICENSE.txt", *sounds):
    shutil.copyfile(parts / name, out / name)
icon = Image.open(parts / "icon-1024.png").convert("RGB")
for size in (180, 192, 512):
    icon.resize((size, size), Image.LANCZOS).save(out / f"icon-{size}.png")

(out / "manifest.webmanifest").write_text(json.dumps({
    "id": "./", "name": "Keep Score", "short_name": "Keep Score", "start_url": "./", "scope": "./",
    "display": "standalone", "background_color": "#070304", "theme_color": "#070304",
    "icons": [{"src": f"icon-{s}.png", "sizes": f"{s}x{s}", "type": "image/png", "purpose": p}
              for s in (192, 512) for p in ("any", "maskable")],
}, indent=1))

files = ["index.html", "join.html", "openings.js", "winner-scene.js", "holdem.js", "holdem-ui.js", "bowlby-one.woff2", "tilt-neon.woff2", "knewave.woff2", "peerjs.min.js", "paho-mqtt.min.js", "qrcode.js", "manifest.webmanifest", "caveat-500.woff2", "caveat-700.woff2", "icon-180.png", "icon-192.png", "icon-512.png", "score-sounds.js", *sounds]
version = hashlib.sha256(b"".join((out / f).read_bytes() for f in files)).hexdigest()[:10]
(out / "sw.js").write_text("""// Keeps the whole app on the phone so it opens with no signal. Made by build_app.py.
const CACHE='ohshit-%s',FILES=%s;
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ohshit-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.open(CACHE).then(c=>c.match(e.request.mode==='navigate'&&!/join[.]html$/.test(new URL(e.request.url).pathname)?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
""" % (version, json.dumps(["./"] + files[1:])))
print("built", version, sum(p.stat().st_size for p in out.iterdir()) // 1024, "KB")
