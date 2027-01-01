const C='ledger-v24',F=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png','./privacy.html'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('./index.html'))))});

self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():clients.openWindow('./index.html')))});
self.addEventListener('periodicsync',e=>{if(e.tag!=='ledger-remind')return;e.waitUntil((async()=>{try{
const db=await new Promise((res,rej)=>{const q=indexedDB.open('ledger-db',1);q.onsuccess=()=>res(q.result);q.onerror=()=>rej()});
const v=await new Promise(r=>{const q=db.transaction('kv').objectStore('kv').get('snap');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)});
if(!v||!v.rm||!v.rm.on||!v.rm.dues)return;const n=new Date(),tm=new Date(n.getFullYear(),n.getMonth(),n.getDate()),names=[];
(v.rcv||[]).forEach(R=>{if(!R.due)return;const got=(v.tx||[]).filter(t=>t.t=='c'&&t.cid==R.id).reduce((s,t)=>s+t.a,0);if(R.amt>got&&Math.round((new Date(R.due+'T00:00')-tm)/864e5)<=1)names.push(R.name)});
(v.lia||[]).forEach(L=>{if(!(L.due>0))return;const paid=(v.tx||[]).filter(t=>t.t=='p'&&t.lid==L.id).reduce((s,t)=>s+t.a,0);if(L.amt<=paid)return;
const dm=(y,m)=>new Date(y,m+1,0).getDate();let d=new Date(n.getFullYear(),n.getMonth(),Math.min(L.due,dm(n.getFullYear(),n.getMonth())));if(d<tm)d=new Date(n.getFullYear(),n.getMonth()+1,Math.min(L.due,dm(n.getFullYear(),n.getMonth()+1)));
if(Math.round((d-tm)/864e5)<=1)names.push(L.name)});
if(names.length)await self.registration.showNotification('Ledger Me',{body:'Due soon: '+names.join(', '),icon:'icons/icon-192.png',tag:'ledger-due-'+tm.toISOString().slice(0,10)})}catch(x){}})())});
