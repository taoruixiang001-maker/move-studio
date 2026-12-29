// A full phase is one out-and-back. The same cosine drives the 96-frame figure.
let instance = 0;
const colors = {
  wood: ['#f9dbab', '#e9b77e', '#c28456'],
  cedar: ['#bd875b', '#a06949', '#82533d'],
  enamel: ['#fff9ed', '#f2e3c7', '#d8bd99'],
  steel: ['#fbf4dc', '#c4d2cb', '#758f8c'],
  sage: ['#a6c5a6', '#779f87', '#467764'],
  pine: ['#567870', '#345b54', '#22433f'],
  clay: ['#f4b585', '#df8155', '#bb553a'],
  night: ['#496069', '#33454a', '#182f33'],
  sky: ['#acd8da', '#d9ecde', '#fff0c7'],
  brass: ['#ffebac', '#e8b465', '#ad713d']
};
const repeat = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
const group = (transform, body) => `<g transform="${transform}">${body}</g>`;
const moving = (key, body) => `<g data-part="${key}">${body}</g>`;
const shift = (x,y) => `translate(${x} ${y})`;
const both = body => body + group('translate(360 0) scale(-1 1)',body);
const box = (x,y,w,h,r,c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const oval = (cx,cy,rx,ry,c,opacity=1) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${opacity}"/>`;
const disk = (x,y,r,c) => oval(x,y,r,r,c);
const shape = (d,c) => `<path d="${d}" fill="${c}"/>`;
const stroke = (d,c,w,dash='') => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${dash ? 'stroke-dasharray="'+dash+'"' : ''} fill="none"/>`;
const shade = (rx=125,cy=282) => oval(180,cy,rx,10,'#324d48',.085) + oval(180,cy-1,.72*rx,6,'#324d48',.065);
const cream='#fff6dc', dark='#29433f';
const sprout =
  stroke('M0 0Q-6 -22 -3 -39M-2 -9L14 -26M-2 -6L-21 -22','#395d48',3) +
  shape('M-4 -26Q-19 -38 -6 -57Q9 -46 -4 -26M6 -15Q5 -37 25 -37Q25 -20 6 -15','@sage') +
  shape('M-8 -11Q-27 -9 -31 -29Q-10 -30 -8 -11M-1 -29Q2 -50 18 -48Q18 -33 -1 -29','@pine') +
  shape('M-22 -3H22L17 25Q0 30 -17 25Z','@clay') + box(-24,-4,48,9,4,'@wood');
const hills = shape('M73 183L132 117Q142 106 150 118L242 214H73Z','#a7c6a6') +
  shape('M73 216Q150 207 197 154T287 126V249H73Z','@sage') +
  shape('M73 200Q137 169 192 201T287 180V249H73Z','@pine');

function curtains() {
  const drape = repeat(4,i=>{
    const x=34*i;
    return stroke(`M${x+6} 24V11Q${x+13} -3 ${x+20} 11V24`,'@brass',6) +
      shape(`M${x} 18q14 -7 34 0l5 211q-19 9 -42 0Z`,'@clay') +
      stroke(`M${x+7} 21l-3 204`,'#f5b285',3);
  });
  return [
    shade(144,275) + box(55,44,250,229,8,'@cedar') + box(63,50,234,216,6,'@wood') +
    box(73,59,214,190,1,'@sky') + disk(216,104,23,'#ffdc8b') + hills +
    box(175,57,10,200,1,cream) + box(74,148,213,9,1,cream) +
    box(39,253,282,17,6,'@wood') + box(22,36,316,9,4,'@pine') +
    both(disk(22,40,10,'@brass') + group(shift(43,30),moving('fabric',drape))),
    (t,set) => set('fabric',`scale(${1-.68*t} 1)`)
  ];
}

function table() {
  const leaf = shape('M0 -13H-101L-114 0H0Z','@enamel') + box(-114,0,113,19,5,'@wood') +
    stroke('M-108 3H-12','#ffe5bd',3) + box(-31,11,23,11,4,'@pine') + disk(-20,16,3,'@brass');
  return [
    shade(130,267) +
    both(shape('M146 135H167L150 263Q141 268 133 263Z','@cedar') + box(142,138,21,27,3,'@pine')) +
    box(142,137,76,25,4,'@sage') +
    both(group(shift(129,119),moving('leaf',leaf))) +
    shape('M129 119L136 106H224L231 119Z','@enamel') +
    box(129,119,102,21,4,'@wood') + stroke('M135 122H225','#ffeac5',3) +
    both(disk(129,129,10,'@pine')+disk(129,129,5,'@brass')) +
    oval(180,113,22,5,'#655338',.19) + group('translate(180 89) scale(.88)',sprout),
    (t,set) => set('leaf',`rotate(${-83*(1-t)})`)
  ];
}

function camera() {
  const lens = disk(9,8,47,'#192f33')+disk(9,6,43,'@steel')+disk(9,6,38,'@night')+
    disk(9,6,30,'#11282b') + disk(9,6,24,'@pine') + disk(9,6,18,'#142d31')+
    oval(0,-5,7,6,'#caebe2',.92) + disk(21,16,4,'#8ab6ac') +
    stroke('M-21 1Q-17 -18 1 -23','#a7c2ba',2);
  const body = shape('M-30 -34L-20 -60H27L40 -34Z','@night')+box(-13,-56,33,13,3,'@steel')+
    box(-12,-53,28,4,2,cream)+box(-80,-52,31,16,6,'@clay')+box(52,-51,23,14,4,'@steel')+
    box(-94,-42,188,93,15,'@night')+box(-94,-42,188,25,11,'@steel')+box(-94,-27,188,10,2,'#b4c4bc')+
    box(-93,-15,186,57,8,'@sage')+box(-86,-13,31,55,8,'@pine')+
    repeat(4,i=>stroke(`M${-81+6*i} -4v34`,'#54786c',2)) +
    box(55,-35,25,12,3,'@night')+disk(71,-2,6,'@clay') + lens;
  return [
    shade(114,289) + moving('camera',body),
    (t,set) => {
      const a=(12+69*t)*Math.PI/180;
      set('camera',shift(260-120*Math.sin(a),60+172*Math.cos(a)));
    }
  ];
}

// The cup handles and bowl bases follow the forearm. At mid-curl they are upright.
function curl(cup) {
  const handle = 'M-42 -30Q-84 -42 -75 -6Q-70 21 -37 21';
  const mug = stroke(handle,'#914f37',15)+stroke(handle,'@clay',10) +
    shape('M-49 -38L-41 29Q-39 46 0 46Q39 46 41 29L49 -38Z','@clay') +
    oval(0,-38,49,12,cream)+oval(0,-38,42,8,'@cedar')+
    stroke('M-44 -16Q0 -3 44 -16',cream,6) + stroke('M-31 -23L-27 24','#f6bf94',4) +
    shape('M-1 22Q-18 8 -5 0Q10 6 -1 22M2 22Q1 7 19 7Q19 21 2 22','@enamel');
  const bowl = box(-27,26,54,14,6,'@pine') +
    shape('M-64 -25Q-60 34 0 34T64 -25Z','@sage') + oval(0,-25,64,16,cream) +
    oval(0,-25,56,11,'@enamel') + stroke('M-60 -11Q0 14 60 -11',cream,5) +
    stroke('M-48 10Q0 29 48 10','#3c695d',4) +
    repeat(5,i => disk(-35+17.5*i,10-Math.pow(i-2,2),3.3,cream));
  return [
    shade(138,292) + both(moving('vessel',cup ? mug : bowl)),
    (t,set) => {
      const angle=8+119*t;
      const a=angle*Math.PI/180;
      const x=(cup ? 117:108)-16*Math.sin(a);
      const y=(cup ? 142:149)+73*Math.cos(a);
      set('vessel',shift(x,y)+` rotate(${angle-90})`);
    }
  ];
}

function backpack() {
  const strap = 'M128 105Q85 54 67 113C48 176 76 267 114 258';
  const pack = both(stroke(strap,'@pine',23)+stroke(strap,'#92b49b',5)+box(56,181,27,22,6,'@steel')+
    box(61,186,17,11,3,'@night')) +
    stroke('M157 95V77C157 47 203 47 203 77V95','@cedar',11)+
    shape('M89 248L94 144Q99 78 180 78Q261 78 266 144L271 248Q271 275 246 275H114Q89 275 89 248Z','@pine')+
    box(101,85,158,178,56,'@sage') +
    stroke('M106 193V150Q106 96 180 96T254 150V193','#37594f',5)+
    stroke('M110 149Q112 101 180 101T250 149','#cfdfc7',2,'4 5')+
    box(105,146,10,23,4,'@brass')+box(91,241,178,34,15,'@cedar')+
    box(109,177,142,85,17,'#30564c')+box(111,172,138,81,16,'@clay')+
    box(117,189,126,8,4,'@cedar')+box(127,188,10,24,3,'@brass')+
    stroke('M119 234Q119 245 132 245H228Q241 245 241 234','#ffcf9c',2,'4 6')+
    shape('M180 112L203 135L180 158L157 135Z','@enamel')+
    both(box(172,127,5,16,2,'@cedar'));
  return [
    shade(118,282) + moving('pack',pack),
    (t,set) => set('pack',shift(0,-46*t))
  ];
}

function wardrobe() {
  const panel = box(21,50,117,211,6,'@cedar') + box(24,50,111,205,5,'@wood') +
    box(33,61,93,185,4,'@pine') + box(35,64,89,180,3,'@sage') +
    repeat(5,i=>box(42+i*16,70,9,169,4,'@sage')) +
    box(104,132,14,46,6,'@pine') + box(106,130,10,42,5,'@brass');
  const books = repeat(4,i=>box(139+21*i, [174,165,172,168][i],18, [52,61,54,58][i],3,['@clay','@wood','@sage','@enamel'][i])+
    box(142+21*i,182,12,4,2,cream));
  return [
    shade(148,281) + both(box(64,251,24,30,6,'@cedar')) +
    box(36,34,288,237,7,'@cedar')+box(48,42,264,217,5,'@night') +
    group('translate(180 108) scale(.86)',sprout) +
    box(59,132,242,11,3,'@wood') + books + box(59,225,242,11,3,'@wood') +
    both(moving('door',panel)) + box(19,32,322,16,5,'@wood') + box(19,258,322,14,5,'@wood'),
    (t,set) => set('door',shift(39*t,0))
  ];
}

function sash() {
  const slider = box(75,145,210,129,4,'@cedar') + box(80,145,200,125,4,'@wood') +
    box(89,157,182,91,3,'@sky') + box(175,155,10,96,1,cream) +
    both(stroke('M104 205L132 176M114 222L139 197','#f5ffff',5)) +
    box(79,249,202,23,3,'@clay') +
    both(box(101,254,45,13,5,'@cedar') + box(103,253,41,10,5,cream));
  return [
    shade(141,289) + box(44,22,272,260,7,'@pine') + box(53,27,254,250,6,'@sage') +
    box(65,35,230,239,4,'@pine') + box(73,41,214,226,1,'@sky') +
    disk(133,97,24,'#ffda82') +
    box(73,193,214,67,0,'#9ac5bc') +
    repeat(5,i=>group(shift(78+i*42, [170,198,155,191,176][i]),
      box(0,0,38,70,2,i%2 ? '@pine':'@sage') +
      repeat(3,row=>box(6,row*17+7,9,9,1,cream)+box(21,row*17+7,9,9,1,cream)))) +
    box(73,242,214,26,1,'@pine') +
    box(176,41,8,110,1,cream) + box(73,146,214,9,1,cream) +
    both(box(61,38,9,230,4,'@steel')) + moving('sash',slider) +
    box(31,274,298,14,5,'@wood') + box(41,273,278,5,2,cream),
    (t,set) => set('sash',shift(0,-100*t))
  ];
}

function scarf() {
  const tail = (cloth,edge) =>
    repeat(8,i=>stroke(`M${i*7-25} 153l${i-3} ${23+i%3*2}`,edge,5)) +
    shape('M-27 -5Q-36 33 -30 85T-29 158Q1 171 31 158Q36 118 30 75T30 -4Z',cloth) +
    stroke('M-21 9Q-27 42 -22 76T-21 147',edge,2,'2 7') +
    stroke('M-25 121Q1 135 27 121',cream,10) +
    stroke('M-27 138Q1 152 27 138',cream,4) +
    stroke('M-27 152Q1 165 29 152',edge,4);
  return [
    shade(103,287) +
    stroke('M116 102C111 23 249 23 244 102','@pine',52) +
    stroke('M116 97C111 27 249 27 244 97','@sage',37) +
    group(shift(118,103),moving('tip',tail('@sage','#3e695b'))) +
    group('translate(242 103) scale(-1 1)',moving('tip',tail('@clay','#a74d33'))) +
    shape('M87 77Q135 130 273 74L267 130Q180 165 95 127Z','@clay') +
    stroke('M95 88Q153 135 269 84','#f5c08f',5) +
    stroke('M100 121Q172 150 259 124','#ffc38b',3,'4 6'),
    (t,set) => set('tip',`rotate(${22-71*t})`)
  ];
}

function sneaker() {
  const heel = 'M49 191Q49 159 54 132Q59 108 74 119Q105 145 142 110L137 94Q135 83 149 82Q164 80 173 95Q218 151 282 164Q325 171 325 195L291 213H62Z';
  const shoe = stroke('M67 134Q38 122 50 100Q61 91 67 120','@clay',9) +
    shape(heel,'@sage') +
    shape('M50 141Q106 153 107 198H45Z','@pine') +
    shape('M112 173Q141 151 170 115L193 134Q168 165 150 190H118Z','@enamel') +
    shape('M137 99L150 86Q193 127 247 151L225 175Q176 145 137 99Z','@pine') +
    repeat(4,i=>stroke(`M${151+i*17} ${119+i*13}l17 -15`,'#fff1cd',8))+
    shape('M261 158Q321 165 328 192L246 201Q240 175 261 158Z','@clay') +
    shape('M42 188Q238 207 324 183Q339 184 325 210Q308 231 253 231H49Q35 228 42 188Z','@night')+
    shape('M41 186Q237 204 324 181Q336 181 324 199Q309 217 247 217H40Z','@enamel') +
    stroke('M63 201H102','#739380',6) + stroke('M125 187Q152 146 199 176L226 188','#356152',5) +
    repeat(4,i=>disk(261+10*i,180-i%2*5,2.2,'#9e4e32'));
  return [
    oval(180,234,152,9,'#213d34',.11) + box(23,231,314,5,2,'@wood') +
    oval(291,230,42,5,'#345f4e',.22) + group('translate(360 0) scale(-1 1)',moving('shoe',shoe)),
    (t,set) => set('shoe',`rotate(${-14*t} 49 231)`)
  ];
}

function zips() {
  const leg = shape('M79 42H180V120L172 139L158 285L64 277Q58 120 79 42Z','@sage')+
    shape('M79 42H93Q75 162 80 279L64 277Q58 120 79 42Z','@pine')+
    shape('M172 93L179 113L170 154L158 284L144 281Z','#537d6c')+
    stroke('M80 65Q115 66 122 46','#305e51',4) +
    stroke('M87 65Q119 66 124 51','#d9dbbb',2,'4 5')+
    stroke('M69 261L156 269','#b1c4a2',4,'4 6')+
    box(108,72,21,184,9,'@pine') + box(114,76,9,176,4,'@night') +
    repeat(20,i=>box(112,79+8.5*i,13,4,1.8,'@steel')) +
    moving('pull',box(101,76,34,31,8,'@cedar')+box(102,74,32,29,7,'@brass')+
      box(107,80,22,15,5,'@pine')+box(113,82,10,25,4,'@brass')+
      box(103,100,30,45,10,'@cedar')+box(105,98,26,43,9,'@clay')+box(111,107,14,18,5,'@enamel'));
  return [
    shade(120,290) + both(leg) + box(77,26,206,30,6,'@pine') +
    repeat(22,i=>box(84+i*9,29,4,23,2,'@sage')) +
    disk(168,42,5,'@brass') + disk(192,42,5,'@brass') +
    stroke('M168 43Q159 57 163 76M192 43Q198 57 191 86',cream,5) +
    box(159,74,8,13,3,'@cedar') + box(187,84,8,13,3,'@cedar'),
    (t,set) => set('pull',shift(0,128*t))
  ];
}

const scenes = {
  'reverse-fly': curtains,
  'lateral-raise': table,
  'front-raise': camera,
  'hammer-curl': () => curl(true),
  'dumbbell-shrug': backpack,
  'shoulder-blade-squeezes': wardrobe,
  'wall-slides': sash,
  'arm-crossovers': scarf,
  'wall-tibialis-raise': sneaker,
  'biceps-curl': () => curl(false),
  'dumbbell-romanian-deadlift': zips
};

export function createScene(svg,id) {
  const [art, animate] = scenes[id]();
  const uid = 'move-a' + (++instance) + '-';
  let gradients = '';
  for (const [color, stops] of Object.entries(colors)) {
    if (!art.includes('@'+color)) continue;
    const axis = color === 'sky' ? 'x2="0" y2="1"' : 'x2="1" y2=".45"';
    gradients += `<linearGradient id="${uid+color}" ${axis}>` +
      stops.map((c,i)=>`<stop offset="${i/2}" stop-color="${c}"/>`).join('') +
      '</linearGradient>';
  }
  svg.innerHTML = '<defs>'+gradients+'</defs>' +
    art.replace(/@([a-z]+)/g, (_,color)=>`url(#${uid+color})`);
  const parts = {};
  for (const el of svg.querySelectorAll('[data-part]')) {
    (parts[el.getAttribute('data-part')] ??= []).push(el);
  }
  const set = (key, transform) => {
    for (const node of parts[key]) node.setAttribute('transform',transform);
  };
  const sync = phase => animate(.5-.5*Math.cos(phase*2*Math.PI),set);
  sync(0);
  return sync;
}
