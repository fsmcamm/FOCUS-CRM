// الشبكة أولاً ليصل أي تحديث فوراً، والنسخة المخزنة عند انقطاع الإنترنت (لواجهة التطبيق فقط).
const CACHE='fs-v4';
const SHELL=['./','index.html','styles.css','app.js','config.js','manifest.webmanifest','logo.png','icon-192.png','icon-512.png','badge.png','cairo-arabic-wght-normal.woff2','cairo-latin-wght-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c));}return res;})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))));
});

self.addEventListener('push',e=>{
  let d={}; try{d=e.data.json();}catch(x){}
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title||'Focus Studio',{body:d.body||'',tag:d.tag||'fs',renotify:true,icon:'icon-192.png',badge:'badge.png',dir:'rtl',lang:'ar'}),
    self.clients.matchAll({type:'window'}).then(l=>l.forEach(c=>c.postMessage('fs-refresh')))
  ]));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
    const c=l.find(x=>x.url.startsWith(self.registration.scope));
    if(c){c.postMessage('fs-refresh');return c.focus();}
    return self.clients.openWindow('./');
  }));
});
