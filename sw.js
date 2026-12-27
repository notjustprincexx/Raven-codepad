const CACHE='raven-v4';
const SHELL=['/','/manifest.json','/icons/icon-192.png','/icons/icon-512.png'];
const CDN=/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|esm\.sh|fonts\.(googleapis|gstatic)\.com)$/;

self.addEventListener('install',()=>self.skipWaiting());

self.addEventListener('activate',e=>e.waitUntil(
  caches.keys()
    .then(k=>Promise.all(k.filter(n=>n.startsWith('raven-')&&n!==CACHE).map(n=>caches.delete(n))))
    .then(()=>self.clients.claim())
    .then(()=>caches.open(CACHE))
    .then(c=>Promise.allSettled(SHELL.map(u=>c.add(u))))
));

self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url),own=u.origin===location.origin;
  if(r.method!=='GET'||!(own||CDN.test(u.hostname)))return;
  const save=res=>{
    if(res.ok||res.type==='opaque'){
      const c=res.clone();
      e.waitUntil(caches.open(CACHE).then(x=>x.put(r.mode==='navigate'&&u.pathname==='/'?'/':r,c)));
    }
    return res;
  };
  if(own&&r.mode==='navigate'&&u.pathname==='/'){
    const fresh=fetch(r).then(save);
    e.waitUntil(fresh.catch(()=>{}));
    e.respondWith(caches.match('/').then(m=>m||fresh));
    return;
  }
  e.respondWith(own
    ?fetch(r).then(save).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('/'):Response.error())))
    :caches.match(r).then(m=>m||fetch(r).then(save)));
});