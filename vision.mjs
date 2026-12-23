const groups=[{"size":13793926,"sha":"19a52123f13011bc106556d5c40f5deda922e01220ebb9acca9b2c7292bd0122","parts":[["core-aa363184e472e861.task",293357,"aa363184e472e8615a44ba0bc5824594d8698d5d3f6478f4568715d59f218dad"],["core-f56ebfc8a7cbe763.task",293357,"f56ebfc8a7cbe763ff70f8bc3d6f499aed2247422132452b40201cfc7bdeda05"],["core-2a0f3c4317cc4d96.task",293357,"2a0f3c4317cc4d967a93ff92b7d84dfc186fb0b123ed9e3b322caf54c8cd72c3"],["core-37423ecf4f6efb1d.task",293357,"37423ecf4f6efb1df9e53990046f2dfd92fc869e6f1cf3237e3242c61bd2e2b8"],["core-a9bffb944cca96fb.task",293357,"a9bffb944cca96fb95946616ec820916a0712ca5b915de0778a8b7049332f1ed"],["core-88a547699ad79706.task",293357,"88a547699ad79706f1cfa0831adb5cc55cbaafc64bb030bc4127ee25411d659b"],["core-75be29325899102c.task",293357,"75be29325899102c6057808ffd4168ddd54484cfe6460b0933a83f3ea2a01fce"],["core-0cca0d6d65c432c1.task",293357,"0cca0d6d65c432c135e6310d1ded0bf8d5040e387b3fbd5aa08edf314f94dba1"],["core-f4eb72c9fa735c6d.task",293357,"f4eb72c9fa735c6d8fcc817dad82760ea5c4a2e2e4e7ec6c767ae510ddbf912a"],["core-1cf1bce69fed1e89.task",293357,"1cf1bce69fed1e89ebdeb99eceb741880433c331d08d82bf258e6879caa54f2a"],["core-ce47fbac6f35106a.task",293357,"ce47fbac6f35106a05ad865a5bb3d46d3b5c9008854a31826b8e541d85f85ea3"],["core-73c9ea2a8016dd1b.task",293357,"73c9ea2a8016dd1b349b3c7ad0d7be785d7bfc79d58eab5adbd97d279bbdec7d"],["core-bfbf5e535e492278.task",293346,"bfbf5e535e492278965b0e638681ef03ee9a46f80f2f794ee78907416eed8249"]]},{"size":5777746,"sha":"59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a","parts":[["pose-7d27c033be6c8905.task",291513,"7d27c033be6c8905101ffc93afd9a8c51afb0cf192de1ffe791584726872826e"],["pose-4ebc24662188b74c.task",291513,"4ebc24662188b74c5af626e9f2cdff4f6d14c02928b971e5914a245541645731"],["pose-c571e2d8934f4d0b.task",291513,"c571e2d8934f4d0b67e1c44a9545aff5e11e30532e1545b1739af51b532107f9"],["pose-08641cb6b496a337.task",291513,"08641cb6b496a337663f28ca096625a21b47aba2157a95cb3bd09c079c8a5c82"],["pose-4fff65c319e20ec7.task",291513,"4fff65c319e20ec75f3e4ee313260f3b1188d0e36deb9d316bdfb0f9de919895"],["pose-3418fa08d376b2f1.task",291513,"3418fa08d376b2f135f1f513a7e4cf604748d71df82b059705169c656b810243"],["pose-204b7c7e76e5f79e.task",291513,"204b7c7e76e5f79e2e1d8305a0700ab3e540378bb170d38b450d25e84b6cefb2"],["pose-c7a03eb832cbc116.task",291513,"c7a03eb832cbc11646b56628aa5102e0a151e48fc23ca320446086b3c1180d9b"],["pose-72e459d588c18999.task",291513,"72e459d588c1899926775d8117551339e3d09f54ee741d8724be1a5e7901f033"],["pose-c22cbf4d63253a4d.task",291513,"c22cbf4d63253a4de9c98d9fcd1972d168e24f0f2081fa758b5408fdf0420816"],["pose-b662060f84089ad7.task",291513,"b662060f84089ad777672e04f7990baa5ffdd5ab7f3404bf72cfcd1f15c38418"],["pose-7abbf2ba2989f87b.task",291513,"7abbf2ba2989f87b28481e53cdb9a4b2a7e9e8fa090e45811113dc1a9de833dc"],["pose-2c972b4925a027c0.task",291513,"2c972b4925a027c03b66f1312e6b2fe5cccbf5b09c8a8bb104997b6afe910f70"],["pose-14c33081804b6ec9.task",291513,"14c33081804b6ec932e3880eaf53bf38398e4c374a6e839e0660720a7d393c4e"],["pose-586e11dec5b36ef0.task",291513,"586e11dec5b36ef0d3fdf2cf6a687461f82b4722d6bd63cfaf0811c1045674ca"],["pose-8aa94a9c196da28a.task",291513,"8aa94a9c196da28a6e5a295be1185bee76e7567d0848979f4367fe985cdb2485"],["pose-36cb95c320e8d902.task",291497,"36cb95c320e8d902691438850ecd84603d715ae2a4611f68b171c3fc9e4158f5"]]}]
const parts=groups.flatMap(g=>g.parts)
const checked=new Map(),stored=new Set(),listeners=new Set()
let attempt=0,vision,scan,preparing,ready=false
export const modelSaved=()=>ready&&stored.size===parts.length
async function valid(bytes,size,sha){
 if(bytes.byteLength!==size)return false
 const digest=await crypto.subtle.digest('SHA-256',bytes)
 return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')===sha
}
function progress(message){
 for(const {status,bar} of listeners){
  status.textContent=message+' · '+checked.size+' / '+parts.length
  bar.value=checked.size/parts.length
 }
}
async function openCache(){
 try{return await caches.open('move-pose-sha256')}catch{}
}
async function readLocal(){
 const cache=await openCache()
 stored.clear()
 if(!cache)return
 for(const [file,size,sha] of parts){
  try{
   const saved=await cache.match('/_pose/'+sha)
   if(!saved)continue
   const bytes=await saved.arrayBuffer()
   if(await valid(bytes,size,sha)){
    checked.set(file,bytes)
    stored.add(file)
    progress('读取并校验')
   }else await cache.delete('/_pose/'+sha)
  }catch{}
 }
}
// A local availability check must never start a download.
async function verifyLocal(){
 await readLocal()
 ready=false
 if(stored.size===parts.length){
  try{await decode(checked);ready=true}catch{}
 }
}
export async function checkPoseSaved(){
 if(preparing)await preparing.catch(()=>{})
 else await (scan??=verifyLocal().finally(()=>{scan=undefined}))
 return modelSaved()
}
const timeouts=[25000,45000,65000,65000]
async function download(job){
 const {part:[file,size,sha],attempt}=job
 const controller=new AbortController()
 // Some streams ignore abort. Race each wait so late bytes never reach append on a retry.
 let timer
 const deadline=new Promise((_,reject)=>{
  timer=setTimeout(()=>reject(Error('下载超时')),timeouts[attempt])
 })
 const waitFor=operation=>Promise.race([operation,deadline])
 function corrupt(){
  job.offset=0
  throw Error('文件校验不符')
 }
 try{
  const headers=job.offset?{Range:'bytes='+job.offset+'-'}:{}
  const res=await waitFor(fetch('./vendor/'+file,{headers,signal:controller.signal,cache:attempt?'reload':'default'}))
  if(res.status===206){
   const expected='bytes '+job.offset+'-'+(size-1)+'/'+size
   if(!job.offset||res.headers.get('content-range')!==expected)corrupt()
  }else if(res.status===200)job.offset=0
  else{
   if(res.status===416)job.offset=0
   throw Error('HTTP '+res.status)
  }
  if(res.headers.get('content-type')?.includes('text/html'))corrupt()
  job.bytes??=new Uint8Array(size)
  function append(bytes){
   if(job.offset+bytes.length>size)corrupt()
   job.bytes.set(bytes,job.offset)
   job.offset+=bytes.length
  }
  if(res.body?.getReader){
   const reader=res.body.getReader()
   for(;;){
    const {value,done}=await waitFor(reader.read())
    if(done)break
    append(value)
   }
  }else append(new Uint8Array(await waitFor(res.arrayBuffer())))
  if(job.offset!==size)throw Error('下载中断')
  if(!await waitFor(valid(job.bytes,size,sha)))corrupt()
  return job.bytes.buffer
 }catch(e){
  controller.abort()
  if(job.offset===size)job.offset=0
  throw e
 }finally{clearTimeout(timer)}
}
async function unpack({size,sha,parts},source){
 const packed=new Blob(parts.map(([name])=>source.get(name)))
 const stream=packed.stream().pipeThrough(new DecompressionStream('gzip'))
 const bytes=await new Response(stream).arrayBuffer()
 if(!await valid(bytes,size,sha))throw Error('解压后文件校验不符')
 return bytes
}
async function decode(source){
 const wasm=await unpack(groups[0],source)
 const pose=await unpack(groups[1],source)
 return {wasm,pose}
}
async function save(cache,[file,,sha],bytes){
 checked.set(file,bytes)
 if(cache)try{
  await cache.put('/_pose/'+sha,new Response(bytes))
  stored.add(file)
 }catch{}
}
async function importFile(file,status,bar){
 const invalid='模型包不完整或版本不符，请重新选择完整的 MOVE 模型包'
 if(file?.size!==parts.reduce((sum,[,size])=>sum+size,0))throw Error(invalid)
 let data
 try{data=await file.arrayBuffer()}catch{throw Error('无法读取模型包，请先保存到本机再选择')}
 if(data.byteLength!==file.size)throw Error(invalid)
 const source=new Map()
 let offset=0
 for(const [name,size,sha] of parts){
  const bytes=data.slice(offset,offset+size)
  if(!await valid(bytes,size,sha))throw Error(invalid)
  source.set(name,bytes)
  offset+=size
  status.textContent='正在检查本地模型包 · '+source.size+' / '+parts.length
  bar.value=source.size/parts.length
 }
 status.textContent='正在解压校验'
 const files=await decode(source)
 const cache=await openCache()
 stored.clear()
 for(const part of parts)await save(cache,part,source.get(part[0]))
 ready=true
 return files
}
async function prepare(file,status,bar){
 if(typeof DecompressionStream!=='function')throw Error('浏览器无法解压模型，请升级系统或浏览器')
 if(scan)await scan
 else if(!file)await readLocal()
 if(file)return importFile(file,status,bar)
 const cache=await openCache()
 const queue=parts.filter(([name])=>!stored.has(name)).map(part=>({part,attempt:0,offset:0}))
 let failure
 async function worker(){
  while(queue.length){
   const job=queue.shift()
   const name=job.part[0]
   try{
    if(job.retryAt>Date.now())await new Promise(r=>setTimeout(r,job.retryAt-Date.now()))
    const bytes=checked.get(name)??await download(job)
    await save(cache,job.part,bytes)
    progress('下载并校验')
   }catch(e){
    if(++job.attempt===timeouts.length){failure??=e;continue}
    progress(job.offset?'正在断点续传':'自动重试 '+job.attempt)
    job.retryAt=Date.now()+800*job.attempt
    queue.push(job)
   }
  }
 }
 await Promise.all([worker(),worker(),worker()])
 if(failure)throw failure
 progress('正在解压校验')
 const files=await decode(checked)
 ready=true
 return files
}
async function resources(status,bar,file){
 const listener={status,bar}
 listeners.add(listener)
 try{
  progress('正在准备识别文件')
  preparing??=prepare(file,status,bar).finally(()=>{preparing=undefined})
  const files=await preparing
  status.textContent=modelSaved()?'模型已保存并校验':'模型已校验 · 仅本页可用'
  return files
 }catch(e){
  status.textContent=(file?'导入失败':'模型准备失败')+' · '+String(e.message||e).slice(0,100)
  throw e
 }finally{listeners.delete(listener)}
}
export async function importPose(file,status,bar){
 if(!file||preparing){
  status.textContent=!file?'请先选择模型包':'正在准备模型，请完成后再导入'
  throw Error(status.textContent)
 }
 await resources(status,bar,file)
}
export async function preparePose(status,bar){
 await resources(status,bar)
}
export async function loadPose(status,bar){
 const {wasm,pose}=await resources(status,bar)
 let stage='运行库',url
 try{
  status.textContent='正在准备 MediaPipe…'
  const {FilesetResolver,PoseLandmarker}=vision??=await import('./vendor/vision_bundle.mjs?v='+attempt++)
  const files=await FilesetResolver.forVisionTasks(new URL('vendor',location.href).href)
  stage='模型初始化';status.textContent='文件已校验 · 正在启动识别'
  url=URL.createObjectURL(new Blob([wasm],{type:'application/wasm'}))
  files.wasmBinaryPath=url
  const modelAssetBuffer=new Uint8Array(pose)
  const model=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetBuffer,delegate:'CPU'},runningMode:'VIDEO',numPoses:2,minPoseDetectionConfidence:.5,minTrackingConfidence:.5})
  status.textContent='MediaPipe 已就绪 · 本机识别'
  return model
 }catch(e){
  status.textContent=stage+'失败 · '+String(e.message||e).slice(0,100)
  throw e
 }finally{if(url)URL.revokeObjectURL(url)}
}
