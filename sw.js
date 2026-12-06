/* ESH: إشعارات + تشغيل فوري. يخزّن الواجهة والمكتبات فقط (لا بيانات ولا طلبات السيرفر). */
const V='esh-shell-v1';
const digest=async r=>{const b=await r.clone().arrayBuffer();return [...new Uint8Array(await crypto.subtle.digest('SHA-1',b))].map(x=>x.toString(16).padStart(2,'0')).join('')};
const HOSTS=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
const ASSET=/\.(png|svg|webmanifest|ico)$/i;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('esh-shell-')&&k!==V)await caches.delete(k);
  await self.clients.claim();
})()));
const keyFor=(url,nav)=>nav?new Request(self.registration.scope+'index.html'):new Request(url.origin+url.pathname);
async function swr(req,key,nav,ev){
  const cache=await caches.open(V),hit=await cache.match(key),old=hit&&nav?hit.clone():null;
  const net=fetch(req).then(async r=>{
    if(r&&(r.ok||r.type==='opaque')){
      let changed=false;
      if(nav&&hit&&r.type!=='opaque')changed=(await digest(old))!==(await digest(r));
      await cache.put(key,r.clone());
      /* إشعار التحديث فقط إذا تغيّر محتوى الصفحة فعلاً (لا نعتمد على ETag لأنه يختلف بين خوادم GitHub) */
      if(changed){await new Promise(ok=>setTimeout(ok,2500));(await self.clients.matchAll({type:'window'})).forEach(c=>c.postMessage({type:'esh-update'}))}
    }
    return r;
  }).catch(()=>null);
  if(ev)ev.waitUntil(net);
  if(hit)return hit;
  return (await net)||Response.error();
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url),same=url.origin===self.location.origin;
  if(same&&req.mode==='navigate'){e.respondWith(swr(req,keyFor(url,true),true,e));return}
  if(same&&url.pathname.startsWith(new URL(self.registration.scope).pathname)&&ASSET.test(url.pathname)){e.respondWith(swr(req,keyFor(url,false),false,e));return}
  if(HOSTS.includes(url.hostname))e.respondWith(swr(req,keyFor(url,false).url+url.search,false,e));
});
self.addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch(x){}
  e.waitUntil(self.registration.showNotification(d.title||'ESH',{body:d.body||'',icon:'esh-192.png',badge:'esh-192.png',
    dir:'rtl',lang:'ar',tag:d.id,vibrate:[120,60,120,60,250]}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
    const c=l.find(x=>x.url.startsWith(self.registration.scope));
    return c?c.focus():self.clients.openWindow('./');
  }));
});
