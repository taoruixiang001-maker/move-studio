import {player} from './row-motion.mjs'
import {watchRow} from './row-watch.mjs'

// One player and at most one opt-in observation per lesson. No training log writes.
export function runLesson(course){
const {id,name,steps,feelings,drills,cameraNotes,suggest,camera,weight}=course
const single='./#action/'+id
const $=id=>document.getElementById(id)
const panel=$('lesson'),prev=$('prev'),exit=$('exit')
const source=new URLSearchParams(location.search).get('from')
const fromMove=source==='row'||source==='single'
const dest=source==='home'?'./':fromMove?single:'./videos.html'
exit.href=dest
const icons={
 next:'M9 5l7 7-7 7', arrow:'M4 12h16m-6-6 6 6-6 6',
 camera:'M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 back:'M8 3v2L3 8v5l3 1 1 7m9-18v2l5 3v5l-3 1-1 7m-5-11v8m-5-8 2 2-1 3m9-5-2 2 1 3',
 arms:'M5 15 7 5l3-2 3 2-2 3H9l1 6c2-4 6-5 9-2l2 3c0 5-6 6-11 5l-6-3z',
 unstable:'M3 8c3-4 6-4 9 0s6 4 9 0M3 16c3-4 6-4 9 0s6 4 9 0',
 unsure:'M8 8a4 4 0 1 1 6 3.5c-2 1-2 1.5-2 3M12 19h.01',
 pain:'M8 2h8l6 6v8l-6 6H8l-6-6V8zM12 7v6m0 4h.01',
 rest:'M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h2a3 3 0 0 1 0 6h-2M8 3v2m5-2v2',
 focus:'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 adjust:'M4 7h6m4 0h6M4 17h11m4 0h1M10 4v6m6 4v6',
 stable:'M3 12l6 6L21 6'
}
function icon(key){return '<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'}
const link=(url,label,style='secondary')=>'<a class="'+style+'" href="'+url+'">'+label+'</a>'
function btn(action,label,style='primary'){
 return '<button class="'+style+'" data-go="'+action+'">'+label+(style==='primary'?icon('arrow'):'')+'</button>'
}
const endLink=()=>link(dest,source==='home'?'返回训练首页':fromMove?'返回动作单练':'返回动作库','primary')
const sideButton=()=>btn('camera',icon('camera')+'用相机看动作','subtle')
let stepIndex=0,current='step',drill='',round=0,firstFeel='',issue=null,cameraCount=null
let playback,stopWatch,backAction,goal=2,workClip='bare',generation=0
function cleanup(){
 generation++
 stopWatch?.();stopWatch=null
 playback?.close();playback=null
}
function content({title,text='',label,buttons,clip,info,extra='',foot='',back,stop=false,mode='',symbol,goal=0,mark=4}){
 cleanup()
 backAction=back
 prev.hidden=!back
 $('safety').hidden=stop
 $('steps').hidden=stop
 for(const [i,el] of [...$('steps').children].entries())el.className=i<mark?'done':i===mark?'here':''
 panel.className=mode
 panel.innerHTML=`
 <div class="copy">
  ${symbol?'<div class="sign '+(stop&&symbol!=='stable'?'rest':'')+'">'+icon(symbol)+'</div>':''}
  <div class="eyebrow">${label}</div>
  <h1 tabindex="-1">${title}</h1>
  ${text?'<p>'+text+'</p>':''}
  ${info?.tip?'<p class="note">'+info.tip+'</p>':''}
 </div>
 <div class="stage">${extra}</div>
 <div class="actions">${buttons}${foot?'<p class="helper">'+foot+'</p>':''}</div>`
 window.scrollTo(0,0)
 if(generation>1)panel.querySelector('h1').focus({preventScroll:true})
 if(clip){
  const stamp=generation
  const media=course.media?.(clip,info)
  playback=player(panel.querySelector('.stage'),{...info,...media,title,clip},goal,()=>{
   if(stamp===generation)go('report')
  })
 }
}
const numbered=(n,label)=>'<b>0'+(n+1)+' / 05</b><i></i>'+label
const explain=()=>drill?drills[drill]:steps.at(-1)
const lastStep=steps.length-1
function step(n){
 current='step';stepIndex=n
 drill='';round=0;firstFeel='';issue=null;cameraCount=null
 const item=steps[n],idx=n<4?n:n-1
 const last=n===lastStep
 content({...item,info:item,label:numbered(idx,item.label),mark:idx,
  back:n?()=>step(n-1):null,
  buttons:btn(last?'train':'next',item.next)+(last&&camera?sideButton():'')})
}
function adjust(){
 current='adjust'
 const item=explain()
 content({...item,info:item,label:'针对性复练',back:drill==='return'?()=>go('stability'):()=>go('feel'),
  buttons:btn('train',item.next)+(drill==='hinge'||course.media?btn('rest','今天先休息','subtle'):''),
  foot:drill==='hinge'?'仍有不适就停下。':'只练两次，按自己的节奏来。'})
}
function watchError(msg){
 current='error'
 content({mode:'simple',symbol:'camera',title:'相机已关闭',text:msg,label:camera.side+'观察',
  buttons:btn('train','改为空手自练')+btn('camera','重新摆位','secondary')+(cameraCount!=null?btn('feel','已经试过，选体感','subtle'):''),
  back:()=>step(lastStep)})
}
function observe(){
 current='watch';issue=null;cameraCount=null
 content({label:camera.side+'观察',title:'正在准备相机',text:camera.setup,
  extra:'<div class="camera"><video muted playsinline aria-label="前置相机预览"></video><span class="loading">正在准备…</span><span class="liveBadge">0 / 2</span></div>',
  buttons:btn('manual','关闭相机，自己练','secondary')+btn('observed','做完了，选体感','subtle'),
  foot:camera.note,back:()=>go('camera')})
 const stamp=generation
 const video=panel.querySelector('video')
 const finished=panel.querySelector('[data-go="observed"]')
 finished.hidden=true
 stopWatch=watchRow(video,s=>{
  if(stamp!==generation)return
  panel.querySelector('h1').textContent=s.title
  panel.querySelector('.copy p').textContent=s.note
  panel.querySelector('.liveBadge').textContent=s.count+' / 2'
  panel.querySelector('.loading').hidden=!s.loading
  finished.hidden=s.loading
  if(!s.loading){cameraCount=s.count;issue=s.issue}
 },res=>{
  if(stamp!==generation)return
  issue=res.issue
  if(res.count)cameraCount=res.count
  if(res.error)watchError(res.error)
  else go('feel')
 },camera)
}
function repeat(work=false){
 goal=work?4:2
 current='reps'
 const item=work?{clip:workClip}:explain()
 const clip=item.practiceClip||item.clip
 const folding=item.clip==='hinge'
 const text=folding?'舒服的幅度就够了。无痛、能站稳，再考虑加上手臂。':
  work&&workClip==='loaded'?weight:item.repeatText||course.trialText
 const title=work?(workClip==='bare'?'空手再做四次':'轻哑铃做四次'):item.cue||course.trialTitle
 content({clip,goal,title,text,label:work?'巩固动作':drill?'再试两次':'空手两次',
  info:item,back:()=>work?go('ready'):drill?adjust():step(lastStep),
  buttons:btn('report',work?'结束这组':folding?'站稳后，看看感觉':'做完了，选体感','secondary'),
  foot:'屏幕只演示节奏，不统计你的次数。'})
}
function feel(){
 current='feel'
 if(!round){drill='';firstFeel=''}
 let feedback=''
 if(cameraCount!=null||issue){
  feedback=(camera.createEngine?issue:cameraNotes[issue])|| (cameraCount>=2?'镜头看到了两次往返。':'镜头没看全两次，按实际感受选就好。')
  feedback+='<br>相机看不到肌肉发力。'
 }
 const before=feelings.find(([id])=>firstFeel===id)?.[1]
 content({label:round?'再感受一次':'试做反馈',title:round?'这次感觉怎么样？':'刚才感觉怎么样？',
  text:round?'上次你选了「'+before+'」。这次按真实感受选就好。':'先停下来，选最接近的一项。',
  extra:feedback?'<div class="statusCard">'+feedback+'</div>':'',mode:'prompt',stop:false,
  back:()=>round?adjust():step(lastStep),
  buttons:'<div class="list">'+feelings.map(([k,s])=>'<button data-feel="'+k+'" class="choice '+(k==='pain'?'danger':'')+'"><span class="symbol">'+icon(course.symbols?.[k]||k)+'</span>'+s+icon('next')+'</button>').join('')+'</div>',
  foot:'体感只用于这次练习，不保存。'})
 $('safety').hidden=true
}
function decide(key){
 const next=suggest(key,issue,round)
 if(next==='observe')drills.observe=course.observed(issue)
 if(round===0)firstFeel=key
 if(drills[next]){drill=next;adjust()}
 else go(next)
}
function go(action){
 switch(action){
 case 'next':return step(stepIndex+1)
 case 'camera':
  current='camera'
  return content({label:'可选 · '+camera.side+'观察',title:'手机放在身体'+camera.side,
   text:camera.setup,
   clip:'bare',buttons:btn('startCamera','开启前置相机')+btn('manual','不用相机，自己练','subtle'),
   foot:'只估计动作轨迹。画面在本机处理，不录制、不上传。',back:()=>step(lastStep)})
 case 'startCamera':return observe()
 case 'manual':return step(lastStep)
 case 'train':
  if(!drill)cameraCount=null
  return repeat()
 case 'report':
  if(goal===4)return go('finished')
  if(drill==='hinge')return go('stability')
  if(drill){round=1;issue=null;cameraCount=null}
  return feel()
 case 'observed':
 case 'feel':return feel()
 case 'stability':
  current='stability'
  return content({label:'先看能不能站稳',title:'小幅俯身能稳住吗？',text:'先站起来休息。刚才只练了俯身，不用急着去拉。',
   mode:'simple',symbol:'unstable',buttons:btn('return','稳得住，没有疼痛')+btn('rest','还是不稳，先休息','secondary')})
 case 'return':
  drill='return';issue=null;cameraCount=null;return adjust()
 case 'ready':
  current='ready'
  return content({label:'巩固练习',title:'记住刚才的感觉',text:weight||course.finish,
   clip:weight?'loaded':'bare',buttons:btn('four',weight?'继续空手做四次':'再跟着做四次')+(weight?btn('weight','换轻哑铃做四次','secondary'):''),
   back:feel})
 case 'four':case 'weight':
  workClip=action==='weight'&&weight?'loaded':'bare';return repeat(true)
 case 'pain':case 'rest':
  current=action
  exit.href='./videos.html'
  return content({label:'结束练习',mode:'simple',stop:true,symbol:action,title:action==='pain'?'先停下，不要忍痛练':'今天就练到这里',
   text:action==='pain'?'如果拿着哑铃，先安全放好。停止这个动作。如果疼痛持续或反复，建议咨询医生或物理治疗师。':'找个舒服的姿势休息。今天不用再试，也不用加重量。',buttons:link('./videos.html','返回动作库','primary')})
 case 'finished':
  current='finished'
  return content({label:name,mode:'simple',stop:true,symbol:'stable',title:'记住刚才的要领',
   text:course.finish,buttons:endLink()+(fromMove?'':link(single,'打开动作单练','subtle')),
   foot:'小课不记入训练次数。需要计数时请进入单练。'})
 }
}
panel.addEventListener('click',e=>{
 const button=e.target.closest('button')
 if(!button||!panel.contains(button))return
 if(button.dataset.feel)return decide(button.dataset.feel)
 if(button.dataset.go)go(button.dataset.go)
})
prev.onclick=()=>backAction?.()
$('pain').onclick=()=>go('pain')
exit.addEventListener('click',()=>{playback?.pause();stopWatch?.()})
function background(){
 playback?.pause()
 if(current==='watch')watchError('已离开取景画面。需要观察时，请主动重新开启。')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)background()})
window.addEventListener('pagehide',background)
step(0)
}
