// Bump alongside the entry page's move-shell meta tag for every release.
const version='move-shell-20261223-13'
const scope=self.registration.scope
const prefix='move-shell:'+scope+':'
const sizes={
 '':20740,
 'raise.mjs':16555,
 'core/catalog.mjs':7296,
 'core/row.mjs':7297,
 'core/raise.mjs':6115,
 'core/course.mjs':1232,
 'core/lesson.mjs':4064,
 'core/history.mjs':7454,
 'adapters/mediapipe.mjs':835,
 'vision.mjs':10950,
 'journal.mjs':8554,
 'install.mjs':4996,
 'manifest.webmanifest':440,
 'move-180.png':5083,
 'move-192.png':5333,
 'move-512.png':18357,
 'vendor/raise.mp4':317798,
 'vendor/row.mp4':353855,
 'vendor/fly.mp4':326201,
 'vendor/row.jpg':42289,
 'vendor/raise.jpg':43718,
 'vendor/fly.jpg':44089,
 'vendor/vision_bundle.mjs':168229,
 'vendor/vision_wasm_internal.js':345233,
 'vendor/vision_wasm_module_internal.js':345266,
 'core/routine.mjs':2625,
 'routine-ui.mjs':5904,
 'vendor/hammer-curl.mp4':268462,
 'vendor/hammer-curl.jpg':41937,
 'vendor/front-raise.mp4':226708,
 'vendor/front-raise.jpg':39655
}
const files=Object.keys(sizes)
async function valid(path,res){
 if(!res||res.status!==200||res.redirected)return false
 const type=res.headers.get('content-type')||''
 if(path&&/text\/html/i.test(type))return false
 if(/\.m?js$/.test(path)&&!/(java|ecma)script/i.test(type))return false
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
