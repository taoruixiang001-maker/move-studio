import {Routine,routines} from './core/routine.mjs'
import {catalog} from './core/catalog.mjs'

const item=id=>catalog.find(action=>action.id===id)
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
 let r,timer,expected,invalid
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
 function renderHome(){
  clearInterval(timer)
  r=null
  $('planWarning').hidden=true
  $('plans').replaceChildren()
  for(const plan of routines){
   const progress=saved(plan.id).routine
   const card=document.createElement('button')
   card.className='plan'
   const label=progress.index?'继续练习 · '+progress.index+'/'+plan.actions.length:'查看课程'
   const brief=plan.id==='shoulders'?'划船 · 飞鸟 · 侧平举':'锤式弯举 · 前平举'
   card.innerHTML='<img alt="" src="'+item(plan.actions[0]).poster+'"><b>'+plan.name+'</b><small>'+brief+'</small><span>'+label+'　›</span>'
   card.onclick=()=>details(plan.id)
   $('plans').append(card)
  }
 }
 function details(id){
  $('planWarning').hidden=true
  const checkpoint=saved(id)
  r=checkpoint.routine
  expected=checkpoint.raw
  invalid=checkpoint.invalid
  $('planName').textContent=r.plan.name
  $('order').replaceChildren()
  r.plan.actions.forEach((action,i)=>{
   const row=document.createElement('li')
   const state=i<r.index?'已完成':i===r.index?'从这里开始':''
   const a=item(action)
   row.innerHTML='<img alt="" src="'+a.poster+'"><div><small>0'+(i+1)+'　'+state+'</small><b>'+a.name+'</b></div>'
   $('order').append(row)
  })
  $('startPlan').textContent=(r.index?'继续练习':'开始练习')+' · '+item(r.current).name
  $('resetPlan').hidden=!r.index&&!invalid
  $('resetPlan').textContent=invalid?'重置进度并开始':'从头开始'
  page('planDetails')
 }
 function begin(){
  if(!r.begin())return
  $('planProgress').textContent=r.plan.name+'　'+(r.index+1)+' / '+r.plan.actions.length
  choose(item(r.current))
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
  $('recapTitle').textContent=pain?'今天先停下':done?'组合课完成':'练习已结束'
  $('stopAdvice').hidden=!pain
  if(pain){
   const advice=item(r.plan.actions[0]).responses[3].join('。')
   $('stopAdvice').textContent=advice
   speak(advice)
  }
  $('planResult').textContent=r.plan.name+' · 完成 '+r.index+' / '+r.plan.actions.length+' 个动作'
  $('planLog').replaceChildren()
  r.plan.actions.forEach((id,i)=>{
   const row=document.createElement('p')
   row.textContent=item(id).name+' · '+(i<r.index?'试做 '+item(id).trialGoal+' 次，跟练 '+item(id).workGoal+' 次':i===r.index&&partial?'完成 '+partial+' 次，已提前结束':'未完成')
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
  finish(action,count){
   if(r.finish(action,count,performance.now()))save(r.snapshot())
   $('again').textContent=r.status==='rest'?'进入休息':'查看本课总结'
  }
 }
}
