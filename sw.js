// Bump alongside the entry page's move-shell meta tag for every release.
const version='move-shell-20261224-21'
const scope=self.registration.scope
const prefix='move-shell:'+scope+':'
const sizes={
 '':24367,
 'raise.mjs':24354,
 'row-lesson.mjs':5777,
 'row-lesson.css':1593,
 'demo3d.mjs':506,
 'view3d.mjs':6648,
 'pose3d.mjs':7230,
 'trainer.mjs':17241,
 'avatar/face.webp':194392,
 'vendor/three.module.min.js':365552,
 'vendor/three.core.min.js':385386,
 'row-player.css':2687,
 'row-overlay.mjs':2644,
 'core/row-guide.mjs':1827,
 'core/catalog.mjs':15334,
 'core/row.mjs':9654,
 'core/motion.mjs':13252,
 'core/raise.mjs':7518,
 'core/course.mjs':1408,
 'core/lesson.mjs':8410,
 'core/history.mjs':9781,
 'adapters/mediapipe.mjs':835,
 'vision.mjs':11129,
 'journal.mjs':8546,
 'install.mjs':4996,
 'manifest.webmanifest':440,
 'move-180.png':5083,
 'move-192.png':5333,
 'move-512.png':18357,
 'vendor/vision_bundle.mjs':168229,
 'vendor/vision_wasm_internal.js':345233,
 'vendor/vision_wasm_module_internal.js':345266,
 'core/routine.mjs':11801,
 'routine-ui.mjs':10492,
 'core/illustrated.mjs':18267,
 'core/program.mjs':5300,
 'program-ui.mjs':3806,
 'posters/bent-over-row.webp':13396,
 'posters/reverse-fly.webp':17220,
 'posters/lateral-raise.webp':12502,
 'posters/front-raise.webp':12168,
 'posters/hammer-curl.webp':12134,
 'posters/goblet-squat.webp':12420,
 'posters/glute-bridge.webp':18842,
 'posters/calf-raise.webp':11016,
 'posters/dumbbell-shrug.webp':12576,
 'posters/shoulder-blade-squeezes.webp':12458,
 'posters/bodyweight-good-mornings.webp':11562,
 'posters/wall-slides.webp':11294,
 'posters/wall-push-up.webp':11520,
 'posters/prone-w-raise.webp':20466,
 'posters/cat-cow.webp':18980,
 'posters/arm-crossovers.webp':11718,
 'posters/wall-tibialis-raise.webp':11098,
 'posters/knee-push-up.webp':14746,
 'posters/crunches.webp':19370,
 'posters/dumbbell-floor-press.webp':18050,
 'posters/biceps-curl.webp':12090,
 'posters/dumbbell-romanian-deadlift.webp':11878,
 'posters/sumo-squat.webp':13100
}
const files=Object.keys(sizes)
async function valid(path,res){
 if(!res||res.status!==200||res.redirected)return false
 const type=res.headers.get('content-type')||''
 if(path&&/text\/html/i.test(type))return false
 if(/\.m?js$/.test(path)&&!/(java|ecma)script/i.test(type))return false
 if(path.endsWith('.css')&&!/^text\/css(?:;|$)/i.test(type))return false
 const bytes=await res.arrayBuffer()
 const length=res.headers.get('content-length')
 if(bytes.byteLength!==sizes[path])return false
 if(length&&!res.headers.has('content-encoding')&&bytes.byteLength!==Number(length))return false
 if(!path)return new TextDecoder().decode(bytes).includes('name="move-shell" content="'+version+'"')
 return true
}
const pending=new Map()
async function download(path,cache){
 const url=scope+path
 if(!pending.has(path))pending.set(path,(async()=>{
  for(let i=0;i<2;i++){
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),i?65000:35000)
   try{
    const res=await fetch(url,{cache:'reload',signal:ctrl.signal})
    if(!await valid(path,res.clone()))throw Error(path)
    await cache.put(url,res)
    return
   }catch(error){if(i)throw error}
   finally{clearTimeout(timer)}
   await new Promise(resolve=>setTimeout(resolve,700))
  }
 })().finally(()=>pending.delete(path)))
 await pending.get(path)
}
const match=(cache,path)=>cache.match(scope+path,{ignoreVary:true})
// A failed install leaves verified files for the next attempt. Never replace
// a working version until the whole new course can be read from storage.
let checking
function ensureCourse(){
 return checking??=(async()=>{
  const cache=await caches.open(prefix+version),queue=[...files]
  let failure
  async function worker(){
   while(queue.length&&!failure){
    const path=queue.shift()
    try{
     if(await valid(path,await match(cache,path)).catch(()=>false))continue
     await download(path,cache)
     if(!await valid(path,await match(cache,path)))throw Error(path)
    }catch(error){failure=error}
   }
  }
  await Promise.all(Array.from({length:2},worker))
  if(failure)throw failure
 })().finally(()=>{checking=null})
}
self.addEventListener('install',event=>event.waitUntil(ensureCourse()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys()){
  const legacy=new URL(scope).pathname==='/'&&/^move-shell-\d{8}-\d+$/.test(key)
  if(legacy||key.startsWith(prefix)&&key!==prefix+version)await caches.delete(key)
 }
 await self.clients.claim()
})()))
self.addEventListener('message',e=>{
 if(e.data==='activate')e.waitUntil(self.skipWaiting())
 if(e.data==='check')e.waitUntil(ensureCourse().then(
  ()=>e.ports[0].postMessage({version,ready:true}),
  ()=>e.ports[0].postMessage({version,ready:false})
 ))
})
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 url.search=url.hash=''
 if(e.request.method!=='GET'||!url.href.startsWith(scope))return
 const path=url.href===scope+'index.html'?'':url.href.slice(scope.length)
 if(!files.includes(path))return
 e.respondWith((async()=>{
  const cache=await caches.open(prefix+version)
  const saved=await match(cache,path)
  if(saved)return saved
  await download(path,cache)
  return await match(cache,path)||fetch(e.request)
 })().catch(()=>fetch(e.request)))
})
