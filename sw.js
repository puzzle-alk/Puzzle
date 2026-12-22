/* النسخة المحفوظة تبقى كما هي حتى يضغط المستخدم «تحديث» */
const CACHE='rd-app'; /* لا تغيّر هذا الاسم: index.html يستخدمه */
const ASSETS=['manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png'];
const FONTS=/fonts\.(googleapis|gstatic)\.com$/;
const PAGE=new URL('index.html',self.registration.scope).href;

self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    if(!await c.match(PAGE)){
      const r=await fetch(PAGE,{cache:'no-store'});
      if(!r.ok)throw new Error('install failed');
      await c.put(PAGE,r);
    }
    await c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k.startsWith('puzzles-')).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim())
));

self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET'||url.hostname==='api.github.com'||url.searchParams.has('fresh'))return;
  const bare=url.origin+url.pathname;
  const isPuzzles=url.pathname.endsWith('/puzzles.json');
  const isPage=bare===PAGE||bare===self.registration.scope;
  const isFont=FONTS.test(url.hostname);
  if(!isPuzzles&&!isFont&&url.origin!==location.origin)return;
  if(isPage&&url.searchParams.has('_'))return; /* فحص وجود تحديث */
  const key=isPage?PAGE:isFont?req.url:bare;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    const hit=await c.match(key);
    if(hit)return hit;
    const r=await fetch(req);
    if(r.ok||(isFont&&r.type==='opaque'))await c.put(key,r.clone());
    return r;
  })());
});
