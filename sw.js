// Keeps the whole app on the phone so it opens with no signal. Made by build_app.py.
const CACHE='ohshit-dc9906c167',FILES=["./", "join.html", "openings.js", "winner-scene.js", "bowlby-one.woff2", "tilt-neon.woff2", "knewave.woff2", "peerjs.min.js", "paho-mqtt.min.js", "qrcode.js", "manifest.webmanifest", "caveat-500.woff2", "caveat-700.woff2", "icon-180.png", "icon-192.png", "icon-512.png"];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ohshit-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.open(CACHE).then(c=>c.match(e.request.mode==='navigate'&&!/join[.]html$/.test(new URL(e.request.url).pathname)?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
