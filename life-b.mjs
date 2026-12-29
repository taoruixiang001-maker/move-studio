// Each illustration has its own gradient IDs. Only named moving parts are updated.
let serial = 0;
const ink = '#244744', sage = '#709b88', cream = '#fff5df', copper = '#be5735';
const paints = {
  oak: ['#ffdfac','#e8b774','#c9894c'],
  edge: ['#cb884b','#ad6635','#864728'],
  clay: ['#ffb577','#e98050','#bf5034'],
  green: ['#a9ccb1','#74aa93','#467c72'],
  deep: ['#54867c','#37635f','#244342'],
  metal: ['#e7ece0','#a8bbb1','#688781'],
  linen: ['#fff9e7','#f5e6c7','#d7bd97']
};
const path = (d, fill, attr='') => `<path fill="${fill}" d="${d}" ${attr}/>`;
const line = (d, stroke, width=4, attr='') => path(d,'none',`stroke="${stroke}" stroke-width="${width}" ${attr}`);
const box = (x,y,w,h,r,fill,attr='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${attr}/>`;
const oval = (x,y,a,b,fill,attr='') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}" ${attr}/>`;
const dot = (x,y,r,fill) => oval(x,y,r,r,fill);
const shadow = (x=180,y=275,r=130,h=14) => oval(x,y,r,h,ink,'opacity=".115"');
const group = (name, art) => `<g data-part="${name}">${art}</g>`;
const move = (node, x,y) => node.setAttribute('transform',`translate(${x} ${y})`);
const turn = (node, angle,x,y) => node.setAttribute('transform',`rotate(${angle} ${x} ${y})`);
const repeat = (xs,fn) => xs.map(fn).join('');
const oak='url(#oak)', edge='url(#edge)', clay='url(#clay)', green='url(#green)';
const deep='url(#deep)', metal='url(#metal)', linen='url(#linen)';

function chair(mount) {
  const get = mount(
    shadow(184,280,120,17) +
    line('M132 250L139 47M274 252L271 47','#a96437',18) +
    line('M132 243L139 47M274 244L271 47','#dfab6d',11) +
    box(120,29,171,69,15,edge) + box(119,25,171,65,14,oak) +
    line('M141 42Q196 35 258 42','#fff1cc',4) +
    line('M241 63Q260 65 273 59','#cc9155',3) +
    line('M93 182L82 282M242 186L250 282','#ab6634',20) +
    line('M90 184L79 280M239 186L247 280','#dfaa68',11) +
    path('M73 190H262L293 158V176L262 209H82Q73 209 73 199Z',edge) +
    path('M78 185L117 151Q122 147 132 147H281Q304 147 289 164L262 193H82Q67 193 78 185Z',oak) +
    line('M90 191H256','#ffe1ab',4) +
    oval(182,174,90,15,'#995234','data-part="contact" opacity=".25"') +
    group('pad',
      path('M81 164Q84 156 112 141Q120 137 147 137H262Q281 137 281 154L280 163Q276 172 251 186Q246 190 219 190H100Q74 190 81 164Z',copper) +
      path('M81 163Q83 153 114 135Q123 130 138 130H264Q288 130 279 148Q274 155 244 172Q237 175 215 175H99Q79 175 81 163Z',clay) +
      line('M94 161L121 142Q128 139 141 139H263','#ffd9ac',4,'stroke-dasharray="6 8"') +
      line('M93 175H222Q239 175 249 168L275 152','#ffbb87',3) +
      oval(136,156,8,3,copper) + oval(220,150,8,3,copper)
    )
  );
  const pad=get('pad'), contact=get('contact');
  return t => {
    move(pad,-30*(1-t),-84*(1-t));
    contact.setAttribute('opacity',.07+.32*t);
  };
}

