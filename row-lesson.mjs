import {paint,poster} from './demo3d.mjs'
const id='bent-over-row'

const views = {
  back:['背部发力','俯身划船示意，亮起的是肩胛周围和背阔肌。','俯身稳住，肘往髋拉，感受背两侧收紧。'],
  curl:['只弯小臂','左侧正确，右侧肘没动，只弯小臂。','别光弯小臂，先让肘贴着身侧向后走。'],
  lean:['起身借力','左侧正确，右侧躯干随哑铃抬高。','髋往后坐，保持俯身角度，只拉肘。'],
}
const cues={
  back:['膝微屈，髋往后坐，双臂自然垂在肩下。','肘贴身往髋拉，感受背两侧逐渐收紧。','短暂停住，感受肩胛靠拢，别耸肩。','稳住躯干，慢慢伸直手臂，别让哑铃坠下。'],
  curl:['手腕放直，起点双手垂在肩下。','看左边示范，肘要后移，别只弯小臂。','看两侧肘的位置，左肘已拉到身侧。','缓缓把肘送回肩下，手腕保持平直。'],
  lean:['先稳住俯身角度，记住肩和髋的位置。','保持髋不动，肩别随着哑铃一起抬高。','对比肩膀高度，右侧借了起身的力。','保持俯身，别让上身跟着哑铃晃。'],
}
const phases=['垂臂','后拉','停住','慢放下']
const marks=[0,.24,.45,.74]
export function frame(t) {
  const phase=t<.09?0:t<.39?1:t<.51?2:3
  const f=phase===0?0:phase===1?(t-.09)/.3:phase===2?1:(1-t)/.49
  return { phase, pull:f*f*(3-2*f) }
}
const button=(key,label)=>`<button type="button" data-action="${key}">${label}</button>`
export function mountRowLesson(host,{speak}={}) {
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
  host.innerHTML=`<div class="row-tutor">
    <div class="rt-views" role="group" aria-label="切换 3D 示范">${Object.entries(views).map(([k,[v]])=>button(k,v)).join('')}</div>
    <div class="rt-stage" role="img">
      <div><canvas></canvas><span></span></div>
      <div><canvas></canvas><span></span></div>
    </div>
    <div class="rt-static" hidden><img src="${poster(id)}" alt="划船示范封面">当前仅显示封面，可点按步骤阅读讲解。</div>
    <div class="rt-phases" role="group" aria-label="点按暂停并定位动作阶段">${phases.map((v,i)=>button(i,v)).join('')}</div>
    <div class="rt-tools">${button('toggle','暂停')}${button('slow','半速')}${button('listen','听讲解')}</div>
    <div class="rt-tip"></div>
  </div>`
  const root=host.firstElementChild
  const stage=root.querySelector('.rt-stage')
  const [first,second]=stage.querySelectorAll('canvas')
  const [left,right]=stage.querySelectorAll('span')
  const fallback=root.querySelector('.rt-static')
  const keys=Object.fromEntries([...root.querySelectorAll('button')].map(b=>[b.dataset.action,b]))
  const tip=root.querySelector('.rt-tip')
  let view='back', t=.45, slow=false, speaking=false, playing=false
  let request, previous, lastPhase
  function draw() {
    const {phase,pull}=frame(t)
    const u=phase===3?1-pull/2:pull/2
    if(!stage.hidden&&(!paint(first,id,u,view==='back'?'back':'normal')||
       !paint(second,id,u,view==='back'?'normal':view))){
      stage.hidden=true
      fallback.hidden=false
      keys.toggle.disabled=keys.slow.disabled=true
      setPlaying(false)
    }
    if(lastPhase!==phase) {
      if(lastPhase!=null) keys[lastPhase].removeAttribute('aria-current')
      keys[phase].setAttribute('aria-current','step')
      lastPhase=phase
    }
  }
  function currentCue() {
    return playing?views[view][2]:cues[view][frame(t).phase]
  }
  function show(next) {
    view=next
    for(const key in views) keys[key].setAttribute('aria-pressed',String(view===key))
    stage.setAttribute('aria-label',views[view][1])
    tip.textContent=currentCue()
    left.textContent=view==='back'?'肩胛周围 · 背阔肌':'✓ 肘往后拉'
    right.textContent=view==='back'?'同步侧面':'× '+views[view][0]
    stage.classList.toggle('rt-compare',view!=='back')
    draw()
  }
  function tick(now) {
    if(!host.isConnected) return pause()
    if(previous!=null&&now-previous<32){request=requestAnimationFrame(tick);return}
    if(previous!=null) t=(t+Math.min(100,now-previous)/(slow?10000:5000))%1
    previous=now
    draw()
    if(playing)request=requestAnimationFrame(tick)
  }
  function setPlaying(active) {
    playing=active&&!stage.hidden
    tip.textContent=currentCue()
    previous=null
    keys.toggle.textContent=playing?'Ⅱ 暂停':'▶ 播放'
    cancelAnimationFrame(request)
    if(playing) request=requestAnimationFrame(tick)
  }
  function stopVoice() {
    if(speaking) speak('')
    speaking=false
  }
  function pause() {
    setPlaying(false)
    stopVoice()
  }
  function click(event) {
    const key=event.target.closest('button')?.dataset.action
    if(!key) return
    if(key in views) {
      stopVoice()
      show(key)
    } else if(key==='toggle') setPlaying(!playing)
    else if(key==='slow') {
      slow=!slow
      keys.slow.setAttribute('aria-pressed',String(slow))
    } else if(key==='listen') {
      stopVoice()
      const description=stage.hidden?views[view][0]+'。':views[view][1]
      const cue=currentCue()
      speaking=!!speak?.(description+cue)
      tip.textContent=description+cue
    } else {
      t=marks[key]
      pause()
      draw()
    }
  }
  function onMotion() { if(motion.matches) pause() }
  keys.slow.setAttribute('aria-pressed','false')
  show(view)
  setPlaying(!motion.matches)
  root.addEventListener('click',click)
  window.addEventListener('resize',draw)
  motion.addEventListener('change',onMotion)
  function cleanup() {
    pause()
    root.removeEventListener('click',click)
    window.removeEventListener('resize',draw)
    motion.removeEventListener('change',onMotion)
    root.remove()
  }
  cleanup.pause=pause
  return cleanup
}
