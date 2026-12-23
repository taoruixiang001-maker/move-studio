import {importPose,preparePose,checkPoseSaved,modelSaved} from './vision.mjs'
const $=id=>document.getElementById(id)
const badge=$('offline'),button=$('download'),status=$('packStatus'),bar=$('packBar')
const picker=$('poseFile'),chooseFile=$('importPose')
const version=document.querySelector('meta[name="move-shell"]').content
const scope=new URL('./',import.meta.url).href
const sw=navigator.serviceWorker
let registration,updating=false,checking,busy=false,shellReady=false
function notice(){
 $('update').hidden=!(registration?.waiting&&sw.controller)
}
async function register(){
 // The exact registration may already work offline, even if update checks fail.
 const url=scope+'sw.js'
 let reg=await sw.getRegistration(scope)
 if(reg?.scope!==scope||!reg.active||reg.active.scriptURL!==url){
  reg=await sw.register(url,{scope,updateViaCache:'none'})
 }
 if(reg!==registration){
  registration=reg
  const track=()=>reg.installing?.addEventListener('statechange',notice)
  reg.addEventListener('updatefound',track);track();notice()
 }
 return reg
}
async function course(){
 const reg=await register()
 const worker=reg.active||reg.installing||reg.waiting
 if(!worker)return false
 return new Promise(resolve=>{
  const ch=new MessageChannel()
  let timer
  function finish(ok){
   clearTimeout(timer);ch.port1.close()
   worker.removeEventListener('statechange',send)
   resolve(ok)
  }
  function send(){
   if(worker.state==='redundant')return finish(false)
   if(worker.state!=='activated')return
   worker.removeEventListener('statechange',send)
   // Start the timeout only after installation. A cold install on a slow
   // connection may spend several minutes fetching the video lessons.
   timer=setTimeout(()=>finish(false),360000)
   ch.port1.onmessage=({data})=>finish(data?.version===version&&data.ready===true)
   try{worker.postMessage('check',[ch.port2])}catch{finish(false)}
  }
  worker.addEventListener('statechange',send);send()
 })
}
function checkCourse(){
 return checking??=course().catch(()=>false).then(ok=>{
  shellReady=ok;checking=null
  return ok
 })
}
let packError=''
function show(){
 const ready=shellReady&&modelSaved()
 badge.textContent=ready?'✓ 已可离线练习':shellReady?'✓ 节奏课可离线':'离线课程尚未就绪'
 if(busy)return
 button.hidden=ready
 chooseFile.hidden=modelSaved()
 bar.hidden=true
 if(modelSaved())packError=''
 if(ready)status.textContent='✓ 已可离线练习 · 课程和相机模型已校验'
 else if(packError)status.textContent=packError
 else if(modelSaved())status.textContent='模型已保存，点左侧按钮补齐课程。'
 else if(shellReady)status.textContent='相机模型未保存完整，请用 Wi-Fi 下载，无需开相机。'
 else status.textContent='离线包未齐，请联网继续或更新版本。'
}
export async function checkOffline(){
 if(!sw){
  button.hidden=true
  status.textContent=badge.textContent='当前浏览器仅支持在线练习'
  return
 }
 if(!busy&&button.hidden){
  status.textContent=badge.textContent='正在检查离线包…'
 }
 const courseReady=checkCourse()
 const local=await checkPoseSaved().catch(()=>false)
 if(!busy)chooseFile.hidden=local
 await courseReady
 show()
}
button.onclick=()=>preparePack()
chooseFile.onclick=()=>{if(!busy)picker.click()}
picker.onchange=()=>{
 const file=picker.files?.[0]
 picker.value=''
 if(file&&!chooseFile.hidden)return preparePack(file)
}
async function preparePack(file){
 if(!sw||busy)return
 busy=button.disabled=chooseFile.hidden=true
 packError=''
 bar.value=0;bar.hidden=false
 button.textContent=file?'导入中…':'下载中…'
 status.textContent='准备离线包，请保持页面打开…'
 checkCourse()
 try{
  if(file)await importPose(file,status,bar)
  else await preparePose(status,bar)
  status.textContent='模型已校验，正在准备课程，可先跟练…'
  await checkCourse()
  if(!modelSaved())packError='模型未能保存，请检查存储空间后继续。'
 }catch{
  if(status.textContent.includes('升级'))packError='当前浏览器无法解压模型，请升级系统或浏览器。'
  else if(status.textContent.includes('完成后再导入'))packError='相机正在准备模型，请稍后再导入。'
  else if(status.textContent.includes('空间'))packError='模型未能保存，请检查存储空间后继续。'
  else packError=file?'导入失败，请重新选择完整的 MOVE 模型文件（.bin），或继续下载。':'下载中断。连上 Wi-Fi 后点“继续下载”，已保存的部分会保留。'
 }
 busy=button.disabled=false
 button.textContent='继续下载'
 show()
}
if(sw){
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&!busy)return checkOffline()
 })
 sw.addEventListener('controllerchange',()=>{
  if(updating)location.reload()
  else if(!busy)checkOffline()
 })
 $('update').onclick=()=>{
  if(!registration?.waiting){location.reload();return}
  updating=true;registration.waiting.postMessage('activate')
 }
}