function bridge(mount) {
  const get = mount(
    dot(256,76,43,'#fae7c1') +
    path('M19 228Q96 204 179 224T341 223Q330 271 190 274T19 228','#d6ebe3') +
    line('M36 239H96M150 249H223M259 239H320M113 262H152','#92c4b7',5) +
    repeat([43,276], x =>
      box(x,69,41,166,5,deep) + box(x+4,71,18,158,4,green) +
      box(x-6,61,53,19,5,metal) + dot(x+20,50,8,clay) +
      box(x-13,209,68,26,5,metal) +
      line(`M${x-5} 215h43`,'#e9e8da',4)
    ) +
    group('deck',
      line('M76 171H284M76 153H284',ink,6) +
      repeat([78,119,160,201,242,282], x=>line(`M${x} 149v40`,ink,7)) +
      box(61,184,238,25,5,copper) + box(58,181,244,13,4,clay) +
      line('M67 185H291','#ffd598',3) +
      repeat([80,280], x=>dot(x,196,11,ink)+dot(x,196,5,cream))
    ) +
    group('skiff',
      path('M96 212H173L159 230H112Z',deep) +
      line('M94 211H174',copper,6) +
      box(110,196,43,13,4,linen) + box(114,198,12,8,2,sage) + box(131,198,12,8,2,sage)
    )
  );
  const deck=get('deck'), boat=get('skiff');
  return t => {
    move(deck,0,-92*t);
    move(boat,64*t,0);
    boat.setAttribute('opacity', Math.max(0, Math.min(1,(t-.33)*4)));
  };
}

function sneaker(mount) {
  const get = mount(
    shadow(177,248,152,12) +
    line('M24 241H337','#9eb6a8',5) +
    box(19,245,322,11,5,'#e4ede5') +
    group('heel',
      path('M99 176Q144 161 185 124L197 105Q204 95 219 102L257 118Q269 121 283 108Q299 98 305 113L318 186Q323 205 303 219H95Z',green) +
      path('M201 106Q210 93 224 101Q261 120 282 105Q298 96 301 111Q299 125 277 132Q242 143 201 106',deep) +
      path('M253 172Q288 156 302 130L316 189L260 205Z',deep) +
      path('M96 188Q148 180 202 151Q207 175 178 204H97Z','#b3d5ba') +
      path('M190 181Q206 168 235 166L216 193L177 196Z',cream) +
      path('M98 202L309 194Q322 194 322 210L321 221Q316 235 301 237H99Z',linen) +
      path('M98 227H297Q317 225 322 214V223Q317 238 299 238H98Z',ink) +
      path('M245 201L318 198Q322 217 304 217H248Z',clay) +
      line('M233 214H118','#baab91',3,'stroke-dasharray="8 8"') +
      line('M286 112L291 91L305 95L302 115',copper,9) +
      line('M141 160L158 174M158 149L175 161M176 135L194 149M191 123L208 135',cream,8)
    ) +
    path('M31 209H130V172H67Z',green,'data-part="toe"') +
    path('M28 211H108V233H49Z',linen,'data-part="rubber"') +
    path('M28 215Q48 227 98 227L102 238Q27 238 28 215Z',ink) +
    line('M38 202Q58 198 93 201','#fffdf0',5)
  );
  const heel=get('heel'), toe=get('toe'), rubber=get('rubber');
  return t => {
    turn(heel,-24*t,100,234);
    toe.setAttribute('d',`M31 209Q34 184 66 181Q89 ${178-4*t} ${119-17*t} ${168-7*t}L113 204H31Z`);
    rubber.setAttribute('d',`M28 211Q25 204 36 201Q73 200 ${104-12*t} 202L101 227Q49 236 34 223Z`);
  };
}

function cabinet(mount) {
  const get = mount(
    shadow(210,273,115,13) +
    line('M119 222L115 276M234 223L239 279M301 205L306 259','#995c38',16) +
    path('M93 101L151 80H318L257 101Z',linen) +
    path('M253 100L318 80V218L253 243Z',edge) +
    box(91,97,166,146,5,oak) +
    box(102,110,143,119,2,edge) +
    box(111,111,134,111,1,'#80472d') +
    repeat([132,145,158,199,212],y=>path(`M130 ${y}h92l-11 11h-70Z`,linen)) +
    box(102,167,143,11,2,oak) +
    box(98,96,163,12,4,'#e5ad70') +
    line('M265 106L311 89','#e3ae6c',3) +
    path('M228 74Q178 71 183 32Q224 35 228 74',green) +
    path('M223 67Q242 20 277 36Q257 68 223 67',deep) +
    path('M195 61H255L249 88Q225 96 202 88Z',clay) +
    box(191,57,68,11,5,'#e78753') +
    group('door',
      box(0,0,159,140,5,edge) + box(0,-3,156,139,4,green) +
      box(14,10,127,112,4,deep) + box(17,14,121,107,3,green) +
      line('M24 114H132V20','#b4d3b5',3) +
      dot(124,70,13,ink) + dot(123,67,10,oak) + dot(120,64,3,cream)
    ) +
    line('M96 101V238','#8a5b3b',6) +
    line('M96 116V134M96 201V219','#d6bf90',8)
  );
  const door=get('door');
  return t => {
    const rad=(1-t)*1.94;
    door.setAttribute('transform',`matrix(${Math.cos(rad)} ${.18*Math.sin(rad)} 0 1 96 103)`);
  };
}

