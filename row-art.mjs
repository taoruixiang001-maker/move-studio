// Original vector drawings. Coordinates in each limb run from proximal to distal.
const lime = '#c7fa81', coral = '#ff937e'
const defs = `<defs>
  <linearGradient id="skin"><stop stop-color="#8c503b"/><stop offset=".35" stop-color="#c78360"/><stop offset=".82" stop-color="#efb48b"/><stop offset="1" stop-color="#ffd4af"/></linearGradient>
  <linearGradient id="kit" x2=".2" y2="1"><stop stop-color="#53736d"/><stop offset=".55" stop-color="#304944"/><stop offset="1" stop-color="#172a29"/></linearGradient>
  <linearGradient id="hair" x2=".45" y2="1"><stop stop-color="#48504c"/><stop offset=".6" stop-color="#1b2022"/><stop offset="1" stop-color="#0d1416"/></linearGradient>
  <linearGradient id="lat" x2=".3" y2="1"><stop stop-color="#e2ffa5"/><stop offset=".4" stop-color="#a1ed65"/><stop offset="1" stop-color="#4ba276"/></linearGradient>
  <linearGradient id="plate" x2=".15" y2="1"><stop stop-color="#c8d6cb"/><stop offset=".28" stop-color="#5a7371"/><stop offset=".7" stop-color="#273937"/><stop offset="1" stop-color="#10191c"/></linearGradient>
</defs>`
const line = (d, stroke, width = 1.5) => `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="none"/>`
const point = (x,y,color) => `<circle cx="${x}" cy="${y}" r="6" stroke="${color}" fill="#121c19" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="2.6" fill="${color}"/>`
function both(fragment) {
  return `<g transform="translate(180 0)">${fragment}<g transform="scale(-1 1)">${fragment}</g></g>`
}
const backArm = both(`
  <g data-joint="rearHand">
    <rect x="-6" y="-20" width="12" height="40" fill="#98aaa4"/>
    ${[-15,15].map(y=>`<rect x="-13" y="${y-7}" width="26" height="14" rx="4" fill="url(#plate)" stroke="#8b9b94"/>${line('M-9 '+(y-6)+'v11M9 '+(y-6)+'v11','#202e2c')}`).join('')}
    <rect x="-10" y="-8" width="17" height="16" rx="6" fill="url(#skin)"/>
  </g>
  <g data-joint="rearFore"><path fill="url(#skin)" d="M-10 0C-12 9 -8 19 -6 31Q0 35 6 31C8 22 17 -2 6 -6Q-10 -10 -10 0"/></g>
  <g data-joint="rearUpper">
    <path fill="url(#skin)" d="M-16 8C-22 -15 6 -24 16 -7Q23 5 13 29C15 48 10 57 9 67Q0 81 -9 70C-12 59 -18 42 -16 22Z"/>
    <path fill="#794232" opacity=".41" d="M-16 8Q-15 24 -2 34Q-10 44 -6 63Q-17 42 -16 8"/>
    ${line('M9 -11Q21 -3 12 21M9 34Q11 39 6 56','#f9c69a',2)}
    <path d="M-7 63Q0 70 6 64Q1 76 -7 69" fill="#894737" opacity=".55"/>
  </g>`)
