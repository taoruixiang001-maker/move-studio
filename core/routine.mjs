import {catalog} from './catalog.mjs'

function step(id,workGoal,restSec,focus,bodyweightOnly=false){
 return {id,trialGoal:2,workGoal,restSec,focus,bodyweightOnly}
}

// Changing order, targets, equipment or rest requires a new plan version.
// A step owns its goals independently of the single-action defaults.
export function defineRoutine({id,version,name,group,brief,intro,steps}){
 const text=s=>typeof s==='string'&&s.trim().length>0
 if(![id,name,brief,intro].every(text)||!Number.isSafeInteger(version)||version<1||
    !['肩背','全身','臀腿','手臂'].includes(group)||!Array.isArray(steps)||steps.length<2)
  throw new RangeError('组合课信息不完整')
 const checked=Array.from(steps,(s,i)=>{
  const action=catalog.find(a=>a.id===s?.id)
  if(!action||s.trialGoal!==2||![4,6].includes(s.workGoal)||!text(s.focus)||
     !(i===steps.length-1?s.restSec===0:[30,45,60].includes(s.restSec))||
     typeof s.bodyweightOnly!=='boolean'||(action.bodyweightOnly&&!s.bodyweightOnly))
   throw new RangeError(id+' 第 '+(i+1)+' 步配置错误')
  const {id:actionId,trialGoal,workGoal,restSec,focus,bodyweightOnly}=s
  return Object.freeze({id:actionId,trialGoal,workGoal,restSec,focus,bodyweightOnly})
 })
 return Object.freeze({id,version,name,group,brief,intro,steps:Object.freeze(checked),
  actions:Object.freeze(checked.map(s=>s.id))})
}