function cart(mount) {
  const wheel = x => group('wheel'+x,
    dot(x,239,22,ink) + dot(x,239,14,metal) + dot(x,239,6,ink) +
    dot(x,228,2.8,cream) + dot(x,250,2.8,cream)
  );
  const get=mount(
    line('M19 264H342','#c4d6ca',5) +
    group('cart',
      shadow(139,260,107,10) +
      line('M77 236V211H202V236M100 209L185 169L215 86H248',ink,11) +
      wheel(77) + wheel(202) +
      line('M225 85H250',copper,17) +
      path('M31 118Q17 79 48 82Q50 57 73 84Q96 69 94 101L92 128Z',green) +
      line('M59 93L79 132','#d2ddab',4) +
      path('M129 121L167 49Q178 29 197 42Q214 51 200 73L165 143Z',oak) +
      line('M171 54L182 66M160 71L172 83M151 88L162 100','#ae6d39',5) +
      dot(114,108,28,clay) +
      path('M110 85Q106 60 135 64Q129 78 110 85',deep) +
      path('M28 111H209L191 180Q190 190 181 190H55Q48 189 46 181Z',green) +
      line('M28 112H207',ink,10) +
      line('M51 129H190M56 155H186M60 177H181','#d5e5cc',4) +
      line('M59 127L70 178M88 127L93 177M118 127V177M148 127L144 177M178 127L166 177','#d5e5cc',4)
    )
  );
  const trolley=get('cart'), wheels=[77,202].map(x=>[get('wheel'+x),x]);
  return t => {
    move(trolley,81*t,0);
    for(const [wheel,x] of wheels) turn(wheel,t*211,x,239);
  };
}

function hanger(mount) {
  const get=mount(
    shadow(180,268,137,13) +
    oval(180,266,123,10,ink,'data-part="shade" opacity=".15"') +
    group('hanger',
      line('M153 158C144 120 207 114 207 146C207 170 180 166 180 188',ink,13) +
      line('M152 157C145 120 206 114 206 146C206 164 180 166 179 188',metal,8) +
      line('M58 242H301',ink,14) + line('M60 240H299',metal,8) +
      path('M38 232Q39 218 72 207L159 179Q177 170 199 179L290 210Q327 222 322 245Q318 263 295 249L256 227L180 209L104 228L63 252Q37 260 38 232',edge) +
      path('M38 230Q39 215 70 204L156 176Q180 167 204 176L291 206Q324 218 322 235Q319 253 298 242L255 220L180 200L105 221L61 244Q37 253 38 230',oak) +
      line('M51 224Q58 214 91 207L155 185Q179 175 201 185L278 210','#fff0c9',5) +
      line('M87 202L93 213M273 202L267 213',edge,6) +
      box(159,171,42,32,8,clay) + dot(180,186,6,cream)
    )
  );
  const frame=get('hanger'), shade=get('shade');
  return t => {
    move(frame,0,-93*t);
    shade.setAttribute('opacity',.18-.14*t);
  };
}

