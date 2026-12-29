import {Row} from './core/row.mjs'
import {fromMediaPipe} from './adapters/mediapipe.mjs'

// A short, opt-in observation only. No course, journal, audio or saved frames.
export function watchRow(video,onStatus,onFinish,camera={}){
 const row=camera.createEngine?.()||new Row()
 let stopped=false,model,stream,track,raf,timer,lastStatus,issue=null
 let prev=-1,last=-100
 const interrupted=()=>finish('相机画面中断了。可以重试，或改为空手自练。')
 function stop(){
  if(stopped)return
  stopped=true
  clearTimeout(timer)
  if(raf!=null)cancelAnimationFrame(raf)
  if(stream){
   video.removeEventListener('error',interrupted)
   video.removeEventListener('pause',interrupted)
   for(const track of stream.getTracks()){
    track.onended=track.onmute=null
    track.stop()
   }
   if(video.srcObject===stream){
    video.pause()
    video.srcObject=null
   }
   stream=null
  }
  try{model?.close()}catch{}
  model=null
 }
 function finish(error){
  if(stopped)return
  stop()
  const result={count:row.count,issue}
  if(error)result.error=error
  onFinish(result)
 }
 function deadline(ms,message){
  clearTimeout(timer)
  timer=setTimeout(()=>finish(message),ms)
 }
 function status(title,note,loading=false){
  if(stopped)return
  if(lastStatus?.title===title&&lastStatus.note===note&&lastStatus.loading===loading&&lastStatus.count===row.count&&lastStatus.issue===issue)return
  lastStatus={title,note,count:row.count,loading,issue}
  onStatus(lastStatus)
 }
 function observe(t){
  const poses=model.detectForVideo(video,t).landmarks
  const event=row.step(fromMediaPipe(poses,video.videoWidth,video.videoHeight,t))
  if(camera.createEngine){
   // Only warnings which have already passed the motion engine's filters.
   const hint=event.live||event.result?.code&&event.result.hint
   const next=hint&&hint.replace('试着减轻重量','手肘抬低一点')
   if(next&&(!issue||event.live))issue=next
   if(row.count>=2)return finish()
   if(event.error)return status(event.error,'回到舒服的起点，重新摆好位置。')
   if(event.hold)return status('位置合适，保持一秒',camera.note)
   return status(row.count?'还剩一次':'位置合适，空手做两次',event.live?next:camera.note)
  }
  // Row debounces its own warnings. An isolated positioning error isn't one.
  if(issue!=='sway'&&(event.live||event.reviewHint)){
   issue=event.live?row.warned:row.recovery.warned
  }
  if(row.count>=2)return finish()
  if(event.error&&!event.correcting)return status(event.error,event.guide?.note||'站直休息，再从手臂垂下开始。')
  if(event.hold)return status('位置合适，站稳一秒',event.guide.note)
  if(event.correcting)return status('站稳后重新开始','不要为了计次勉强拉高。')
  status(row.count?'还剩一次':'位置合适，空手做两次','不用转头看屏幕。做完站直，再看结果。')
 }
 function frame(t){
  if(stopped)return
  if(track.readyState==='ended'||track.muted&&prev>=0)return interrupted()
  if(!track.muted&&video.readyState>=2&&video.videoWidth&&video.videoHeight&&video.currentTime!==prev&&t-last>=55){
   if(prev<0)deadline(60000,'观察已结束。先站直休息，不必为了计次多做。')
   prev=video.currentTime
   last=t
   try{observe(t)}catch{return finish('识别中断了。可以重试，或改为空手自练。')}
  }
  if(t-last>4000)return interrupted()
  if(!stopped)raf=requestAnimationFrame(frame)
 }
 async function start(){
  if(stopped)return
  if(!navigator.mediaDevices?.getUserMedia)return finish('当前浏览器无法使用相机。可在 Safari 打开，或改为空手自练。')
  deadline(120000,'识别模型准备超时。可以稍后重试，或先空手自练。')
  status('准备动作识别','首次准备可能需要一点时间。',true)
  try{
   const {loadPose}=await import('./vision.mjs')
   if(stopped)return
   const loaded=await loadPose({set textContent(text){
    if(!text.includes('失败'))status(text,'画面只在本机处理。',true)
   }},{})
   if(stopped){loaded.close();return}
   model=loaded
  }catch{return finish('识别模型未能加载。请联网重试，或先空手自练。')}
  deadline(35000,'未能及时打开相机。请检查权限，或改为空手自练。')
  status('准备前置相机','只在本机看动作，不录制、不上传。',true)
  if(stopped)return
  try{
   const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{
    facingMode:{ideal:'user'},width:{ideal:960},height:{ideal:720},frameRate:{ideal:24}
   }})
   if(stopped){for(const track of media.getTracks())track.stop();return}
   stream=media
   track=stream.getVideoTracks()[0]
   if(!track||track.readyState==='ended')return interrupted()
   if(track.getSettings?.().facingMode==='environment')return finish('未找到前置相机。可以改为空手自练。')
   // Safari can mute a new track before it delivers a frame. Bound both
   // the play promise and first usable image, then stop on any later mute.
   deadline(4000,'暂时没有相机画面。可以重试，或改为空手自练。')
   track.onended=interrupted
   track.onmute=()=>{if(prev>=0)interrupted()}
   video.muted=video.playsInline=true
   video.srcObject=stream
   video.addEventListener('error',interrupted)
   video.addEventListener('pause',interrupted)
   await video.play()
  }catch(e){
   return finish(e.name==='NotAllowedError'?'未获得相机权限。可以改为空手自练。':'相机未能开启。可以重试，或改为空手自练。')
  }
  if(stopped)return
  status((camera.side||'侧面')+'对着手机',camera.setup||'镜头与髋同高，露出近侧的肩、肘、手腕和髋。')
  last=performance.now()-55
  if(!stopped)raf=requestAnimationFrame(frame)
 }
 // Give the caller the cancellation handle before even the first status.
 queueMicrotask(start)
 return stop
}
