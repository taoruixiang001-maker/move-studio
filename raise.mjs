import {mountRowLesson} from './row-lesson.mjs'
import {drawRowGuide} from './row-overlay.mjs'
import {routineUI} from './routine-ui.mjs'
import {startJournal,startSet,record,endJournal} from './journal.mjs'
import {checkOffline} from './install.mjs'
import {loadPose} from './vision.mjs'
import {metric} from './core/history.mjs'
import {Course} from './core/course.mjs'
import {catalog,Manual} from './core/catalog.mjs'
import {Cues,reviewSpeech,feedback} from './core/lesson.mjs'
import {fromMediaPipe} from './adapters/mediapipe.mjs'
let course,action,manual,observations
const labels={
 'bent-over-row':['近侧','肘内角'],
 'bodyweight-good-mornings':['近侧','躯干前倾'],
 'wall-push-up':['近侧','屈肘角'],
 'shoulder-blade-squeezes':['左屈肘','右屈肘'],
 'wall-slides':['左上臂抬角','右上臂抬角'],
 'reverse-fly':['左上臂抬角','右上臂抬角'],
 'lateral-raise':['左臂与躯干','右臂与躯干']
}
const $=id=>document.getElementById(id),txt=(id,s)=>{if($(id).textContent!==String(s))$(id).textContent=s}
const demo=$('demo'),camera=$('camera'),canvas=$('preview').querySelector('canvas'),ctx=canvas.getContext('2d')
const steps=[...document.querySelectorAll('.steps button')]
let audio=true,model,loading=false,mode='home',stream,token=0,raf
const voiceAvailable=!!(window.speechSynthesis&&globalThis.SpeechSynthesisUtterance)
function textOnly(){
 audio=false
 $('voice').setAttribute('aria-pressed',false)
 txt('voice',voiceAvailable?'重试语音':'仅字幕')
}
if(!voiceAvailable){textOnly();$('voice').disabled=$('explain').disabled=true}
function speak(s,queue=false){
 if(!audio||!window.speechSynthesis)return false
 try{
  if(!queue)speechSynthesis.cancel()
  if(!s)return false
  const u=new SpeechSynthesisUtterance(s)
  u.lang='zh-CN';u.rate=1.03
  u.onerror=e=>{if(audio&&e.error!=='canceled'&&e.error!=='interrupted')textOnly()}
  speechSynthesis.speak(u)
  return true
 }catch{textOnly();return false}
}
$('voice').onclick=()=>{
 audio=!audio;$('voice').setAttribute('aria-pressed',audio);txt('voice',audio?'语音 开':'语音 关')
 if(!audio)window.speechSynthesis?.cancel();else speak('语音已开启')
}
const nav=document.querySelector('nav')
txt('actionCount',catalog.length+' 个动作')
let selected=-1,videoRequest,videoURL
for(const [i,item] of catalog.entries()){
 const card=document.createElement('button')
 card.className='card'
 card.innerHTML='<img alt="" class="'+(item.frames?'illustrated':'')+'" src="'+item.poster+'"><span><small>'+String(i+1).padStart(2,'0')+'　'+item.target+'</small><b>'+item.name+'</b><small>'+item.capability+'</small></span><i aria-hidden="true">›</i>'
 card.onclick=()=>choose(item)
 $('catalog').append(card)
}
$('searchAction').oninput=()=>{
 const term=$('searchAction').value.trim().toLowerCase()
 let count=0
 catalog.forEach((a,i)=>{
  const match=[a.name,a.target,a.capability,'空手 徒手',a.dumbbells?'哑铃':'',a.frames?'图示':'视频'].some(label=>label.toLowerCase().includes(term))
  $('catalog').children[i].hidden=!match
  if(match)count++
 })
 txt('actionCount',count+' 个动作')
 $('noActions').hidden=count!==0
}
const plans=routineUI({page,choose,home,speak})
const rowing=()=>action?.id==='bent-over-row'
let stopLesson
function unmountLesson(){
 stopLesson?.()
 stopLesson=null
}
function switchDemo(video){
 unmountLesson()
 demo.pause()
 window.speechSynthesis?.cancel()
 $('rowLesson').hidden=video
 $('originalDemo').hidden=!video
 $('rowSwitch').setAttribute('aria-pressed',video)
 txt('rowSwitch',video?'看发力动画':'看分步视频')
 if(video){
  if(demo.src&&!demo.error)demo.play().catch(()=>{})
  else if(!videoRequest)getDemo()
 }else if($('rowLesson').querySelector){
  stopLesson=mountRowLesson($('rowLesson'),{speak})
 }
}
$('rowSwitch').onclick=()=>switchDemo(!$('rowLesson').hidden)
$('historyBtn').addEventListener?.('click',()=>stopLesson?.pause())
$('openRow').onclick=()=>choose(catalog.find(item=>item.id==='bent-over-row'))
function openHash(){
 if(mode==='home'&&window.location?.hash==='#row'&&!$('journal').open)$('openRow').onclick()
}
window.addEventListener('hashchange',openHash)
function choose(item){
 clearLesson()
 action=item
 txt('name',item.name);txt('target',item.target)
 $('hearSetup').hidden=!item.view||!voiceAvailable
 $('hearSetup').onclick=()=>{stopLesson?.pause();speak(item.setup+item.limit)}
 txt('guide',item.setup);txt('limit',item.limit)
 txt('stepFocus',item.focus?'本步重点 · '+item.focus:'')
 txt('choiceTip',item.bodyweightOnly&&item.dumbbells?'本步只做空手练习。没有不适再继续。':item.choice)
 $('weighted').hidden=$('weighted').disabled=!!item.bodyweightOnly
 txt('try','节奏试做 '+item.trialGoal+' 次 · 不开相机')
 txt('cameraStart',(item.view==='side'?'侧面':'正面')+'相机 · 空手试做 '+item.trialGoal+' 次')
 $('cameraStart').hidden=!item.view
 $('cameraStart').classList.toggle('primary',!!item.view)
 $('try').classList.toggle('primary',!item.view)
 txt('weighted',item.bodyweightOnly?'':item.dumbbells+' 只轻哑铃 · '+item.workGoal+' 次')
 txt('empty','继续空手 · '+item.workGoal+' 次')
 steps.forEach((el,i)=>el.textContent='①②③'[i]+' '+item.labels[i])
 item.feels.forEach((label,i)=>$('feel').children[i].textContent=label)
 const illustrated=!!item.frames
 demo.hidden=$('play').hidden=$('rate').hidden=$('demoNote').hidden=illustrated
 $('illustration').hidden=$('artNote').hidden=$('paceArt').hidden=!illustrated
 $('pose').classList.toggle('illustrated',illustrated)
 if(!illustrated)demo.poster=item.poster
 $('rowSwitch').hidden=!rowing()
 $('originalDemo').hidden=rowing()
 $('rowLesson').hidden=!rowing()
 if(rowing()){
  txt('cameraStart','侧面相机 · 空手 '+item.trialGoal+' 次')
  txt('try','不开相机试做')
 }
 selected=-1;showStep(0);page('learn',0)
 if(rowing())switchDemo(false)
 if(!illustrated)getDemo()
}
function clearLesson(){
 unmountLesson()
 release();videoRequest?.abort();demo.onloadeddata=demo.onerror=null
 demo.removeAttribute('src');demo.load()
 if(videoURL)URL.revokeObjectURL(videoURL)
 videoURL=null;course=action=null
 $('records').hidden=true;$('saveNote').hidden=true
}
function home(){
 clearLesson()
 if(window.location?.hash==='#row')window.history.replaceState(null,'',window.location.pathname+window.location.search)
 page('home')
}
$('back').onclick=()=>{
 if(mode==='pace')return review()
 if(['learn','review','planDetails','recap','path'].includes(mode))home()
}
function frame(img,i){
 img.alt=action.name+' · '+action.lessons[i][0]
 img.src=action.frames[action.lessons[i][2]]
}
function showStep(i){
 if(selected===i)return
 selected=i;txt('key',action.lessons[i][0]);txt('tip',action.lessons[i][1]);txt('stage',action.labels[i])
 if(action.frames)frame($('illustration'),i)
 steps.forEach((el,j)=>{el.classList.toggle('selected',i===j);el.setAttribute('aria-pressed',i===j)})
}
function explain(){speak(action.lessons[selected].slice(0,2).join('。'))}
let freeze=false,slow=false
steps.forEach((el,i)=>el.onclick=()=>{
 freeze=true;demo.pause();showStep(i);if(!action.frames&&demo.readyState)demo.currentTime=action.lessons[i][2];explain()
})
demo.ontimeupdate=()=>{if(!demo.paused&&action?.stepAt)showStep(action.stepAt(demo.currentTime))}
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
   else if(mode==='learn'&&!$('originalDemo').hidden&&!loading&&!document.hidden&&!$('journal').open)demo.play().catch(()=>{})
  }
  demo.onerror=()=>{$('pose').hidden=false;txt('demoNote','视频无法播放，可看下方分步教学');$('demoNote').hidden=false}
  demo.src=videoURL;demo.load()
 }catch{if(!request.signal.aborted)txt('demoNote','加载失败，点播放示范重试')}
 finally{if(videoRequest===request)videoRequest=null}
}
$('play').onclick=()=>{if(videoRequest)return;if(!demo.src||demo.error)return getDemo();if(demo.paused)demo.play().catch(()=>{});else demo.pause()}
function page(name,n){
 if(mode==='choice'&&rowing()){
  txt('rowTip','')
  $('choiceTip').hidden=false
  for(const option of $('rowOptions').children)option.setAttribute('aria-pressed',false)
 }
 mode=name
 if(name!=='learn')unmountLesson()
 document.body?.classList.toggle('rowMode',rowing()&&['learn','live'].includes(name))
 if(name==='choice')resetRowCheck()
 const busy=['live','pace','confirm','choice'].includes(name)
 if(name==='home')plans.renderHome()
 const lesson=['learn','review'].includes(name)||busy
 $('historyBtn').hidden=busy||name==='interval'
 $('back').hidden=(busy&&name!=='pace')||name==='home'||name==='interval'
 txt('back',name==='pace'?'结束练习':'‹ 首页')
 $('voice').hidden=!lesson
 nav.hidden=!lesson
 $('planProgress').hidden=!plans.active||(!lesson&&name!=='interval')
 $('stepFocus').hidden=!action?.focus||!['learn','live','pace','choice'].includes(name)
 $('device').hidden=busy||name==='interval'
 $('update').disabled=busy||name==='interval'
 $('installTips').hidden=name!=='home'||navigator.standalone||matchMedia('(display-mode: standalone)').matches
 $('raiseInfo').hidden=name!=='learn'||action.id!=='lateral-raise'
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
 }catch{
  $('retry').hidden=false
  if(!$('load').hidden){
   const msg='识别加载失败，可重试或选节奏跟练。'
   txt('status',msg+' '+$('status').textContent)
   speak(msg)
  }
 }
 finally{loading=false;$('cameraStart').disabled=false}
}
async function cameraTrial(){
 if(mode!=='learn'||!action.view||loading)return
 const id=++token
 stopLesson?.pause()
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
function release(keepVoice=false){
 wake?.release().catch(()=>{});wake=null
 token++;cancelAnimationFrame(raf);if(!keepVoice)window.speechSynthesis?.cancel()
 stream?.getTracks().forEach(track=>track.stop());stream=null;camera.srcObject=null
 ctx.clearRect(0,0,canvas.width,canvas.height);course?.pause();clearTimeout(beatTimer)
 txt('left','—');txt('right','—');txt('fps','相机已关');txt('phase','暂停');txt('pause','继续')
}
function pause(msg='练习已暂停'){
 release();hint(msg,'已保留次数。点继续重新站位，或改为节奏跟练。')
 if(!document.hidden)speak(msg+'。次数已保留。')
}
async function start(){
 if(!model){$('load').hidden=false;if(!loading)await init();return}
 const cues=new Cues(action.view,action.id)
 let currentTip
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
  const track=media.getVideoTracks()[0]
  track.onended=track.onmute=()=>{if(token===id)pause('相机中断')}
  await camera.play();if(token!==id)return
  navigator.wakeLock?.request('screen').then(lock=>{if(id===token)wake=lock;else lock.release()}).catch(()=>{})
  txt('pause','暂停');txt('fps','相机已开')
  if(rowing())draw(null,camera.videoWidth,camera.videoHeight)
  let prev=-1,last=-100,frames=0,bucket=performance.now(),lastVideo=bucket
  function loop(t){
   if(token!==id)return
   if(camera.readyState>=2&&camera.currentTime!==prev&&t-last>=55){
    lastVideo=last=t;prev=camera.currentTime
    try{
     const poses=model.detectForVideo(camera,t).landmarks,w=camera.videoWidth,h=camera.videoHeight
     const r=course.step(fromMediaPipe(poses,w,h,t))
     if(r.ignored){raf=requestAnimationFrame(loop);return}
     draw(poses.length===1?poses[0]:null,w,h,r)
     txt('phase',r.error?'调整站位':course.phase)
     if(action.view==='side'){
      txt('left',r.side==='left'?'左':r.side==='right'?'右':'—')
      const angle=action.id==='bent-over-row'?r.elbowAngle:r[r.side]
      txt('right',angle!=null?Math.round(angle)+'°':'—')
     }else{
      txt('left',r.left!=null?Math.round(r.left)+'°':'—');txt('right',r.right!=null?Math.round(r.right)+'°':'—')
     }
     const cue=cues.next(r,course,t)
     // An engine emits at most one live correction per attempt, even when
     // there is no completed cycle to record. Keep it out of the journal.
     if(r.live||cue?.reviewHint){
      currentTip={live:r.live||cue.reviewHint}
      observations.push(currentTip)
     }
     if(r.result){
      if(currentTip&&r.result.hint===currentTip.live)observations.pop()
      complete(r.result)
     }
     if(r.result||r.error||course.phase==='准备'||course.phase==='站位')currentTip=null
     if(r.done){
      if(course.stage==='trial'){
       release(!!cue?.queue);page('choice',2)
       txt('trialFeedback',feedback(action,observations))
       showCue(cue)
      }
      else review(false,true,cue?.speech,cue?.queue)
      return
     }
     showCue(cue)
     frames++
     if(t-bucket>=1000){txt('fps',Math.round(frames*1000/(t-bucket))+' FPS');frames=0;bucket=t}
    }catch(e){
     console.error(e);pause('识别中断，可改为节奏跟练')
     try{model?.close()}catch{}
     model=null;$('load').hidden=false;$('retry').hidden=false;txt('status','识别中断，可重试加载')
     return
    }
   }
   if(t-lastVideo>4000)return pause('相机画面中断')
   raf=requestAnimationFrame(loop)
  }
  raf=requestAnimationFrame(loop)
 }catch(e){if(id===token){pause(e.name==='NotAllowedError'?'未获得相机权限，可改为节奏跟练':'相机未开启，可改为节奏跟练')}}
}
function draw(p,w,h,r){
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.clearRect(0,0,w,h)
 if(rowing())drawRowGuide(ctx,w,h,r)
 if(!p)return
 ctx.lineCap='round';ctx.lineWidth=Math.max(3,w/200);ctx.strokeStyle=r.error||r.live?'#ffd4a1':'#c7fa81';ctx.fillStyle='white'
 let links=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24]]
 if(action.view==='side'){
  if(!r.side)return
  links=[[11,23]]
  if(action.id!=='bodyweight-good-mornings')links.push([11,13],[13,15])
  if(action.id!=='bent-over-row')links.push([23,25],[25,27],[27,31])
  if(r.side==='right')links=links.map(pair=>pair.map(i=>i+1))
 }
 const visible=a=>a?.visibility>.55&&a.visibility<=1&&a.x>.018&&a.x<.982&&a.y>.015&&a.y<.985
 for(const [i,j] of links){
  const a=p[i],b=p[j];if(!visible(a)||!visible(b))continue
  ctx.beginPath();ctx.moveTo(a.x*w,a.y*h);ctx.lineTo(b.x*w,b.y*h);ctx.stroke()
  for(const v of [a,b]){ctx.beginPath();ctx.arc(v.x*w,v.y*h,ctx.lineWidth,0,7);ctx.fill()}
 }
}
function complete(r){
 const {kind,count}=course
 observations.push(r)
 record(r,manual?'manual':'auto')
 txt('count',count)
 const li=document.createElement('li')
 const detail=manual?'手动确认':(r.side?(r.side==='left'?'左':'右')+'侧':action.id==='lateral-raise'?'较低侧':'')+metric(action.id)+'峰值 '+r.peak+'° · 回程 '+r.down+' 秒。'+r.hint
 li.textContent=kind+' · '+(r.counted?'第 '+count+' 次':'未计数')+' · '+detail
 $('log').append(li);$('records').hidden=false
}
function begin(stage,weighted=false){
 if(weighted&&(action.bodyweightOnly||$('weighted').disabled))return
 const trial=stage==='trial'
 if(trial){
  observations=[]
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
 const [left,right]=labels[action.id]
 txt('leftLabel',left);txt('rightLabel',right)
 txt('count',0);start()
}
$('useManual').onclick=()=>{
 if(mode!=='live')return
 release()
 // Change only the counting source. Keep the same goal, stage and journal set.
 manual=true
 course.createEngine=()=>new Manual()
 const engine=course.createEngine()
 engine.count=course.count
 course.engine=engine
 txt('readyNote','选好后有 5 秒准备时间。接下来不开相机。')
 txt('paceTitle',action.name+' · '+course.kind+'已计 '+course.count+' 次，再做 '+remaining()+' 次')
 $('pose').src=action.poster
 rhythm()
}
const remaining=()=>course.goal-course.count
let beatTimer,beat,actual
function showBeat(){
 const step=beat<0?0:beat%2===0?1:2
 if(action.frames){
  $('pose').hidden=false
  return frame($('pose'),step)
 }
 $('pose').alt=''
 const available=demo.readyState>=1&&!demo.error
 $('pose').hidden=available
 if(available)demo.currentTime=action.lessons[step][2]
}
function rhythm(){
 page('pace',course.stage==='trial'?1:2)
 $('beats').replaceChildren(...Array.from({length:remaining()},()=>document.createElement('span')))
 beat=-1;runBeat()
}
function runBeat(){
 const id=++token
 navigator.wakeLock?.request('screen').then(lock=>{if(id===token)wake=lock;else lock.release()}).catch(()=>{})
 txt('rest','暂停')
 function tick(){
  if(id!==token)return
  if(beat>=2*remaining())return confirmCount()
  const ready=beat===-1,up=beat%2===0,index=Math.floor(beat/2)
  const cue=ready?(action.ready||'准备，5 秒后开始'):up?action.up:action.down
  txt('paceStage',ready?'节奏跟练 · 不开相机':'口令 '+(index+1)+' / '+remaining())
  showBeat()
  txt('paceCue',cue);speak(ready&&!action.ready?'准备，五秒后开始。不舒服就停。':cue)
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
 txt('discard',course.count?'保留相机次数并结束':'跳过本组并结束')
 txt('confirmHelp',course.count?'只选切换后做完的次数。相机已计 '+course.count+' 次，不用重复确认。':'只选完整做完的次数，未确认的次数不会保存。')
 actual=null;$('submitCount').disabled=true;txt('submitCount','确认次数')
 $('numbers').replaceChildren()
 for(let i=0;i<=remaining();i++){
  const button=document.createElement('button')
  button.textContent=i;button.setAttribute('aria-pressed','false')
  button.onclick=()=>{
   actual=i
   for(const el of $('numbers').children)el.setAttribute('aria-pressed',el===button)
   $('submitCount').disabled=false
   txt('submitCount',i===0?(course.count?'保留相机次数并结束':'不记录本组并结束'):i<remaining()?'确认 '+i+' 次并结束练习':'确认 '+i+' 次')
  }
  $('numbers').append(button)
 }
 speak((course.weighted?'先放好哑铃。':'先休息一下。')+'请确认实际次数。')
}
$('stopBeat').onclick=confirmCount
$('restartBeat').onclick=rhythm
$('submitCount').onclick=()=>{
 if(mode!=='confirm'||actual===null)return
 $('submitCount').disabled=true
 for(let i=0;i<actual;i++)complete(course.step({confirmed:true}).result)
 if(course.stage==='trial'&&course.count===course.goal){
  page('choice',2);txt('trialFeedback',feedback(action,observations));speak('试做完成。休息好后可跟练 '+action.workGoal+' 次。')
 }else review(false,course.stage==='work'&&course.count===course.goal)
}
function resetRowCheck(){
 $('rowCheck').hidden=!rowing()
 if(!rowing())return
 const options=[...$('rowOptions').children]
 const tips=['下次拉到背部轻轻收紧就够了，慢慢放回。','先空手，手指放松，让肘贴着身侧往后走。','先站直休息。能稳住再空手小幅拉，仍不稳就先到这里。']
 function select(index){
  options.forEach((option,i)=>option.setAttribute('aria-pressed',i===index))
  txt('rowTip',tips[index]??'')
  $('choiceTip').hidden=index>0
  $('weighted').hidden=$('weighted').disabled=!!action.bodyweightOnly||index>0
 }
 select(-1)
 options.forEach((option,i)=>option.onclick=()=>{
  if(mode!=='choice')return
  const chosen=option.getAttribute('aria-pressed')==='true'?-1:i
  select(chosen)
  speak(tips[chosen]??'')
 })
}
function answer(i){
 if(mode!=='review'||$('feel').hidden)return
 if(i===3){$('quality').hidden=$('again').hidden=true;$('records').hidden=true;txt('summary',action.name+' · 练习已结束。')}
 if(plans.active&&i===3){$('feel').hidden=true;return plans.recap(true,plans.inPath?course.total:0)}
 if(plans.inPath)plans.finish(action.id,course.total)
 const {responses}=action
 $('feel').hidden=true;$('advice').hidden=false;txt('answer',responses[i][0]);txt('next',responses[i][1]);$('again').hidden=i===3
 speak(responses[i].join('。'))
}
function review(pain=false,finished=false,speech=reviewSpeech(course,finished),queue=false){
 release(queue);endJournal(finished)
 if(plans.active){
  if(!finished)return plans.recap(pain,course.total)
  if(!plans.inPath)plans.finish(action.id,course.total)
 }else txt('again','回到示范')
 page('review',3);txt('summary',action.name+' · 共完成 '+course.total+' 次，含空手试做。'+(pain?'':plans.inPath?'请确认感受后再继续，选择不会保存。':'选择最贴近的感受。'))
 $('quality').hidden=pain;txt('quality',pain?'':feedback(action,observations))
 $('advice').hidden=true;$('feel').hidden=false;$('again').hidden=true
 if(pain)answer(3);else speak(speech,queue)
}
$('try').onclick=()=>{manual=true;begin('trial')}
$('weighted').onclick=()=>begin('work',true);$('empty').onclick=()=>begin('work')
$('pause').onclick=()=>{if($('pause').textContent==='继续')start();else pause()}
$('finish').onclick=$('leave').onclick=$('discard').onclick=()=>review()
$('pain').onclick=$('discomfort').onclick=$('stopPain').onclick=$('confirmPain').onclick=()=>review(true)
;[...$('feel').children].forEach((el,i)=>el.onclick=()=>answer(i))
$('again').onclick=()=>{if(mode!=='review'||$('again').hidden)return;if(plans.active)return plans.advance();window.speechSynthesis?.cancel();page('learn',0);showStep(0);if(rowing())return switchDemo(false);if(action.frames)return;demo.currentTime=0;if(demo.src)demo.play().catch(()=>{})}
function background(){
 if(mode==='live'){release();hint('已离开页面，相机已关闭','次数已保留，请重新站位。')}
 else if(mode==='pace')pauseBeat()
 else{token++;stopLesson?.pause();demo.pause();window.speechSynthesis?.cancel()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)background()})
window.addEventListener('pagehide',background)
page('home');openHash();checkOffline()