function cat(mount) {
  const get = mount(
    shadow(181,254,132,12) +
    line('M245 161C289 148 295 128 285 95S307 42 329 68','#b65c3a',24) +
    line('M244 157C287 148 292 127 282 96S307 42 329 68','#e7985a',19) +
    line('M303 59Q317 54 329 68','#ffe6b7',21) +
    path('M134 156H163L156 237H122Q111 221 134 218ZM214 152H242L231 238H200Q191 224 211 217Z','#ad5536') +
    path('M89 121H268V196H89Z',clay,'data-part="back"') +
    path('M104 169H257V194H104Z',linen,'data-part="belly"') +
    path('M98 153Q90 173 103 209L101 229Q79 231 83 248H127L139 175Z',clay) +
    path('M220 167Q207 192 229 210L234 232Q213 232 218 249H268L265 202Q292 143 253 128Z',clay) +
    path('M101 229Q80 231 83 248H127L130 229ZM234 231Q213 232 218 249H268L267 231Z',linen) +
    line('M102 210L117 216M236 216L264 212','#af5839',6) +
    group('stripes',
      path('M150 145l14-4-3 24q-4 12-8 0ZM174 139h15l-3 33q-4 12-8 0ZM200 141l14 4-3 17q-5 9-8 0Z','#ae5935')
    ) +
    group('head',
      path('M44 121L47 79Q49 69 74 97Q91 92 102 99L128 77Q135 74 133 103L129 129Q139 173 92 184Q45 189 32 155Q25 137 44 121Z',clay) +
      path('M51 110L53 89L66 103ZM108 105L127 89L123 119Z','#a75638') +
      path('M35 143Q51 133 66 151Q95 130 119 161Q101 189 68 182Q39 178 35 143Z',linen) +
      line('M77 100L74 113M89 100L87 115',copper,5) +
      line('M48 132Q55 139 63 131M89 130Q99 139 108 129',ink,5) +
      path('M64 145Q70 141 78 145L71 152Z',ink) +
      line('M71 151Q68 162 59 155M71 151Q78 162 86 155',ink,3) +
      line('M42 148L20 144M45 156L23 162M100 148L124 143M99 157L126 163','#834f36',3)
    )
  );
  const back=get('back'), belly=get('belly'), head=get('head'), stripes=get('stripes');
  return t => {
    back.setAttribute('d',`M97 125C139 ${148-122*t} 222 ${147-125*t} 257 128Q304 158 249 201Q166 ${224-99*t} 104 193Z`);
    belly.setAttribute('d',`M110 175Q180 ${214-106*t} 242 178L248 200Q183 ${231-111*t} 110 195Z`);
    stripes.setAttribute('transform',`translate(0 ${4-88*t})`);
    head.setAttribute('transform',`translate(0 ${34*t}) rotate(${-16*t} 92 140)`);
  };
}

function chest(mount) {
  const get = mount(
    shadow(183,267,144,15) +
    path('M55 192L104 161H311L259 197Z',edge) +
    path('M66 190H253L293 166H106Z',ink) +
    path('M254 193L311 161V236L253 267Z',edge) +
    box(50,191,209,76,6,oak) +
    line('M52 230H256L308 202','#bd8048',4) +
    line('M60 202H246','#ffe5b5',4) +
    repeat([65,220],x=>box(x,191,24,76,2,deep)+dot(x+12,211,4,cream)+dot(x+12,253,4,cream)) +
    box(135,194,39,29,6,deep) + dot(154,208,5,'#fae6be') +
    group('lid',
      path('M55 178L102 145H309L260 178Z',green) +
      path('M55 178H260V193H55Z',deep) +
      path('M260 178L309 145V161L260 193Z',ink) +
      line('M66 176H254','#d3e8ca',5) +
      repeat([69,221],x=>path(`M${x} 178l47-33h24l-47 33v15h-24Z`,oak)) +
      path('M139 178H170V201Q158 215 139 201Z',metal) +
      dot(154,197,5,ink)
    ) +
    dot(261,193,13,ink) + dot(261,193,7,oak) + dot(261,193,2.5,ink)
  );
  const lid=get('lid');
  return t => {
    // The two hinge pins project 48 across and 32 up. Keep both fixed.
    const a=(1-t)*.59, x=Math.cos(a), y=Math.sin(a);
    lid.setAttribute('transform',`translate(261 193) matrix(${x} ${y} ${1.5*(x-1)} ${1+1.5*y} 0 0) translate(-261 -193)`);
  };
}

function mat(mount) {
  // One fixed end. A strip of constant length rolls up around a moving centre.
  const get = mount(
    shadow(177,248,143,15) +
    path('M34 235L82 172H209L161 235Z',green) +
    path('M34 235H159V244H34Z',deep) +
    line('M51 227L87 180M63 227L99 180','#e8f4d6',4) +
    path('M160 235H289L337 172H208Z',green,'data-part="top"') +
    path('M160 235H289L337 172H208Z',clay,'data-part="outer"') +
    line('M160 239H289',ink,9,'data-part="seam"') +
    line('M289 235L337 172',cream,7,'data-part="end"') +
    line('M285 235L333 172','#4d857a',4,'data-part="band"')
  );
  const top=get('top'), outer=get('outer'), seam=get('seam'), end=get('end'), band=get('band');
  return t => {
    const theta=.045+3.5*t;
    const r=130/theta;
    const point=(a,far=false) => `${159+r*Math.sin(a)+(far?48:0)} ${235-r*(1-Math.cos(a))-(far?63:0)}`;
    // Switch visible faces where the arc's tangent is parallel to the depth edge.
    const edgeAngle = Math.min(theta,Math.atan2(63,48));
    const face=(a,b) => `M${point(a)}A${r} ${r} 0 0 0 ${point(b)}L${point(b,true)}A${r} ${r} 0 0 1 ${point(a,true)}Z`;
    top.setAttribute('d',face(0,edgeAngle));
    outer.setAttribute('d',face(edgeAngle,theta));
    seam.setAttribute('d',`M155 239H159A${r} ${r} 0 ${theta>Math.PI?1:0} 0 ${point(theta)}`);
    end.setAttribute('d',`M${point(theta)}L${point(theta,true)}`);
    const stripe=theta*.9;
    band.setAttribute('d',`M${point(stripe)}L${point(stripe,true)}`);
  };
}

