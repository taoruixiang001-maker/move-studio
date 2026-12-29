// Near elbow projected by the bare.mp4 camera, every third frame up.
// The second half of the four-second cycle follows the same path in reverse.
const elbow = [
 [392.4,478.6],[394.8,478.3],[401.7,477.2],[412.9,474.9],[427.7,470.5],
 [445.3,463.4],[464.6,453.1],[484.1,439.3],[502.4,422.3],[518.6,403.1],
 [531.7,382.7],[541.5,362.7],[548.2,344.4],[552.3,329.1],[554.6,317.5],
 [555.6,310.3],[555.9,307.9]
]
const path = 'M'+elbow.slice(0,13).join(' L')
function ease(a,b,value) {
 const t=Math.max(0,Math.min(1,(value-a)/(b-a)))
 return t*t*(3-2*t)
}

let instance=0
export function createDrawer(svg) {
 const id='moveDrawer'+(++instance)+'-'
 const fill=key=>'url(#'+id+key+')'
 const handle='<path d="M32 34v8h48v-8" stroke="#5f4936" stroke-width="8" stroke-linejoin="round" fill="none"/><path d="M32 39h48" stroke="#eed3a5" stroke-width="4" stroke-linecap="round"/>'
 svg.setAttribute('aria-hidden','true')
 svg.innerHTML='<defs>'+
  [['oak','#ffe1b2','#c9905c'],['shade','#9a7150','#6e5541'],
   ['side','#7c998f','#56766f'],['sage','#d5e3d8','#a7bfb3'],
   ['pot','#fff9ec','#d4bb9e']].map(([key,start,end])=>
   '<linearGradient id="'+id+key+'" x2="88%" y2="65%"><stop stop-color="'+start+'"/><stop offset="1" stop-color="'+end+'"/></linearGradient>').join('')+
  '<radialGradient id="'+id+'shadow"><stop stop-color="#223d36" stop-opacity=".23"/><stop offset="1" stop-color="#223d36" stop-opacity="0"/></radialGradient>'+
  '<clipPath id="'+id+'slot"><rect x="550" y="230" width="258" height="152"/></clipPath></defs>'+
  '<ellipse cx="805" cy="880" rx="185" ry="42" fill="'+fill('shadow')+'"/>'+
  '<g fill="'+fill('shade')+'"><path d="M696 802h30l-10 79h-15z M772 815h31l-3 80h-15z M897 799h27l-2 75h-14z"/></g>'+
  '<path d="M810 248l126-22v579l-126 22z" fill="'+fill('side')+'"/>'+
  '<path d="M686 231l124 17v579l-124-17z" fill="#59716a"/>'+
  '<path d="M686 794l124 17v16l-124-17z" fill="'+fill('oak')+'"/>'+
  '<path d="M810 811l126-22v16l-126 22z" fill="'+fill('shade')+'"/>'+
  [339,455,571,687].map(y=>'<g transform="translate(692 '+y+') skewY(8)">'+
   '<rect width="112" height="108" rx="4" fill="'+fill('sage')+'"/>'+
   '<path d="M4 2h103" stroke="#f6f6e7" stroke-opacity=".6" stroke-width="3"/>'+handle+'</g>').join('')+
  '<path d="M690 236l118 16v102l-118-17z" fill="#334b44"/>'+
  '<path data-shadow="" d="M690 337l118 17v61l-118-23z" fill="#294039"/>'+
  '<g clip-path="'+fill('slot')+'"><g data-slide="">'+
   '<path d="M692 240l124-22 112 16-124 22z" fill="#75553c"/>'+
   '<path d="M692 240l124-22v12l-124 22z" fill="#edc291"/>'+
   '<path d="M804 256l124-22v91l-124 22z" fill="'+fill('shade')+'"/>'+
   '<path d="M804 256l124-22" stroke-width="7" stroke="#d7ad79"/>'+
   '<g transform="translate(692 240) skewY(8)">'+
    '<rect width="112" height="92" rx="5" fill="'+fill('oak')+'"/>'+
    '<path d="M5 3h102" stroke-width="4" stroke="#ffe4bb"/>'+
    '<path d="M4 67q21-5 42-2t61-4M24 75q43-2 60-6" fill="none" stroke="#ab754e" stroke-opacity=".3" stroke-width="2"/>'+handle+
   '</g></g></g>'+
  '<path d="M678 211l134 19 131-23-135-19z" fill="#f8d7ad"/>'+
  '<path d="M678 211l134 19v19l-134-19z" fill="'+fill('oak')+'"/>'+
  '<path d="M812 230l131-23v19l-131 23z" fill="'+fill('shade')+'"/>'+
  '<g transform="translate(815 207)">'+
   '<ellipse rx="64" ry="10" fill="'+fill('shadow')+'"/>'+
   '<path d="M-24-5l-7-58h62L24-5q-24 10-48 0" fill="'+fill('pot')+'"/>'+
   '<ellipse cy="-63" rx="31" ry="6" fill="#886747"/>'+
   '<path d="M0-63q-3-36-30-52M0-63q5-35 37-41M0-63l11-62" stroke="#456d55" stroke-width="5" fill="none"/>'+
   '<path d="M-12-91Q-54-84-61-126Q-21-128-12-91M7-99Q-9-133 24-147Q34-107 7-99" fill="#658b72"/>'+
   '<path d="M13-85Q26-125 58-113Q55-83 13-85" fill="#87a98d"/>'+
  '</g>'+
  '<g data-guide="" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
   ['#fff','#007461'].map((color,i)=>'<g stroke="'+color+'" stroke-width="'+(i?7:13)+'">'+
    '<path d="'+path+'" stroke-dasharray="5 16"/><path d="M526 358l23-17 10 26"/></g>').join('')+
  '</g>'+
  '<circle data-pulse="" cx="565" cy="324" fill="none" stroke="#ed6b32" stroke-width="5"/>'+
  '<circle data-elbow="" r="13" stroke="#fff" stroke-width="5" fill="#ed551f"/>'
 const select=name=>svg.querySelector('[data-'+name+']')
 const slide=select('slide'),shadow=select('shadow'),dot=select('elbow')
 const guide=select('guide'),pulse=select('pulse')
 function update(phase){
  const f=phase > 0 && phase < 1 ? 96*phase : 0
  const sample=Math.min(f,96-f)/3
  const i=Math.min(15,Math.floor(sample))
  const [x,y]=elbow[i], [u,v]=elbow[i+1]
  dot.setAttribute('cx',x+(u-x)*(sample-i))
  dot.setAttribute('cy',y+(v-y)*(sample-i))
  // Contact first, then let the runner glide shut. Reset after the arm lowers.
  const open=1-ease(39,51,f)+ease(75,94,f)
  slide.setAttribute('transform','translate('+(-124*open)+' '+(22*open)+')')
  shadow.setAttribute('opacity',.02+.15*open)
  guide.setAttribute('opacity',1-ease(26,35,f)+ease(85,96,f))
  const hit=ease(38,51,f)
  pulse.setAttribute('r',14+34*hit)
  pulse.setAttribute('opacity',.86*ease(37,40,f)*(1-hit))
 }
 update(0)
 return update
}
