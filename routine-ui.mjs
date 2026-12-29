import {filmLinks} from './films.mjs'
import {poster} from './demo3d.mjs'
import {Routine} from './core/routine.mjs'
import {program} from './core/program.mjs'
import {programUI,standalone} from './program-ui.mjs'
import {catalog} from './core/catalog.mjs'

const item=id=>catalog.find(action=>action.id===id)
const equipment=step=>step.bodyweightOnly||item(step.id).bodyweightOnly?0:item(step.id).dumbbells
const goals=step=>'试做 '+step.trialGoal+' 次，跟练 '+step.workGoal+' 次'
function position(plan,i){
 const current=item(plan.steps[i].id)
 if(!current.view)return '节奏跟练 · 手动确认'
 const last=item(plan.steps[i-1]?.id)?.view
 const view=current.view==='front'?'正面':'侧面'
 return (last&&last!==current.view?'换到':'可选')+view+'机位'
}
const key=id=>'move-routine-v1:'+new URL('./',import.meta.url).pathname+':'+id
const $=id=>document.getElementById(id)

function warn(message){
 $('planWarning').textContent=message
 $('planWarning').hidden=false
}
function saved(id){
 let raw
 try{
  raw=localStorage.getItem(key(id))
  const restored=Routine.restore(JSON.parse(raw))
  if(raw===null||restored?.plan.id===id)return {routine:restored??new Routine(id),raw}
 }catch{}
 const routine=new Routine(id)
 const invalid=raw!==undefined
 warn(routine.plan.name+(invalid?'的续练进度已损坏或版本不兼容。请在课程页重置进度，或本次不保存续练位置。':'无法读取本机进度，本次练习无法保存续练位置。'))
 return {routine,raw,invalid}
}

