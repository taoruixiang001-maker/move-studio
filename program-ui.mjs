import {program,readProgram,completeLesson} from './core/program.mjs'
import {routines} from './core/routine.mjs'

const $=id=>document.getElementById(id)
const key='move-program-v1:'+new URL('./',import.meta.url).pathname+':'+program.id
const {lessons}=program
const plans=lessons.map(({id})=>routines.find(plan=>plan.id===id))
export const standalone=routines.filter(plan=>!plans.includes(plan))

function warning(message){
 $('pathWarning').hidden=false
 $('pathWarning').textContent=message
}
function load(){
 let raw
 try{
  raw=localStorage.getItem(key)
  const data=raw===null?null:JSON.parse(raw)
  const progress=readProgram(data)
  if(progress&&(raw===null||data!==null))return {raw,progress}
 }catch{}
 warning(raw===undefined?'无法读取本机学习进度。请检查浏览器设置，可先单练。':'学习进度损坏或版本不兼容。原数据已保留，可在全部课程中重置。')
 return {raw}
}

export function programUI({page,details,saved}){
 let state
 function render(){
  $('pathWarning').hidden=true
  state=load()
  const n=state.progress?.completed.length
  $('pathProgress').textContent=(n??'—')+' / '+lessons.length+' 课'
  $('pathName').textContent=$('pathTitle').textContent=program.name
  $('pathBrief').textContent=program.brief
  $('pathMeter').replaceChildren()
  $('units').replaceChildren()
  $('resetPath').hidden=!!state.progress||state.raw===undefined
  $('openLesson').hidden=!plans[n]
  $('pathCurrent').textContent=n===undefined?'暂时无法读取学习进度':plans[n]?'第 '+(n+1)+' 课 · '+plans[n].name:'全程已完成，可选课复练'
  for(const [index,unit] of program.units.entries()){
   const heading=document.createElement('h2')
   heading.textContent='0'+(index+1)+'　'+unit.name
   $('units').append(heading)
   for(const lesson of unit.lessons){
    const i=lessons.indexOf(lesson)
    const mark=document.createElement('span')
    if(i<n)mark.className='done'
    $('pathMeter').append(mark)
    const button=document.createElement('button')
    button.disabled=n===undefined||i>n
    const position=i===n&&saved(lesson.id).routine.index
    const status=button.disabled?'未解锁':position?'续练 '+position+'/'+plans[i].steps.length:i<n?'已完成 · 复练':'当前课'
    button.innerHTML='<span>'+status+'</span>第 '+(i+1)+' 课 · '+plans[i].name+'<small>'+lesson.goal+'</small>'
    if(i===n){
     button.setAttribute('aria-current','step')
     $('openLesson').textContent=position?'继续练习 · '+position+'/'+plans[i].steps.length:'进入第 '+(i+1)+' 课'
     $('openLesson').onclick=()=>details(lesson.id)
    }
    button.onclick=()=>{if(!button.disabled)details(lesson.id,i<n)}
    $('units').append(button)
   }
  }
 }
 $('openPath').onclick=()=>{render();page('path')}
 $('resetPath').onclick=()=>{
  if(state.progress||state.raw===undefined||!confirm('清除损坏的学习进度？各课续练位置和动作记录会保留。'))return
  try{
   if(localStorage.getItem(key)!==state.raw)return warning('另一页面已更改学习进度，请重新加载。')
   localStorage.removeItem(key)
  }catch{return warning('重置失败，未清除学习进度。')}
  render()
 }
 function finish(routine){
  const next=completeLesson(state.progress,routine)
  if(!next)return '本次复练完成，学习进度不变。'
  try{
   if(localStorage.getItem(key)!==state.raw){
    warning('另一页面已更改学习进度，已保留该进度。请重新加载。')
    return null
   }
   const raw=JSON.stringify(next)
   localStorage.setItem(key,raw)
   state={raw,progress:next}
   return '本课已完成 · '+next.completed.length+' / '+lessons.length+' 课'
  }catch{
   warning('学习进度未保存，请检查本机空间和浏览器设置。')
   return null
  }
 }
 return {render,finish}
}
