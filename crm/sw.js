// 화면만 보관(인터넷이 없어도 열림). 고객 자료는 보관하지 않고 항상 새로 받음
const V='sdcrm-22',F=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^sdcrm-/.test(x)&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||/\.enc$/.test(u.pathname))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const y=r.clone();caches.open(V).then(c=>c.put(e.request,y));}return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));});
