
const CACHE='sea-duel-v20';
const MIME={jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',png:'image/png',mp4:'video/mp4',mp3:'audio/mpeg',zip:'application/zip'};
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest'].map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&!k.startsWith('sea-duel-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
function b64bytes(t){const bin=atob(t.trim());const b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return b;}
async function decoded(url){
  const cache=await caches.open(CACHE);
  let hit=await cache.match(url.href);
  if(hit) return hit;
  let r=await fetch(url.href+'.b64.txt',{cache:'no-cache'}); let text='';
  if(r.ok){ text=await r.text(); } else {
    for(let i=0;;i++){ const pr=await fetch(url.href+'.b64.txt.'+i,{cache:'no-cache'}); if(!pr.ok) break; text+=await pr.text(); }
    if(!text) return r;
  }
  const bytes=b64bytes(text);
  const ext=url.pathname.split('.').pop().toLowerCase();
  const resp=new Response(bytes,{headers:{'Content-Type':MIME[ext]||'application/octet-stream','Content-Length':bytes.length,'Accept-Ranges':'bytes'}});
  cache.put(url.href,resp.clone());
  return resp;
}
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(url.origin!==location.origin) return;
  const ext=url.pathname.split('.').pop().toLowerCase();
  if((url.pathname.includes('/class-assets/')||/icon-\d+\.png$/.test(url.pathname))&&MIME[ext]){
    e.respondWith((async()=>{
      const full=await decoded(url);
      const range=e.request.headers.get('range');
      if(range&&full.ok){
        const buf=await full.arrayBuffer();const m=/bytes=(\d*)-(\d*)/.exec(range);
        let start=m[1]?+m[1]:0;let end=m[2]?+m[2]:buf.byteLength-1;end=Math.min(end,buf.byteLength-1);
        return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':full.headers.get('Content-Type'),'Content-Range':`bytes ${start}-${end}/${buf.byteLength}`,'Accept-Ranges':'bytes','Content-Length':end-start+1}});
      }
      return full;
    })());
    return;
  }
  if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('./index.html')));return;}
  if(['css','html','webmanifest','json'].includes(ext)){
    e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const c=r.clone();caches.open(CACHE).then(cache=>cache.put(e.request,c));return r;}).catch(()=>caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request,{ignoreSearch:false}).then(hit=>hit||fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(cache=>cache.put(e.request,c));return r;})));
});
