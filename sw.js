// Offline support. Files badalne par VERSION barha dein.
const VERSION='yooin-v5';
const FILES=["./", "index.html", "admin.html", "staff.html", "style.css", "theme.js", "app.js", "admin.js", "staff.js", "common.js", "fb.js", "seed.js", "firebase-config.js", "manifest.json", "assets/logo.png", "assets/icon-192.png", "assets/icon-512.png", "assets/pizza.jpg", "assets/burger.jpg", "assets/roll.jpg", "assets/d1.jpg", "assets/d2.jpg", "assets/d3.jpg", "assets/d4.jpg", "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js", "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js", "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js", "https://fonts.googleapis.com/css2?family=Lilita+One&family=Poppins:wght@400;500;600;700&display=swap"];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION)
  .then(c=>Promise.allSettled(FILES.map(u=>c.add(new Request(u,{cache:'reload'})))))
  .then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys()
  .then(k=>Promise.all(k.filter(n=>n.startsWith('yooin-')&&n!==VERSION).map(n=>caches.delete(n))))
  .then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET')return;
  const own=url.origin===location.origin;
  const lib=(url.hostname==='www.gstatic.com'&&url.pathname.startsWith('/firebasejs/'))||url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com';
  if(!own&&!lib)return;
  if(own&&(url.searchParams.has('check')||url.pathname.endsWith('/check.html')||url.pathname.endsWith('/check')))return;
  e.respondWith(caches.open(VERSION).then(async c=>{
    const hit=await c.match(req,{ignoreSearch:own,ignoreVary:true});
    if(hit&&lib)return hit;
    // saved file foran do, peeche se naya le lo
    const net=fetch(req,own?{cache:'no-cache'}:{}).then(async r=>{if(r.ok)await c.put(req,r.clone());return r});
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}
    return net;
  }));
});