const back = `
  <text x="13" y="22" fill="#c2cec8" font-size="12">俯身 · 俯视示意</text>
  <path fill="url(#skin)" d="M162 37H198Q191 60 221 66L180 108L139 66Q169 59 162 37"/>
  <path fill="url(#hair)" d="M141 186Q180 180 219 186Q231 206 229 236H131Q129 206 141 186"/>
  ${both(`<path d="M-42 205Q-18 201 -2 223L-43 236Z" fill="#233535"/>${line('M-43 224L-35 204','#536864')}`)}
  ${backArm}
  <path fill="url(#kit)" stroke="#7e9a88" d="M157 59Q180 71 203 59L232 67Q222 88 233 111C230 138 211 154 220 193Q180 204 140 193C149 154 130 138 127 111Q138 88 128 67Z"/>
  ${both(`
    ${line('M-48 68Q-36 95 -50 113M-42 134Q-30 161 -35 188M-39 191L0 195','#94ac9a',1)}
    <path fill="#112425" d="M-47 91Q-46 133 -9 161L-6 144L-20 85Z"/>
    <g data-joint="blade">
      <path d="M-48 76Q-35 65 -18 76Q-9 86 -22 116Q-30 119 -47 89Z" fill="#607c70" stroke="#c7d7bd"/>
      ${line('M-49 77Q-35 87 -17 84M-41 91L-24 111','#abbeaa',1.3)}
    </g>
    <g data-heat="">
      <path fill="url(#lat)" d="M-49 101C-41 115 -27 124 -7 128L-4 184Q-20 169 -34 154C-35 138 -53 131 -49 101"/>
      <path fill="#d5fa89" d="M-5 68L-26 76Q-20 92 -26 115L-6 126Z"/>
      ${line('M-44 114Q-30 132 -9 139M-43 124Q-29 143 -10 151M-36 138L-10 163M-19 82L-8 78M-19 94L-8 91M-20 106L-9 105','#49784c',1)}
    </g>
    ${line('M-35 92L-9 92M-15 87L-9 92L-15 97','#f4ffe7',2)}
  `)}
  ${line('M180 67V185','#112723',6)}
  <path d="M180 68V184" stroke="#b1c4ae" stroke-width="2.6" stroke-dasharray="2 5"/>
  <g transform="translate(180 32)">
    <ellipse rx="25" ry="8" fill="url(#skin)" cy="5"/>
    <path fill="url(#hair)" d="M-20 8Q-26 -4 -19 -16L-22 -18Q-13 -21 -14 -24Q-4 -22 2 -28L2 -25Q24 -25 22 -6L25 -7L20 10Q18 16 14 16L12 22Q0 26 -13 22L-16 16Q-21 14 -20 8"/>
    ${line('M-19 -5Q-16 -16 -6 -17M-9 -6Q-4 -19 10 -19M1 -3Q7 -15 17 -12','#515855',1.8)}
  </g>
  <g font-size="13" font-weight="600" fill="${lime}">
    <text x="13" y="67">肩胛周围</text>
    ${line('M14 75H78L95 58H139L163 82',lime,1)}
    ${point(163,82,lime)}
    <text x="303" y="198">背阔肌</text>
    ${line('M342 206H245L222 182L206 141',lime,1)}
    ${point(206,141,lime)}
    <text x="15" y="202">肘后拉</text>
    ${line('M71 100Q50 142 76 176M63 172L76 176L77 162',lime,2.7)}
  </g>`

const leg = `
  <path fill="url(#skin)" d="M-34 31Q-45 43 -36 55L-19 99H-9Q-11 83 -10 76Q-9 63 -21 50L-6 37Z"/>
  <path fill="#becdc1" d="M-24 87L-10 84L-8 103H-20Z"/>
  <path fill="url(#hair)" stroke="#668079" d="M-19 -13C-8 -17 23 -18 15 6Q12 17 -15 47L-41 31Z"/>
  <path fill="#3c504e" d="M-1 -10Q8 2 -15 42L-33 31Z"/>
  ${line('M8 0L-16 40','#93a79e')}
  <path fill="#ccd8cb" d="M-22 96Q-16 102 -9 97Q-5 101 -6 109H-43Q-47 104 -39 102Z"/>
  ${line('M-43 109H-6','#fafdeb',3)}
  ${line('M-20 102L-22 105M-24 102L-26 105','#465954')}`
const torso = `
  <path fill="url(#skin)" d="M-9 -65L-10 -85L6 -87L11 -66Z"/>
  <path fill="url(#skin)" d="M-14 -99L-16 -91L-19 -87L-16 -86Q-16 -77 -12 -78L-3 -80Q9 -85 9 -95Q7 -106 -14 -99"/>
  <path fill="url(#hair)" d="M-12 -97Q-19 -98 -17 -104L-14 -103Q-9 -110 -5 -106C9 -111 19 -98 8 -84L2 -84L-2 -92L-5 -90L-7 -96Z"/>
  <ellipse cx="-2" cy="-90" rx="2.5" ry="3.6" fill="#e7a67d"/>
  ${line('M-15 -92L-12 -93M-16 -83H-14','#6f3b2d',1)}
  <path fill="url(#kit)" stroke="#91af9f" d="M-7 -75Q7 -82 15 -65Q18 -45 15 -30L19 -6Q5 1 -17 -6C-11 -27 -28 -50 -15 -67Z"/>
  <path fill="#192b29" d="M-15 -66L8 -43L-12 -23Z"/>
  ${line('M11 -63Q9 -39 12 -31M-14 -12L-6 -15','#6b8980')}`
