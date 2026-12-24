const V='sd-fdc2173b9f-pa4-b22';const FILES=["index.html", "byeongryeok.html", "clients.html", "gsim.html", "icon-192.png", "icon-512.png", "icon-maskable.png", "inherit.html", "lib/chart.umd.js", "lib/html-to-image.js", "lib/html2canvas.min.js", "lib/jspdf.umd.min.js", "lib/pdf.min.js", "lib/pdf.worker.min.js", "lib/pptx-preview.umd.js", "lib/xlsx.full.min.js", "manifest.webmanifest", "medical.html", "nohu.html", "pension.html", "present.html", "renewal.html", "savings.html", "sdsync.js", "taxfree.html", "tool.html", "yakgwan.html"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>'./'+f))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==location.origin)return;
 if(u.pathname.includes('/crm/')||u.pathname.endsWith('/data.enc'))return; // 고객 자료는 항상 새로 받음 (캐시 안 함)
 if(e.request.mode==='navigate'){ // 화면은 새 것을 먼저 받고, 느리거나 인터넷이 없으면 보관한 것
  e.respondWith(new Promise((ok,no)=>{const old=()=>caches.match(e.request,{ignoreSearch:true});const t=setTimeout(()=>old().then(r=>r&&ok(r)),3000);
   fetch(e.request).then(x=>{clearTimeout(t);if(x&&x.ok){const y=x.clone();caches.open(V).then(c=>c.put(e.request,y));ok(x);}else old().then(r=>ok(r||x));}).catch(()=>{clearTimeout(t);old().then(r=>r?ok(r):no(new Error('offline')));});}));return;}
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>{const n=fetch(e.request).then(x=>{if(x&&x.ok){const y=x.clone();caches.open(V).then(c=>c.put(e.request,y));}return x;}).catch(()=>r);return r||n;}));});