export function routineUI({page,choose,home,speak}){
 let r,timer,expected,invalid,lesson,status
 const coursePath=programUI({page,details,saved})
 const info=$('checkpointInfo').textContent
 function save(data,reset=false){
  if(expected===undefined||(invalid&&!reset))return false
  const id=key(r.plan.id)
  try{
   if(localStorage.getItem(id)!==expected){
    expected=undefined
    warn('另一页面已更改这节课的进度。已保留该进度，请重新加载页面。')
   }else{
    const next=data?JSON.stringify(data):null
    if(next===null)localStorage.removeItem(id)
    else localStorage.setItem(id,next)
    expected=next
    invalid=false
    $('planWarning').hidden=true
    return true
   }
  }catch{
   warn(data?'本次续练进度未保存，请检查本机空间。':'未能清除续练进度，请重新加载页面后检查。')
  }
  return false
 }
 let group='全部',expanded=false,progress=[]
 const groups=['全部','肩背','全身','臀腿','手臂'].filter(name=>name==='全部'||standalone.some(plan=>plan.group===name))
 for(const name of groups){
  const button=document.createElement('button')
  button.textContent=name
  button.onclick=()=>{group=name;expanded=false;list()}
  $('groups').append(button)
 }
 $('morePlans').onclick=()=>{expanded=!expanded;list()}
 function list(){
  for(const button of $('groups').children)button.setAttribute('aria-pressed',button.textContent===group)
  const visible=progress.filter(({plan})=>group==='全部'||plan.group===group)
  const limit=group==='全部'?Math.max(3,visible.filter(routine=>routine.index).length):visible.length
  $('planCount').textContent=visible.length+' 节'
  $('morePlans').hidden=visible.length<=limit
  $('morePlans').setAttribute('aria-expanded',expanded)
  $('morePlans').textContent=expanded?'收起课程':'查看全部 '+visible.length+' 节课'
  $('plans').replaceChildren()
  for(const {index,plan} of expanded?visible:visible.slice(0,limit)){
   const card=document.createElement('button')
   card.className='plan'
   const label=index?'继续练习 · '+index+'/'+plan.actions.length:plan.actions.length+' 个动作 ›'
   card.innerHTML='<img alt="" src="'+poster(plan.actions[0])+'"><span><em>'+label+'</em><b>'+plan.name+'</b><small>'+plan.brief+'</small></span>'
   card.onclick=()=>details(plan.id)
   $('plans').append(card)
  }
 }
 function renderHome(){
  clearInterval(timer)
  lesson=r=null
  $('planWarning').hidden=true
  coursePath.render()
  progress=standalone.map(plan=>saved(plan.id).routine).sort((a,b)=>Number(!!b.index)-Number(!!a.index))
  list()
 }
 function details(id,replay=false){
  $('planWarning').hidden=true
  lesson=program.lessons.find(l=>l.id===id)
  status=null
  $('lessonPrep').hidden=!lesson
  $('checkpointInfo').textContent=lesson?'相机自动计数或手动确认，每个动作完成后选择无痛感受才保存进度。未完成的动作下次从试做开始。有痛感立即停止。':info
  if(lesson)$('lessonPrep').innerHTML='<p><b>目标</b>'+lesson.goal+'</p><p><b>准备</b>'+lesson.warmup+'</p><p><b>降低难度</b>'+lesson.easier+'</p>'
  else $('pathWarning').hidden=true
  const checkpoint=saved(id)
  // A completed lesson may still hold its first checkpoint if deletion failed.
  // Offer that position explicitly so an interrupted replay can still resume.
  const previous=replay&&checkpoint.routine.index?checkpoint.routine:null
  r=previous?new Routine(id):checkpoint.routine
  $('resumeReplay').hidden=!previous
  $('resumeReplay').onclick=null
  if(previous){
   $('resumeReplay').textContent='从上次位置继续 · '+item(previous.current).name
   $('resumeReplay').onclick=()=>{r=previous;begin()}
  }
  expected=checkpoint.raw
  invalid=checkpoint.invalid
  $('planName').textContent=r.plan.name
  $('planIntro').textContent=r.plan.intro
  const count=Math.max(...r.plan.steps.map(equipment))
  const space=r.plan.steps.some(step=>item(step.id).floor)?'需留出平躺空间':'全程站立'
  const wall=r.plan.steps.some(s=>item(s.id).wall||s.id==='calf-raise')?' · 需稳固墙面':''
  $('planGear').textContent=space+wall+' · '+(count?'可全程空手，或备 '+count+' 只轻哑铃':'全程空手')
  $('order').replaceChildren()
  r.plan.steps.forEach((step,i)=>{
   const row=document.createElement('li')
   const state=i<r.index?'已完成':i===r.index?'从这里开始':''
   const a=item(step.id)
   const gear=equipment(step)?equipment(step)+' 只哑铃或空手':'仅空手'
   const rest=step.restSec?' · 休息 '+step.restSec+' 秒':''
   row.innerHTML='<img alt="" src="'+poster(a.id)+'"><div><small>0'+(i+1)+'　'+state+'</small><b>'+a.name+'</b><span class="muted">'+goals(step)+'</span><span class="muted">'+gear+rest+'</span><span class="muted">'+position(r.plan,i)+'</span>'+filmLinks(a)+'</div>'
   $('order').append(row)
  })
  $('startPlan').textContent=(replay?'从头复练':r.index?'继续练习':'开始练习')+' · '+item(r.current).name
  $('resetPlan').hidden=!r.index&&!invalid
  $('resetPlan').textContent=invalid?'重置进度并开始':'从头开始'
  page('planDetails')
 }
 function begin(){
  if(!r.begin())return
  $('planProgress').textContent=r.plan.name+'　'+(r.index+1)+' / '+r.plan.actions.length
  const action=item(r.current)
  choose({...action,...r.step,bodyweightOnly:!!action.bodyweightOnly||r.step.bodyweightOnly})
 }
 $('startPlan').onclick=begin
 $('resetPlan').onclick=()=>{
  if(!confirm('清除这节课的续练进度？已保存的动作记录会保留。'))return
  if(!save(null,true))return
  r=new Routine(r.plan.id)
  begin()
 }
 function tick(){
  const n=r.remaining(performance.now())
  $('restClock').textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
  $('nextAction').textContent=n?'跳过休息，看示范':'看下一个动作示范'
  if(!n)clearInterval(timer)
 }
 function countdown(){
  clearInterval(timer)
  timer=setInterval(tick,500)
  tick()
 }
 function showOverview(name){
  $('records').hidden=true
  if($('saveNote').textContent?.startsWith('已保存到本机'))$('saveNote').hidden=true
  page(name)
 }
 function advance(){
  if(r.status!=='rest')return recap()
  window.speechSynthesis?.cancel()
  $('upNext').textContent=item(r.current).name
  $('nextFocus').textContent=r.step.focus
  const next=item(r.current)
  const setup=position(r.plan,r.index)+(next.view?'。'+next.setup:'')
  $('nextView').textContent=setup
  if(next.view)speak('先休息。下一步，'+next.name+'。'+setup)
  $('planProgress').textContent=r.plan.name+'　已完成 '+r.index+' / '+r.plan.actions.length
  showOverview('interval')
  countdown()
 }
 $('extendRest').onclick=()=>{if(r.extend(performance.now()))countdown()}
 $('nextAction').onclick=()=>{
  clearInterval(timer)
  if(r.skip())begin()
 }
 function recap(pain=false,partial=0){
  clearInterval(timer)
  window.speechSynthesis?.cancel()
  r.end()
  const done=r.status==='done'
  if(pain)save(null)
  $('recapTitle').textContent=pain?'今天先停下':!done?'练习已结束':!lesson?'组合课完成':status||'动作已做完，学习进度未保存'
  $('lessonRecap').hidden=!lesson||!done||pain
  if(!$('lessonRecap').hidden)$('lessonRecap').innerHTML='<p><b>放松</b>'+lesson.cooldown+'</p><p><b>自查</b>'+lesson.check+'</p><p><b>下次练习</b>'+lesson.next+'</p>'
  $('stopAdvice').hidden=!pain
  if(pain){
   const advice='今天先停下。不要带痛继续。如果疼痛持续或反复出现，请咨询专业医护人员。'
   $('stopAdvice').textContent=advice
   speak(advice)
  }
  $('planResult').textContent=r.plan.name+' · 完成 '+r.index+' / '+r.plan.actions.length+' 个动作'
  $('planLog').replaceChildren()
  r.plan.steps.forEach((step,i)=>{
   const row=document.createElement('p')
   row.textContent=item(step.id).name+' · '+(i<r.index?goals(step):i===r.index&&partial?'完成 '+partial+' 次，已提前结束':'未完成')
   $('planLog').append(row)
  })
  $('recapNote').textContent='本课共 '+(r.total+partial)+' 次，含空手试做和之前完成的动作。'+(!done&&!pain&&r.index?'续练位置请以首页显示为准。':'')
  showOverview('recap')
 }
 $('endPlan').onclick=()=>recap()
 $('restPain').onclick=()=>recap(true)
 $('toHome').onclick=home
 return {
  renderHome,advance,recap,
  get active(){return !!r},
  get inPath(){return !!lesson},
  finish(action,count){
   if(!r.finish(action,count,performance.now()))return
   if(lesson&&r.status==='done'){
    // Keep the last checkpoint until the complete lesson is safely recorded.
    try{
     if(invalid||expected===undefined||localStorage.getItem(key(r.plan.id))!==expected){
      warn('本课续练位置已变化或不可用，学习进度未保存。请重新加载页面。')
     }else{
      status=coursePath.finish(r)
      if(status)save(null)
     }
    }catch{warn('无法读取续练位置，学习进度未保存。')}
   }else save(r.snapshot())
   $('again').textContent=r.status==='rest'?'进入休息':'查看本课总结'
  }
 }
}
