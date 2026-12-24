// Bump alongside the entry page's move-shell meta tag for every release.
const version='move-shell-20261224-20'
const scope=self.registration.scope
const prefix='move-shell:'+scope+':'
const sizes={
 '':24878,
 'raise.mjs':24869,
 'row-lesson.mjs':4653,
 'row-lesson.css':1329,
 'row-art.mjs':9570,
 'row-player.css':2028,
 'row-overlay.mjs':2644,
 'core/row-guide.mjs':1827,
 'core/catalog.mjs':15511,
 'core/row.mjs':9654,
 'core/motion.mjs':13252,
 'core/raise.mjs':7518,
 'core/course.mjs':1408,
 'core/lesson.mjs':8410,
 'core/history.mjs':9781,
 'adapters/mediapipe.mjs':835,
 'vision.mjs':11129,
 'journal.mjs':8564,
 'install.mjs':4996,
 'manifest.webmanifest':440,
 'move-180.png':5083,
 'move-192.png':5333,
 'move-512.png':18357,
 'vendor/vision_bundle.mjs':168229,
 'vendor/vision_wasm_internal.js':345233,
 'vendor/vision_wasm_module_internal.js':345266,
 'core/routine.mjs':11801,
 'routine-ui.mjs':10497,
 'core/illustrated.mjs':18357,
 'core/program.mjs':5300,
 'program-ui.mjs':3806,
 'vendor/row.jpg':42289,
 'vendor/row.mp4':353855,
 'vendor/fly.jpg':44089,
 'vendor/fly.mp4':326201,
 'vendor/raise.jpg':43718,
 'vendor/raise.mp4':317798,
 'vendor/front-raise.jpg':39655,
 'vendor/front-raise.mp4':226708,
 'vendor/hammer-curl.jpg':41937,
 'vendor/hammer-curl.mp4':268462,
 'vendor/goblet-squat.jpg':60445,
 'vendor/goblet-squat.mp4':306857,
 'vendor/glute-bridge.jpg':65903,
 'vendor/glute-bridge.mp4':430006,
 'vendor/calf-raise.jpg':63161,
 'vendor/calf-raise.mp4':213477,
 'vendor/dumbbell-shrug.jpg':58321,
 'vendor/dumbbell-shrug.mp4':395334,
 'vendor/shoulder-blade-squeezes-end.webp':23572,
 'vendor/shoulder-blade-squeezes-start.webp':25658,
 'vendor/bodyweight-good-mornings-end.webp':13618,
 'vendor/bodyweight-good-mornings-start.webp':13956,
 'vendor/wall-slides-end.webp':16794,
 'vendor/wall-slides-start.webp':16706,
 'vendor/wall-push-up-end.webp':32732,
 'vendor/wall-push-up-start.webp':33260,
 'vendor/prone-w-raise-end.webp':21694,
 'vendor/prone-w-raise-start.webp':20070,
 'vendor/cat-cow-end.webp':14682,
 'vendor/cat-cow-start.webp':16498,
 'vendor/arm-crossovers-end.webp':19294,
 'vendor/arm-crossovers-start.webp':22496,
 'vendor/wall-tibialis-raise-end.webp':19310,
 'vendor/wall-tibialis-raise-start.webp':20624,
 'vendor/knee-push-up-end.webp':32756,
 'vendor/knee-push-up-start.webp':34692,
 'vendor/crunches-end.webp':31948,
 'vendor/crunches-start.webp':31744,
 'vendor/dumbbell-floor-press-start.webp':23992,
 'vendor/dumbbell-floor-press-end.webp':20044,
 'vendor/biceps-curl-end.webp':32008,
 'vendor/biceps-curl-start.webp':43844,
 'vendor/dumbbell-romanian-deadlift-end.webp':31944,
 'vendor/dumbbell-romanian-deadlift-start.webp':30530,
 'vendor/sumo-squat-end.webp':35676,
 'vendor/sumo-squat-start.webp':35666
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