export const routines=Object.freeze([
 {
  id:'shoulders',version:1,name:'肩背入门',group:'肩背',brief:'从俯身拉到站姿侧举',
  intro:'先练俯身时稳住上身，再站直做侧平举。每次换动作，先空手找准手肘的方向。',
  steps:[
   step('bent-over-row',6,30,'臀部向后送，手肘贴近身体往后拉，别借起身的力。'),
   step('reverse-fly',6,30,'保持俯身，肘微弯，双臂向两侧展开再慢慢合拢。'),
   step('lateral-raise',6,0,'站稳再向两侧抬肘，最多到肩高附近，慢慢放下。')
  ]
 },
 {
  id:'standing',version:1,name:'站姿轻练',group:'手臂',brief:'分清弯肘和向前抬臂',
  intro:'全程站着练。先把手肘留在腰侧，只动小臂。再换成整条手臂一起向前抬。',
  steps:[
   step('hammer-curl',6,30,'掌心相对，肘留在身侧，慢慢把手弯向肩膀。'),
   step('front-raise',6,0,'肘保持微弯，双臂向前抬到舒服的高度，身体别后仰。')
  ]
 },
 {
  id:'back-focus',version:1,name:'背部发力',group:'肩背',brief:'分清向后拉和向外展开',
  intro:'今天只比较两条路线。划船时肘往后走，飞鸟时肘向两侧打开。空手或用轻哑铃，换动作时先站直休息。',
  steps:[
   step('bent-over-row',4,60,'双手从肩下出发，弯肘拉向下肋，停稳再慢慢伸开。'),
   step('reverse-fly',4,0,'重新俯身，肘保持微弯，向外展开。别再把手拉向肋骨。')
  ]
 },
 {
  id:'shoulder-control',version:1,name:'肩部控制',group:'肩背',brief:'抬得稳，放下也要慢',
  intro:'向侧、向前各跟练四次。每次放下都慢数两拍，下一次从静止开始。如果身体跟着摆，就减小幅度。',
  steps:[
   step('lateral-raise',4,45,'双肘向外抬，肩膀放松。数一、二，双手回到大腿两侧。'),
   step('front-raise',4,0,'换成向前抬，最多到肩高附近。慢慢回到大腿前，停稳再抬。')
  ]
 },
 {
  id:'upper-back',version:1,name:'上背与肩颈',group:'肩背',brief:'耸肩向上提，划船向后拉',
  intro:'耸肩时主动提起双肩。换到俯身划船，就让肩膀自然放松，改用手肘向后带动。',
  steps:[
   step('dumbbell-shrug',6,45,'头保持不动，手臂自然下垂，双肩向上提再缓缓落下。'),
   step('bent-over-row',4,0,'屈髋站稳，双肘沿身侧后拉。这次别把肩膀提向耳朵。')
  ]
 },
 {
  id:'lower-body',version:1,name:'臀腿基础',group:'臀腿',brief:'蹲起、提踵，再躺下抬髋',
  intro:'先体会蹲起时脚跟踩稳，再专门练抬脚跟。只有深蹲可选轻哑铃，提前留出一块防滑的平地，能躺下就好。',
  steps:[
   step('goblet-squat',6,45,'双手靠近胸前，脚跟踩稳，膝盖朝脚尖方向，蹲到舒服的位置再站起。'),
   step('calf-raise',6,60,'先放好哑铃，站在平地上扶墙，双脚跟一起抬起，再慢慢落地。',true),
   step('glute-bridge',6,0,'仰卧屈膝，脚掌踩实，收紧臀部抬髋。肩、髋、膝接近一线就慢慢落下。',true)
  ]
 },
 {
  id:'standing-mix',version:1,name:'站姿全身',group:'全身',brief:'四个站姿动作，练习换姿势',
  intro:'全程站立。蹲起后先站稳，再练手臂和肩。换动作时放好哑铃，重新选重量，最后空手提踵。',
  steps:[
   step('goblet-squat',4,60,'双手收在胸前，双脚踩实，慢慢蹲下再站稳。'),
   step('hammer-curl',6,30,'站稳后双肘留在身侧，只弯小臂，别借蹬腿的力。'),
   step('lateral-raise',4,45,'可以换更轻的哑铃或空手。双臂向两侧抬，身体别左右晃。'),
   step('calf-raise',6,0,'放好哑铃，站在平地上扶墙，脚跟缓缓抬起再落下，别上下弹。',true)
  ]
 },
 {
  id:'no-gear',version:1,name:'徒手入门',group:'臀腿',brief:'空手感受双脚怎样用力',
  intro:'不用哑铃。先站在平地上扶墙练提踵，再躺在防滑的地面上练臀桥，可以铺垫子。换到地面时不用赶时间。',
  steps:[
   step('calf-raise',4,60,'站在平地上，双手扶墙，前脚掌贴地，脚跟只抬到能站稳的高度。',true),
   step('glute-bridge',4,0,'仰卧屈膝，双脚踩实，轻轻抬起臀部再放下，别靠拱腰抬高。',true)
  ]
 },
 {
  id:'shoulder-1',version:1,name:'收肩胛，再滑墙',group:'肩背',brief:'站姿轻收，再靠墙抬臂',
  intro:'肩胛骨是上背两侧的两块扁骨。先试着让它们轻轻靠近，再松开。滑臂时让它们跟着手臂自然移动。',
  steps:[
   step('shoulder-blade-squeezes',4,45,'双手放松，肩胛骨轻轻靠拢，再松回原位。别把肩膀提到耳边。',true),
   step('wall-slides',4,0,'背靠墙，屈肘慢慢向上滑，再原路滑下。腰要拱起时就降低高度。',true)
  ]
 },
 {
  id:'shoulder-2',version:1,name:'学会俯身和推墙',group:'肩背',brief:'先让髋动，再让身体保持一条线',
  intro:'先把大腿根当作折叠处，练习俯身。再面向墙站好，推墙时让身体像一块平板一起移动。',
  steps:[
   step('bodyweight-good-mornings',4,45,'膝微弯，臀部向后送，上身跟着前倾。脚掌踩稳，髋回到脚上方。',true),
   step('wall-push-up',4,0,'面对墙，双手撑稳。弯肘让胸口靠近墙，再推开，别只把头往前伸。',true)
  ]
 },
 {
  id:'shoulder-3',version:1,name:'稳住上身再划船',group:'肩背',brief:'空手练习，只有肘向后走',
  intro:'屈髋时记住能站稳的位置。换到划船时回到这个位置，先让手臂垂下，再慢慢拉肘。',
  steps:[
   step('bodyweight-good-mornings',4,45,'每次俯身时停一拍，感觉双脚都踩得实，再站起来。',true),
   step('bent-over-row',4,0,'从肩膀下方开始，弯肘沿身侧拉到下肋旁。手落回肩下，上身角度不变。',true)
  ]
 },
 {
  id:'shoulder-4',version:1,name:'俯身向两侧打开',group:'肩背',brief:'反向飞鸟，保持肘的弯度',
  intro:'先回想肩胛骨靠近又松开的感觉。练飞鸟时，想象两臂围着一个大球，慢慢张开，再沿原路合拢。',
  steps:[
   step('shoulder-blade-squeezes',4,45,'肩胛骨轻轻靠近，停一拍就松开。不要把胸口往前顶。',true),
   step('reverse-fly',4,0,'屈髋站稳，肘微弯，双手向两侧分开，肘最多到肩高。慢慢回到肩下。')
  ]
 },
 {
  id:'shoulder-5',version:1,name:'站直，慢放侧平举',group:'肩背',brief:'离墙后也能控制放下的速度',
  intro:'先借墙面感受身体直立。再离开墙站稳，这次手臂从身体两侧出发，放下时给自己留两拍。',
  steps:[
   step('wall-slides',4,45,'背靠墙，向上滑到舒服的高度。数一、二，慢慢滑回起点。',true),
   step('lateral-raise',4,0,'离墙站直，肘微弯，双臂向两侧抬，最多到肩高。用两拍回到大腿旁。')
  ]
 },
 {
  id:'shoulder-6',version:1,name:'分清拉、展、举',group:'肩背',brief:'每次换动作前，先说出手肘的路线',
  intro:'每步结束都站直休息。下一步开始前先问自己，身体要俯下去吗？手肘要弯起来吗？再看示范核对。',
  steps:[
   step('bodyweight-good-mornings',4,45,'找到能稳住的俯身角度，停一拍，再把髋送回双脚上方。',true),
   step('bent-over-row',4,60,'俯身后弯肘向后拉，手靠近下肋，再伸回肩下。结束后站直休息。'),
   step('reverse-fly',4,60,'重新屈髋。这次肘保持微弯，两手向外分开，再慢慢合拢。'),
   step('lateral-raise',4,0,'站直再向两侧抬臂，最多到肩高，慢数两拍放下，身体保持不动。')
  ]
 }
].map(defineRoutine))
if(new Set(routines.map(p=>p.id)).size!==routines.length)throw new RangeError('组合课编号重复')

