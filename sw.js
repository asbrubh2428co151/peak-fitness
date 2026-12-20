const CACHE="peak-fitness-v4";
const ASSETS=["./","./index.html","./styles.css","./app.js","./manifest.webmanifest","./icons/icon.svg","./assets/gym.jpg","./assets/strength.jpg","./assets/cardio.jpg","./assets/mobility.jpg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener("fetch",(event)=>{
  if(event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request).then((response)=>{
      if(response.ok){
        const copy=response.clone();
        caches.open(CACHE).then((cache)=>cache.put(event.request,copy));
      }
      return response;
    }).catch(()=>caches.match(event.request).then((cached)=>cached||caches.match("./index.html")))
  );
});
