/* إشعارات ESH: تعمل حتى والتطبيق مغلق. لا يخزّن أي صفحات. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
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