function servingTray(mount) {
  const get = mount(
    shadow(181,274,138,14) +
    group('tray',
      oval(180,245,143,24,edge) +
      box(38,224,284,24,10,edge) +
      oval(180,225,145,28,oak) + oval(180,223,129,21,'#b57c4e') +
      oval(180,225,127,20,'#e4b87d') +
      oval(122,229,63,10,'#c99461') +
      line('M88 160C39 150 45 207 91 200',cream,15) +
      path('M78 146H173L166 217Q124 239 85 217Z',green) +
      line('M91 159L97 208','#cae4c9',6) +
      oval(125,146,48,12,cream) + oval(125,147,41,8,'#75472f') +
      path('M123 148C103 141 122 139 125 144C143 137 146 144 123 148Z','#f2dbb7') +
      oval(231,225,52,10,'#c89557') +
      path('M234 161Q248 141 273 155Q266 172 234 161Z',deep) +
      line('M232 170L226 147','#764d30',6) +
      oval(233,194,42,35,clay) +
      path('M226 164Q181 152 190 127Q222 127 226 164Z',green) +
      line('M203 190Q205 178 216 176','#ffd4a1',6) +
      line('M59 241Q169 267 300 241','#ffdf9e',5)
    )
  );
  const tray=get('tray');
  return t => move(tray,0,-105*t);
}

function bucket(mount) {
  const get = mount(
    shadow(181,275,104,14) +
    oval(180,271,68,9,ink,'data-part="base" opacity=".18"') +
    group('pail',
      path('M83 113H277L251 213Q242 237 182 237Q115 237 110 211Z',deep) +
      path('M85 109H276L251 213Q176 245 110 210Z',green) +
      path('M98 123L115 128L136 213L120 207Z','#c4e4c8') +
      path('M269 125L252 131L230 218L249 212Z','#558b7b') +
      oval(180,111,101,23,deep) +
      oval(180,106,101,22,'#9fc9b3') +
      oval(180,106,90,15,ink) +
      oval(180,111,80,9,'#71a99e') +
      line('M121 111Q150 105 186 108','#bde5d5',4) +
      line('M113 196Q177 223 248 196','#c5e1be',5) +
      line('M91 143C65 2 294 2 269 143',ink,11) +
      line('M90 142C64 1 293 1 268 142','#a4b6ae',6) +
      box(138,24,84,25,12,edge) + box(139,22,82,21,11,oak) +
      line('M151 28H202','#ffedc9',4) +
      repeat([91,269],x=>dot(x,141,14,deep)+dot(x,141,8,clay)+dot(x-2,139,3,cream))
    )
  );
  const pail=get('pail'), base=get('base');
  return t => {
    pail.setAttribute('transform',`translate(${28+11*t} ${68*t}) scale(.82)`);
    base.setAttribute('opacity',.035+.18*t);
  };
}

const scenes = {
  'goblet-squat': chair, 'glute-bridge': bridge, 'calf-raise': sneaker,
  'bodyweight-good-mornings': cabinet, 'wall-push-up': cart, 'prone-w-raise': hanger,
  'cat-cow': cat, 'knee-push-up': chest, crunches: mat,
  'dumbbell-floor-press': servingTray, 'sumo-squat': bucket
};

export function createScene(svg, id) {
  const prefix='move-lower-'+(++serial)+'-';
  function mount(art) {
    const used = Object.keys(paints).filter(key => art.includes('url(#'+key+')'));
    const defs = repeat(used, key => {
      const [a,b,c] = paints[key];
      return `<linearGradient id="${prefix+key}" x1="0" y1="0" x2=".35" y2="1"><stop stop-color="${a}"/><stop offset=".52" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
    });
    svg.innerHTML = `<defs>${defs}</defs><g stroke-linecap="round" stroke-linejoin="round">${art.replaceAll('url(#','url(#'+prefix)}</g>`;
    return name => svg.querySelector(`[data-part="${name}"]`);
  }
  const draw=scenes[id](mount);
  const render=phase=>draw(.5-.5*Math.cos(2*Math.PI*phase));
  render(0);
  return render;
}