const arm = `
  <path fill="url(#skin)" d="M-9 2C-11 -13 12 -12 10 4Q10 9 7 15Q8 25 6 37Q0 46 -6 38Q-9 27 -8 14Z"/>
  ${line('M5 -5Q10 -2 6 8M5 17L4 28','#ffd4ac')}
  <g data-joint="fore">
    <path fill="url(#skin)" d="M-5 -2Q-10 5 -5 19L-4 33H5C3 26 11 5 5 -2Z"/>
    <g data-joint="weight">
      <rect x="-20" y="-2" width="40" height="5" rx="2" fill="#c6cdc5"/>
      <rect x="-6" y="-6" width="12" height="11" rx="4" fill="url(#skin)"/>
      ${[-17,8].map(x=>`<rect x="${x}" y="-10" width="10" height="20" rx="3" fill="url(#plate)" stroke="#b8ccc1"/>`).join('')}
    </g>
  </g>`
function side(kind, label, mini=false) {
  const color = kind==='right' ? lime : coral
  const marker = kind==='lean' ? line('M0 0V-68',color,3) + point(0,-68,color) : ''
  return `<g data-side="${kind}" transform="translate(${mini?333:kind==='right'?125:305} ${mini?72:109}) scale(${mini ? .52 : 1})">
    <text fill="${color}" x="-35" y="${mini?-96:-90}" text-anchor="middle" font-size="${mini?22:14}" font-weight="650">${label}</text>
    <g transform="translate(0 9) scale(.91)"><ellipse cx="-24" cy="111" rx="59" ry="3" fill="#081210"/>
    <g transform="translate(9 -3)" opacity=".65">${leg}</g>
    <g data-joint="upper" opacity=".55"><g transform="translate(8 -3)">${arm}</g></g>
    ${leg}
    <g data-joint="torso">${torso}</g>
    <g data-joint="upper">${arm}${kind==='lean'?'':point(0,37,color)}</g>
    ${mini ? '' : kind==='lean' ? `<g stroke-dasharray="4 4">${line('M0 0L-56 -38','#edf8e4')}</g><g data-joint="torso">${marker}</g>` :
      kind==='curl'? line('M-76 39Q-122 34 -115 -14M-121 -8L-115 -14L-110 -7',color,2):
      line('M-33 13Q-3 1 -6 -32M-12 -24L-6 -32L1 -26',color,2)}
  </g></g>`
}
export function artwork(view) {
  const diagram = view==='back' ? `<g data-side="back">${back}</g>${side('right','侧面同步',true)}` :
    line('M180 10V199','#40524b',1)+'<text x="180" y="221" text-anchor="middle" font-size="12" fill="#bdcdc3">侧面示意</text>' + side('right','✓ 肘向后拉') + side(view,view==='curl'?'× 只弯小臂':'× 起身借力')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 236" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${defs}${diagram}</svg>`
}
const rad = Math.PI/180
export function angles(kind,p) {
  return {
    torso: -56 + (kind==='lean'?31*p:0),
    upper: -3 - (kind==='curl'?0:kind==='lean'?38:82)*p,
    fore: 3 + (kind==='curl'?106:10)*p,
  }
}
function segment(x,y,dx,dy,length) {
  return `translate(${x} ${y}) rotate(${Math.atan2(-dx,dy)/rad}) scale(1 ${Math.hypot(dx,dy)/length})`
}
export function transforms(kind,p) {
  if (kind==='back') {
    const x=-72+9*p, y=116+43*p
    return {
      rearUpper:segment(-57,75,x+57,y-75,68),
      rearFore:segment(x,y,-81-x,133+42*p-y,31),
      rearHand:`translate(-81 ${133+42*p}) rotate(-12)`,
      blade:`translate(${5*p} 0)`,
    }
  }
  const {torso,upper,fore}=angles(kind,p)
  return {
    torso:`rotate(${torso})`,
    upper:`translate(${68*Math.sin(torso*rad)} ${-68*Math.cos(torso*rad)}) rotate(${upper})`,
    fore:`translate(0 37) rotate(${fore-upper})`,
    weight:`translate(0 33) rotate(${-fore})`,
  }
}
export function renderArt(host,view) {
  host.innerHTML=artwork(view)
  const groups = host.querySelectorAll('[data-side]')
  const rigs=[...groups].map(group=>({
    kind:group.dataset.side,
    nodes:[...group.querySelectorAll('[data-joint]')],
  }))
  const heat=host.querySelectorAll('[data-heat]')
  return p=>{
    for(const {kind,nodes} of rigs) {
      const pose=transforms(kind,p)
      for(const node of nodes) node.setAttribute('transform',pose[node.dataset.joint])
    }
    for(const node of heat) node.setAttribute('opacity',.32+.68*p)
  }
}
