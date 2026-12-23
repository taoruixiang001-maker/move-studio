import {routineUI} from './routine-ui.mjs'
import {startJournal,startSet,record,endJournal} from './journal.mjs'
import {checkOffline} from './install.mjs'
import {loadPose} from './vision.mjs'
import {Course} from './core/course.mjs'
import {catalog,Manual} from './core/catalog.mjs'
import {Cues,reviewSpeech} from './core/lesson.mjs'
import {fromMediaPipe} from './adapters/mediapipe.mjs'
let course,action,manual
const $=id=>document.getElementById(id),txt=(id,s)=>{if($(id).textContent!==String(s))$(id).textContent=s}
const demo=$('demo'),camera=$('camera'),canvas=$('preview').querySelector('canvas'),ctx=canvas.getContext('2d')
const steps=[...document.querySelectorAll('.steps button')]
let audio=true,model,loading=false,mode='home',stream,token=0,raf
function speak(s,queue=false){
 if(!audio||!window.speechSynthesis)return
 try{if(!queue)speechSynthesis.cancel()
 const u=new SpeechSynthesisUtterance(s);u.lang='zh-CN';u.rate=1.03;speechSynthesis.speak(u)}catch{}
}
$('voice').onclick=()=>{
 audio=!audio;$('voice').setAttribute('aria-pressed',audio);txt('voice',audio?'语音 开':'语音 关')
 if(!audio)window.speechSynthesis?.cancel();else speak('语音已开启')
}
const nav=document.querySelector('nav')
let selected=-1,videoRequest,videoURL
for(const [i,item] of catalog.entries()){
 const card=document.createElement('button')
 card.className='card'
 card.innerHTML='<img alt="" src="'+item.poster+'"><span><small>0'+(i+1)+'　'+item.target+'</small><b>'+item.name+'</b><small>'+item.capability+'</small></span><i aria-hidden="true">›</i>'
 card.onclick=()=>choose(item)
 $('catalog').append(card)
}
const plans=routineUI({page,choose,home,speak})
function choose(item){
 clearLesson()
 action=item
 txt('name',item.name);txt('target',item.target)
 txt('guide',item.setup);txt('limit',item.limit)
 txt('choiceTip',item.choice)
 txt('cameraStart',item.view==='side'?'相机试验 · 近侧计数 2 次':'正面相机 · 空手试做 2 次')
 $('cameraStart').hidden=!item.view
 $('cameraStart').classList.toggle('primary',item.view==='front'&&!plans.active)
 $('try').classList.toggle('primary',item.view!=='front'||plans.active)
 txt('weighted','轻哑铃 · '+item.workGoal+' 次')
 txt('empty','继续空手 · '+item.workGoal+' 次')
 steps.forEach((el,i)=>el.textContent='①②③'[i]+' '+item.labels[i])
 item.feels.forEach((label,i)=>$('feel').children[i].textContent=label)
 demo.poster=item.poster
 selected=-1;showStep(0);page('learn',0);getDemo()
}
function clearLesson(){
 release();videoRequest?.abort();demo.onloadeddata=demo.onerror=null
 demo.removeAttribute('src');demo.load()
 if(videoURL)URL.revokeObjectURL(videoURL)
 videoURL=null;course=action=null
 $('records').hidden=true;$('saveNote').hidden=true
}
function home(){
 clearLesson()
 page('home')
}
$('back').onclick=()=>{
 if(mode==='pace')return review()
 if(['learn','review','planDetails','recap'].includes(mode))home()
}
function showStep(i){
 if(selected===i)return
 selected=i;txt('key',action.lessons[i][0]);txt('tip',action.lessons[i][1]);txt('stage',action.labels[i])
 steps.forEach((el,j)=>el.classList.toggle('selected',i===j))
}
function explain(){speak(action.lessons[selected].slice(0,2).join('。'))}
let freeze=false,slow=false
steps.forEach((el,i)=>el.onclick=()=>{
 freeze=true;demo.pause();showStep(i);if(demo.readyState)demo.currentTime=action.lessons[i][2];explain()
})
demo.ontimeupdate=()=>{if(!demo.paused&&action)showStep(action.stepAt(demo.currentTime))}
demo.onplay=()=>txt('play','暂停示范')
demo.onpause=()=>txt('play','播放示范')
$('explain').onclick=()=>{freeze=true;demo.pause();explain()}
$('rate').onclick=()=>{slow=!slow;demo.playbackRate=slow ? .5 : 1;txt('rate',slow?'恢复原速':'慢放 ×0.5')}
async function getDemo(){
 const request=videoRequest=new AbortController()
 freeze=slow=false;txt('rate','慢放 ×0.5');txt('play','播放示范')
 $('demoNote').hidden=false;txt('demoNote','正在准备动作示范…')
 try{
  const r=await fetch(action.video,{signal:request.signal})
  if(!r.ok)throw Error()
  const bytes=await r.arrayBuffer()
  if(request.signal.aborted)return
  if(bytes.byteLength!==action.bytes)throw Error()
  if(videoURL)URL.revokeObjectURL(videoURL)
  videoURL=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}))
  demo.onloadeddata=()=>{
   $('demoNote').hidden=true;demo.playbackRate=slow ? .5 : 1
   if(mode==='pace')return showBeat()
   if(freeze)demo.currentTime=action.lessons[selected][2]
   else if(mode==='learn'&&!loading&&!document.hidden&&!$('journal').open)demo.play().catch(()=>{})
  }
  demo.onerror=()=>{$('pose').hidden=false;txt('demoNote','视频无法播放，可看下方分步教学');$('demoNote').hidden=false}
  demo.src=videoURL;demo.load()
 }catch{if(!request.signal.aborted)txt('demoNote','加载失败，点播放示范重试')}
 finally{if(videoRequest===request)videoRequest=null}
}
$('play').onclick=()=>{if(videoRequest)return;if(!demo.src||demo.error)return getDemo();if(demo.paused)demo.play().catch(()=>{});else demo.pause()}
function page(name,n){
 mode=name
 const busy=['live','pace','confirm','choice'].includes(name)
 if(name==='home')plans.renderHome()
 const lesson=['learn','review'].includes(name)||busy
 $('historyBtn').hidden=busy||name==='interval'
 $('back').hidden=(busy&&name!=='pace')||name==='home'||name==='interval'
 txt('back',name==='pace'?'结束练习':'‹ 首页')
 $('voice').hidden=!lesson
 nav.hidden=!lesson
 $('planProgress').hidden=!plans.active||(!lesson&&name!=='interval')
 $('device').hidden=busy||name==='interval'
 $('update').disabled=busy||name==='interval'
 $('installTips').hidden=name!=='home'||navigator.standalone||matchMedia('(display-mode: standalone)').matches
 $('raiseInfo').hidden=name!=='learn'||action.view!=='front'
 for(const el of document.querySelectorAll('main section'))el.hidden=el.id!==name
 document.querySelectorAll('nav span').forEach((el,i)=>el.classList.toggle('current',i===n))
 if(name!=='learn')demo.pause()
 // Keep the same decoded video and object URL for the lesson and rhythm cues.
 if(name==='pace')$('pose').before(demo)
 else if(demo.parentNode!==$('demoNote').parentNode)$('demoNote').before(demo)
 $('load').hidden=true
 window.scrollTo(0,0)
}
function hint(title,note='',warn=false){txt('hint',title);txt('note',note);$('coach').classList.toggle('warn',warn)}
async function init(){
 if(loading||model)return
 loading=true;$('retry').hidden=true;$('cameraStart').disabled=true
 try{
  model=await loadPose($('status'),$('progress'));checkOffline()
  if(mode==='live'){$('load').hidden=true;hint('识别已就绪','点继续重新站位。')}
 }catch{ $('retry').hidden=false }
 finally{loading=false;$('cameraStart').disabled=false}
}
async function cameraTrial(){
 if(mode!=='learn'||!action.view)return
 const id=++token
 demo.pause();window.speechSynthesis?.cancel()
 if(!model){
  $('load').hidden=false
  $('load').scrollIntoView({block:'nearest'})
  await init()
  if(id!==token||mode!=='learn'||document.hidden||$('journal').open||!model)return
 }
 manual=false;begin('trial')
}
$('retry').onclick=()=>mode==='live'?init():cameraTrial()
$('cameraStart').onclick=cameraTrial
let wake
function release(){
 wake?.release().catch(()=>{});wake=null
 token++;cancelAnimationFrame(raf);window.speechSynthesis?.cancel()
 stream?.getTracks().forEach(track=>track.stop());stream=null;camera.srcObject=null
 ctx.clearRect(0,0,canvas.width,canvas.height);course?.pause();clearTimeout(beatTimer)
 txt('left','—');txt('right','—');txt('fps','相机已关');txt('phase','暂停');txt('pause','继续')
}
function pause(msg='练习已暂停'){
 release();hint(msg,'已保留次数。点继续，重新站稳后再练。')
}
async function start(){
 if(!model){$('load').hidden=false;return}
 const cues=new Cues(action.view)
 function showCue({title,note,warn,speech,queue}={}){
  if(title)hint(title,note,warn)
  if(speech)speak(speech,queue)
 }
 showCue(cues.start(course))
 const id=++token;txt('fps','请求相机');txt('pause','取消');txt('phase','取景')
 try{
  const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'user'},width:{ideal:960},height:{ideal:720},frameRate:{ideal:24}},audio:false})
  if(token!==id){media.getTracks().forEach(t=>t.stop());return}
  stream=media;camera.srcObject=media;camera.muted=true
  media.getVideoTracks()[0].onended=()=>{if(token===id)pause('相机中断')}
  await camera.play();if(token!==id)return
  navigator.wakeLock?.request('screen').then(lock=>{if(id===token)wake=lock;else lock.release()}).catch(()=>{})
  txt('pause','暂停');txt('fps','相机已开')
  let prev=-1,last=-100,frames=0,bucket=performance.now()
  function loop(t){
   if(token!==id)return
   if(camera.readyState>=2&&camera.currentTime!==prev&&t-last>=55){
    last=t;prev=camera.currentTime
    try{
     const poses=model.detectForVideo(camera,t).landmarks,w=camera.videoWidth,h=camera.videoHeight
     const r=course.step(fromMediaPipe(poses,w,h,t))
     if(r.ignored){raf=requestAnimationFrame(loop);return}
     draw(poses.length===1?poses[0]:null,w,h,r)
     txt('phase',r.error?'调整站位':course.phase)
     if(action.view==='side'){
      txt('left',r.side==='left'?'左':r.side==='right'?'右':'—')
      txt('right',r.elbowAngle!=null?Math.round(r.elbowAngle)+'°':'—')
     }else{
      txt('left',r.left!=null?Math.round(r.left)+'°':'—');txt('right',r.right!=null?Math.round(r.right)+'°':'—')
     }
     const cue=cues.next(r,course,t)
     if(r.result)complete(r.result)
     if(r.done){
      if(course.stage==='trial'){release();page('choice',2);showCue(cue)}
      else review(false,true,cue.speech)
      return
     }
     showCue(cue)
     frames++
     if(t-bucket>=1000){txt('fps',Math.round(frames*1000/(t-bucket))+' FPS');frames=0;bucket=t}
    }catch(e){
     console.error(e);pause('识别中断，请先重试加载');model?.close();model=null;$('load').hidden=false;$('retry').hidden=false;txt('status','识别中断')
    }
   }
   raf=requestAnimationFrame(loop)
  }
  raf=requestAnimationFrame(loop)
 }catch(e){if(id===token){pause('相机未开启');hint('相机未开启',e.name==='NotAllowedError'?'请允许 Safari 访问相机，然后点继续。':'请用 Safari 打开，关闭占用相机的应用后点继续。')}}
}
function draw(p,w,h,r){
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.clearRect(0,0,w,h);if(!p)return
 ctx.lineCap='round';ctx.lineWidth=Math.max(3,w/200);ctx.strokeStyle=r.error||r.live?'#ffd4a1':'#c7fa81';ctx.fillStyle='white'
 const links=action.view==='side'?(r.side==='left'?[[11,13],[13,15],[11,23]]:r.side==='right'?[[12,14],[14,16],[12,24]]:[]):[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24]]
 for(const [i,j] of links){
  const a=p[i],b=p[j];if(!a||!b||a.visibility<.55||b.visibility<.55)continue
  ctx.beginPath();ctx.moveTo(a.x*w,a.y*h);ctx.lineTo(b.x*w,b.y*h);ctx.stroke()
  for(const v of [a,b]){ctx.beginPath();ctx.arc(v.x*w,v.y*h,ctx.lineWidth,0,7);ctx.fill()}
 }
}
function complete(r){
 const {kind,count}=course
 record(r)
 txt('count',count)
 const li=document.createElement('li')
 const detail=manual?'手动确认':(r.side?(r.side==='left'?'左':'右')+'侧屈肘峰值 ':'较低侧峰值 ')+r.peak+'° · 放下 '+r.down+' 秒。'+r.hint
 li.textContent=kind+' · '+(r.counted?'第 '+count+' 次':'未计数')+' · '+detail
 $('log').append(li);$('records').hidden=false
}
function begin(stage,weighted=false){
 const trial=stage==='trial'
 if(trial){
  course=new Course(manual?{...action,createEngine:()=>new Manual()}:action)
  startJournal(action.id);$('log').replaceChildren();$('records').hidden=true;$('records').open=false
  txt('readyNote',manual?'选好后有 5 秒准备时间。':'选好后重新站位，等开始提示。')
 }else course.begin(stage,weighted)
 startSet(course,manual?'manual':'auto')
 const title=action.name+' · '+(trial?'空手试做':course.kind)+' '+course.goal+' 次'
 if(manual){
  txt('paceTitle',title);$('pose').src=action.poster
  rhythm();return
 }
 page('live',trial?1:2)
 txt('round',title)
 txt('leftLabel',action.view==='side'?'近侧':'左臂')
 txt('rightLabel',action.view==='side'?'肘内角':'右臂')
 txt('count',0);start()
}
let beatTimer,beat,actual
function showBeat(){
 const step=beat<0?0:beat%2===0?1:2
 const available=demo.readyState>=1&&!demo.error
 $('pose').hidden=available
 if(available)demo.currentTime=action.lessons[step][2]
}
function rhythm(){
 page('pace',course.stage==='trial'?1:2)
 $('beats').replaceChildren(...Array.from({length:course.goal},()=>document.createElement('span')))
 beat=-1;runBeat()
}
function runBeat(){
 const id=++token
 navigator.wakeLock?.request('screen').then(lock=>{if(id===token)wake=lock;else lock.release()}).catch(()=>{})
 txt('rest','暂停')
 function tick(){
  if(id!==token)return
  if(beat>=2*course.goal)return confirmCount()
  const ready=beat===-1,up=beat%2===0,index=Math.floor(beat/2)
  const cue=ready?'准备，5 秒后开始':up?action.up:action.down
  txt('paceStage',ready?'节奏跟练 · 不开相机':'口令 '+(index+1)+' / '+course.goal)
  showBeat()
  txt('paceCue',cue);speak(ready?'准备，五秒后开始。不舒服就停。':cue)
  Array.from($('beats').children).forEach((el,i)=>el.classList.toggle('lit',i<=index))
  beatTimer=setTimeout(()=>{beat++;tick()},ready?5000:up?2300:3000)
 }
 tick()
}
function pauseBeat(){
 release();txt('paceCue','已暂停');txt('rest','继续')
}
$('rest').onclick=()=>{if($('rest').textContent==='继续')runBeat();else pauseBeat()}
function confirmCount(){
 release();page('confirm',course.stage==='trial'?1:2)
 txt('confirmTitle',$('paceTitle').textContent)
 actual=null;$('submitCount').disabled=true;txt('submitCount','确认次数')
 $('numbers').replaceChildren()
 for(let i=0;i<=course.goal;i++){
  const button=document.createElement('button')
  button.textContent=i;button.setAttribute('aria-pressed','false')
  button.onclick=()=>{
   actual=i
   for(const el of $('numbers').children)el.setAttribute('aria-pressed',el===button)
   $('submitCount').disabled=false
   txt('submitCount',i===0?'不记录本组并结束':i<course.goal?'确认 '+i+' 次并结束练习':'确认 '+i+' 次')
  }
  $('numbers').append(button)
 }
 speak('先休息，放好手里的东西。请确认实际次数。')
}
$('stopBeat').onclick=confirmCount
$('restartBeat').onclick=rhythm
$('submitCount').onclick=()=>{
 if(mode!=='confirm'||actual===null)return
 $('submitCount').disabled=true
 for(let i=0;i<actual;i++)complete(course.step({confirmed:true}).result)
 if(course.stage==='trial'&&course.count===course.goal){
  page('choice',2);speak('试做完成。可以休息或继续跟练。')
 }else review(false,course.stage==='work'&&course.count===course.goal)
}
function answer(i){
 if(plans.active&&i===3)return plans.recap(true)
 const {responses}=action
 $('feel').hidden=true;$('advice').hidden=false;txt('answer',responses[i][0]);txt('next',responses[i][1]);$('again').hidden=i===3
 speak(responses[i].join('。'))
}
function review(pain=false,finished=false,speech=reviewSpeech(course,finished)){
 release();endJournal(finished)
 if(plans.active){
  if(!finished)return plans.recap(pain,course.total)
  plans.finish(action.id,course.total)
 }else txt('again','回到示范')
 page('review',3);txt('summary',action.name+' · 共完成 '+course.total+' 次，含空手试做。'+(pain?'':'选择最贴近的感受。'))
 $('advice').hidden=true;$('feel').hidden=false;$('again').hidden=true
 if(pain)answer(3);else speak(speech)
}
$('try').onclick=()=>{manual=true;begin('trial')}
$('weighted').onclick=()=>begin('work',true);$('empty').onclick=()=>begin('work')
$('pause').onclick=()=>{if($('pause').textContent==='继续')start();else pause()}
$('finish').onclick=$('leave').onclick=$('discard').onclick=()=>review()
$('pain').onclick=$('discomfort').onclick=$('stopPain').onclick=$('confirmPain').onclick=()=>review(true)
;[...$('feel').children].forEach((el,i)=>el.onclick=()=>answer(i))
$('again').onclick=()=>{if(plans.active)return plans.advance();window.speechSynthesis?.cancel();page('learn',0);demo.currentTime=0;showStep(0);if(demo.src)demo.play().catch(()=>{})}
function background(){
 if(mode==='live')pause('已离开页面，相机已关闭')
 else if(mode==='pace')pauseBeat()
 else{token++;demo.pause();window.speechSynthesis?.cancel()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)background()})
window.addEventListener('pagehide',background)
page('home');checkOffline()
