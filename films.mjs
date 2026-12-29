// The offline course timer and journal never count an on-demand video as a set.
const modes = [['lesson','教学',70], ['practice','跟练',20]]
export function filmLinks(item){
 const links = modes.map(([kind,label,seconds]) =>
  `<a data-kind="${kind}" href="./films/${kind}/${item.id}.mp4" aria-label="播放${item.name}，${label}${seconds}秒">${label}<small>${seconds}秒</small></a>`)
 return `<div class="filmLinks" data-move="${item.id}" data-title="${item.name}">${links.join('')}</div>`
}

export function connectFilms(beforePlay){
 // Real hyperlinks remain usable while JS is loading and on older browsers.
 const supportsDialog=typeof globalThis.HTMLDialogElement?.prototype.showModal==='function'
 let box,video,active,opener,links,warning
 function play(link){
  active=link
  const kind=link.dataset.kind
  for(const button of box.querySelectorAll('[data-kind]')){
   button.setAttribute('aria-pressed',String(button.dataset.kind===kind))
  }
  warning.hidden=true
  box.querySelector('.filmDirect').href=link.href
  video.setAttribute('aria-label',link.getAttribute('aria-label'))
  video.src=link.href
  video.play().catch(()=>{}) // iOS may require another tap on the native play control.
 }
 function mount(){
  box=document.createElement('dialog')
  box.id='filmBox'
  box.setAttribute('aria-labelledby','filmTitle')
  box.innerHTML=`<div class="filmShell">
   <div class="filmTop"><b id="filmTitle"></b><button type="button" autofocus aria-label="关闭视频">✕ 关闭</button></div>
   <video playsinline muted controls preload="none"></video>
   <div class="filmTrouble" hidden role="alert"><b>暂时无法播放</b><p>视频需要联网，连接稳定后再试。</p>
    <button type="button">重试</button><a class="filmDirect">打开原片</a></div>
   <div class="filmLinks" role="group" aria-label="切换视频">${modes.map(([kind,label,seconds])=>
    `<button type="button" data-kind="${kind}">${label}<small>${seconds}秒</small></button>`).join('')}</div>
   </div>`
  document.body.append(box)
  video=box.querySelector('video')
  warning=box.querySelector('.filmTrouble')
  warning.querySelector('button').onclick=()=>play(active)
  box.querySelector('.filmTop button').onclick=()=>box.close()
  box.onclick=e=>{if(e.target===box)box.close()}
  for(const button of box.querySelectorAll('[data-kind]')){
   button.onclick=()=>{
    const link=links.querySelector('a[data-kind="'+button.dataset.kind+'"]')
    if(link!==active||video.error||video.ended)play(link)
   }
  }
  video.onerror=()=>{if(box.open&&video.error)warning.hidden=false}
  box.onclose=()=>{
   if(box.open)return
   video.pause()
   video.removeAttribute('src')
   video.removeAttribute('poster')
   video.load()
   document.documentElement.classList.remove('watchingFilm')
   opener?.focus({preventScroll:true})
  }
  window.addEventListener('pagehide',()=>{if(box.open)box.close()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&box.open)video.pause()})
 }
 document.addEventListener('click',event=>{
  const link=event.target.closest('.filmLinks a[data-kind]')
  if(!link||event.defaultPrevented||event.metaKey||event.altKey||event.ctrlKey||event.shiftKey)return
  if(!supportsDialog){beforePlay?.();return}
  if(!box)mount()
  if(box.open)return
  beforePlay?.()
  opener=link
  links=link.closest('.filmLinks')
  box.querySelector('#filmTitle').textContent=links.dataset.title
  video.poster='./posters/v23/'+links.dataset.move+'.webp'
  box.showModal()
  event.preventDefault()
  document.documentElement.classList.add('watchingFilm')
  play(link)
 })
}