function confirmed(step,count){
 if(count!==step.trialGoal+step.workGoal)return null
 return {id:step.id,trial:step.trialGoal,count}
}
const validTime=t=>Number.isFinite(t)&&t>=0&&t<=Number.MAX_SAFE_INTEGER

export class Routine {
 #status='ready'
 #completed=[]
 #until=0
 #plan
 constructor(id){
  this.#plan=routines.find(p=>p.id===id)
  if(!this.#plan)throw new RangeError('未知组合课')
 }
 get plan(){return this.#plan}
 get status(){return this.#status}
 get index(){return this.#completed.length}
 get step(){return this.plan.steps[this.index]??null}
 get current(){return this.step?.id??null}
 get total(){return this.#completed.reduce((n,item)=>n+item.count,0)}

 begin(){
  if(this.status!=='ready')return false
  this.#status='active'
  return true
 }
 finish(id,count,now){
  if(this.status!=='active'||this.current!==id||!validTime(now))return false
  const {restSec}=this.step
  const item=confirmed(this.step,count)
  if(!item)return false
  this.#completed.push(item)
  this.#status=this.current?'rest':'done'
  this.#until=now+restSec*1000
  return true
 }
 remaining(now){
  if(this.status!=='rest'||!validTime(now))return 0
  return Math.max(0,Math.ceil((this.#until-now)/1000))
 }
 extend(now){
  if(this.status!=='rest'||!validTime(now))return false
  this.#until=Math.max(this.#until,now)+15000
  return true
 }
 skip(){
  if(this.status!=='rest')return false
  this.#status='ready'
  return true
 }
 end(){
  if(this.status==='ended'||this.status==='done')return false
  this.#status='ended'
  return true
 }

 snapshot(){
  if(!this.index||!this.current)return null
  return {version:2,id:this.plan.id,planVersion:this.plan.version,completed:this.#completed.map(item=>({...item}))}
 }
 static completedPlan(routine){
  return routine instanceof Routine&&#status in routine&&routine.#status==='done' ? routine.#plan : null
 }
 static restore(data){
  if(!Array.isArray(data?.completed))return null
  const plan=routines.find(p=>p.id===data.id)
  const {completed}=data
  if(!plan||!completed.length||completed.length>=plan.actions.length)return null
  // Only these two original courses ever wrote unversioned plan checkpoints.
  if(data.version===1){
   if(data.planVersion!==undefined||plan.version!==1||!['shoulders','standing'].includes(plan.id))return null
  }else if(data.version!==2||data.planVersion!==plan.version)return null
  const routine=new Routine(plan.id)
  for(const item of completed){
   if(item?.id!==routine.current)return null
   const checked=confirmed(routine.step,item.count)
   if(!checked||item.trial!==checked.trial)return null
   routine.#completed.push(checked)
  }
  return routine
 }
}
