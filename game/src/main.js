'use strict';
/* The Cartographer's Drift — an original space exploration game.
   Fly the survey ship Meridian Lark across the Veyra Reach, scan seven
   uncharted worlds, log every discovery, watch fuel and hull, and bring
   the finished chart home to the beacon. All art and sound are drawn and
   synthesized in code; the game runs offline from static files. */
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
const W=880,H=800,TAU=Math.PI*2;
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let seed=987654321; const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};

/* ---------- the seven worlds of the Veyra Reach ---------- */
const WORLDS=[
 {name:'Emberfall', kind:'VOLCANIC WORLD', x:150,y:150,r:46,c1:'#ffb347',c2:'#c33d12',c3:'#5e1503',ring:0,
  find:'Rivers of glass run between black basalt plains. The ground ticks as it cools, like a clock winding down.',
  gain:'+18 science · thermal vents charted', sci:18},
 {name:'Sereine', kind:'OCEAN WORLD', x:430,y:110,r:52,c1:'#9fe8ff',c2:'#1e7fc4',c3:'#073a6e',ring:0,
  find:'One unbroken ocean under pearl cloud. Something vast and slow turns beneath the surface, following the ship.',
  gain:'+22 science · deep-current map drawn', sci:22},
 {name:'Vesperine', kind:'RINGED GIANT', x:715,y:175,r:58,c1:'#ffe3b3',c2:'#d99a4e',c3:'#7a4a17',ring:1,
  find:'Amber bands roll for a thousand years without breaking. Ice shepherd moons comb the rings into bright lanes.',
  gain:'+26 science · ring lanes surveyed', sci:26},
 {name:'Thistledown', kind:'GARDEN WORLD', x:205,y:430,r:50,c1:'#c9f7b0',c2:'#3fae5a',c3:'#14532a',ring:0,
  find:'Forests of pale fern breathe out silver spores at dusk. The whole continent glows faintly, and smells of rain.',
  gain:'+24 science · spore samples sealed', sci:24},
 {name:'Kargath Minor', kind:'DESERT WORLD', x:520,y:395,r:44,c1:'#ffd9a0',c2:'#d97b2f',c3:'#6e3410',ring:0,
  find:'Dunes taller than cathedrals, and half-buried arches of red stone. Whoever built them left no other trace.',
  gain:'+20 science · ruin arches recorded', sci:20},
 {name:'The Widow', kind:'ICE WORLD', x:745,y:520,r:48,c1:'#ffffff',c2:'#a8d4f0',c3:'#3d6e9e',ring:0,
  find:'A frozen sea under cracked white ice. Far below, a warm dark ocean moves — and something in it is awake.',
  gain:'+28 science · sub-ice ocean confirmed', sci:28},
 {name:'Aurora Prime', kind:'STORM WORLD', x:330,y:665,r:54,c1:'#e6c9ff',c2:'#8b4fd8',c3:'#3a1470',ring:1,
  find:'Violet auroras braid the poles while lightning walks the equator. The compass spins, then points politely home.',
  gain:'+30 science · aurora cycle charted', sci:30},
];
const SITES=[
 {name:'Comet Ysolde',kind:'COMET',x:610,y:300,r:16,c:'#bfeaff',find:'A blue-white comet dragging a tail of frozen gas. Scooping its tail tops up the tanks.',fuel:35,sci:6},
 {name:'Derelict Bell',kind:'DERELICT STATION',x:95,y:620,r:18,c:'#ffd76a',find:'An empty bell-shaped station, still chiming softly on solar wind. Its stores are yours now.',fuel:25,sci:10},
 {name:'Nebula Veil',kind:'GAS NEBULA',x:640,y:655,r:60,c:'#ff9ad5',find:'Rose and teal gas, lit from inside by newborn stars. The scoop drinks deep here.',fuel:45,sci:8},
];
const BEACON={x:440,y:742,r:14,name:'Home Beacon'};

/* stars, nebula wisps and asteroids (fixed seed: same sky every voyage) */
const STARS=[];for(let i=0;i<340;i++)STARS.push({x:rnd()*W,y:rnd()*H,r:rnd()*1.7+.4,tw:rnd()*TAU,c:['#ffffff','#cfe4ff','#ffe9b0','#ffc9d9'][i%4]});
const WISPS=[];for(let i=0;i<14;i++)WISPS.push({x:rnd()*W,y:rnd()*H,r:90+rnd()*190,c:['rgba(70,40,160,','rgba(20,90,140,','rgba(160,40,110,','rgba(20,120,110,'][i%4],a:.05+rnd()*.07});
const ROCKS=[];for(let i=0;i<26;i++){const a=rnd()*TAU,d=120+rnd()*260;ROCKS.push({x:440+Math.cos(a)*d*1.25,y:400+Math.sin(a)*d*.85,r:6+rnd()*13,rot:rnd()*TAU,vr:(rnd()-.5)*.01,pts:Array.from({length:8},()=>.65+rnd()*.55)});}

/* ---------- state ---------- */
let S;
function reset(){S={mode:'title',t:0,ship:{x:440,y:700,vx:0,vy:0,ang:-Math.PI/2},course:null,
 fuel:100,hull:100,sci:0,charted:new Set(),visited:new Set(),log:[],card:null,near:null,scanFx:0,msg:'',won:false,lost:false,shake:0};
 addLog('DEPARTURE','Meridian Lark leaves the Home Beacon. Seven worlds to chart.');sync();}
function addLog(tag,text){S.log.unshift({tag,text});S.log=S.log.slice(0,7);renderLog();}
function renderLog(){$('log').innerHTML=S.log.map(e=>'<div class="entry"><span class="tag">'+e.tag+'</span><br>'+e.text+'</div>').join('');}
function sync(){
 $('fuelV').textContent=Math.max(0,Math.round(S.fuel));$('fuelB').style.width=clamp(S.fuel,0,100)+'%';
 $('hullV').textContent=Math.max(0,Math.round(S.hull));$('hullB').style.width=clamp(S.hull,0,100)+'%';
 $('sciV').textContent=S.sci;$('sciB').style.width=clamp(S.sci/1.8,0,100)+'%';
 $('chartV').textContent=S.charted.size+' / 7';$('chartB').style.width=(S.charted.size/7*100)+'%';
 const n=S.near;
 $('near').innerHTML=S.won?'<b>Chart complete.</b> The Veyra Reach has names now, because you went and looked.'
  :S.lost?'<b>The Lark drifts silent.</b> Press R to fly the survey again.'
  :n?('In scanner range: <b>'+n.name+'</b> — '+n.kind.toLowerCase()+'. Press <b>E</b> to '+(n.r>30?'scan and land.':'investigate.'))
  :(S.charted.size===7?'All seven worlds charted. <b>Return to the Home Beacon</b> at the bottom of the chart.':'No world in scanner range. Follow a dashed course line.');
 $('scanBtn').disabled=!n||S.mode!=='play';
}

/* ---------- synthesized sound ---------- */
let AC=null,muted=false;
function tone(f,d,type,g,slide){if(muted)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();
 const o=AC.createOscillator(),v=AC.createGain();o.type=type||'sine';o.frequency.value=f;
 if(slide)o.frequency.exponentialRampToValueAtTime(slide,AC.currentTime+d);
 v.gain.setValueAtTime(g||.06,AC.currentTime);v.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);
 o.connect(v).connect(AC.destination);o.start();o.stop(AC.currentTime+d);}catch(e){}}
const sfx={scan(){tone(660,.35,'sine',.05,1320);setTimeout(()=>tone(990,.4,'sine',.05,1560),140);},
 found(){[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.5,'triangle',.07),i*130));},
 hit(){tone(90,.3,'sawtooth',.08,45);},scoop(){tone(300,.5,'sine',.05,700);}};

/* ---------- actions ---------- */
function nearest(){let best=null,bd=1e9;
 for(const w of WORLDS.concat(SITES)){const d=dist(S.ship,w)-w.r;if(d<bd){bd=d;best=w;}}
 return bd<85?best:null;}
function scan(){const n=S.near;if(!n||S.mode!=='play')return;
 S.scanFx=1;sfx.scan();
 const first=!S.visited.has(n.name);S.visited.add(n.name);
 let gain=n.gain||'';
 if(WORLDS.includes(n)){if(first){S.charted.add(n.name);S.sci+=n.sci;}else gain='Already charted. The view is still worth the stop.';}
 else{if(first){S.sci+=n.sci||0;S.fuel=clamp(S.fuel+(n.fuel||0),0,100);
   gain='+'+(n.sci||0)+' science · +'+(n.fuel||0)+' fuel scooped';sfx.scoop();}
  else{S.fuel=clamp(S.fuel+12,0,100);gain='+12 fuel scooped';sfx.scoop();}}
 if(first){addLog(n.kind,'<b>'+n.name+'</b> — '+n.find);sfx.found();}
 showCard(n.name,n.kind+(WORLDS.includes(n)?' · WORLD '+S.charted.size+' OF 7 CHARTED':''),n.find,gain);sync();}
function showCard(t,s,p,g){S.card={t,s,p,g};$('cardT').textContent=t;$('cardS').textContent=s;$('cardP').textContent=p;$('cardG').textContent=g;$('card').style.display='block';}
function hideCard(){S.card=null;$('card').style.display='none';}
function scoop(){const n=S.near;if(n&&SITES.includes(n)){scan();return;}
 if(S.fuel>92){S.msg='Tanks already full.';return;}
 S.fuel=clamp(S.fuel+4,0,100);sfx.scoop();S.msg='Scooping trace gas… +4 fuel';sync();}

/* ---------- input ---------- */
const keys={};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;
 if(e.key==='Enter'&&S.mode==='title')start();
 if((e.key.toLowerCase()==='e')){if(S.card)hideCard();else scan();}
 if(e.key.toLowerCase()==='m')muted=!muted;
 if(e.key.toLowerCase()==='r'){reset();start();}
 if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
cv.addEventListener('click',e=>{const r=cv.getBoundingClientRect();
 const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
 if(S.mode==='title'){start();return;} if(S.card){hideCard();return;}
 S.course={x,y};tone(880,.12,'sine',.04);});
$('scanBtn').onclick=()=>S.card?hideCard():scan();
$('refuelBtn').onclick=scoop;
$('soundBtn').onclick=()=>{muted=!muted;$('soundBtn').textContent=muted?'♪ MUTED':'♪ SOUND';};
function start(){S.mode='play';$('title').style.display='none';sync();}

/* ---------- simulation ---------- */
function step(){if(S.frozen){draw();requestAnimationFrame(step);return;}S.t+=1/60;const sh=S.ship;
 if(S.mode==='play'&&!S.card&&!S.won&&!S.lost){
  let ax=0,ay=0;const boost=keys['shift']?1.9:1;
  if(keys['w']||keys['arrowup'])ay-=1;if(keys['s']||keys['arrowdown'])ay+=1;
  if(keys['a']||keys['arrowleft'])ax-=1;if(keys['d']||keys['arrowright'])ax+=1;
  if((ax||ay)&&S.fuel>0){const m=Math.hypot(ax,ay);sh.vx+=ax/m*.14*boost;sh.vy+=ay/m*.14*boost;S.fuel-=.045*boost;S.course=null;}
  else if(S.course&&S.fuel>0){const dx=S.course.x-sh.x,dy=S.course.y-sh.y,d=Math.hypot(dx,dy);
   if(d<14)S.course=null;else{sh.vx+=dx/d*.11;sh.vy+=dy/d*.11;S.fuel-=.035;}}
  if(keys[' ']){sh.vx*=.9;sh.vy*=.9;}
  sh.vx*=.985;sh.vy*=.985;sh.x=clamp(sh.x+sh.vx,24,W-24);sh.y=clamp(sh.y+sh.vy,24,H-24);
  if(Math.hypot(sh.vx,sh.vy)>.25)sh.ang=Math.atan2(sh.vy,sh.vx);
  for(const r of ROCKS){r.rot+=r.vr;
   if(dist(sh,r)<r.r+13&&S.t%1<.02){S.hull-=4;S.shake=6;sfx.hit();sh.vx*=-.5;sh.vy*=-.5;
    if(!S.lastHit||S.t-S.lastHit>4){S.lastHit=S.t;addLog('HAZARD','Asteroid strike! Hull at '+Math.max(0,Math.round(S.hull))+'%.');}}}
  S.near=nearest();
  if(S.charted.size===7&&dist(sh,BEACON)<46){S.won=true;sfx.found();
   addLog('CHART COMPLETE','Seven worlds named and mapped. Science total: '+S.sci+'. The Reach is yours, cartographer.');
   showCard('The Chart Is Complete','ALL 7 WORLDS CHARTED · '+S.sci+' SCIENCE',
    'Emberfall to Aurora Prime, every world in the Veyra Reach now carries a name, a coastline and a warning for the next ship. The Meridian Lark comes home with '+Math.round(S.fuel)+' fuel to spare.',
    '★ Survey complete — press R to fly it again');}
  if(S.hull<=0||(S.fuel<=0&&Math.hypot(sh.vx,sh.vy)<.05)){S.lost=true;
   addLog('SIGNAL LOST',S.hull<=0?'The hull gave out among the rocks.':'Out of fuel, drifting between the stars.');}
  if(S.t%0.25<.02)sync();
 }
 if(S.scanFx>0)S.scanFx-=.012; if(S.shake>0)S.shake*=.88;
 draw();requestAnimationFrame(step);}

/* ---------- painting ---------- */
function planet(w){const{x,y,r}=w;
 ctx.save();ctx.shadowColor=w.c2;ctx.shadowBlur=34;
 let g=ctx.createRadialGradient(x-r*.45,y-r*.5,r*.1,x,y,r);
 g.addColorStop(0,w.c1);g.addColorStop(.55,w.c2);g.addColorStop(1,w.c3);
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.restore();
 ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.clip();
 ctx.globalAlpha=.28;ctx.fillStyle='#ffffff';
 for(let i=0;i<5;i++){ctx.beginPath();ctx.ellipse(x-r*.5+i*r*.26,y-r*.55+((i*37)%60)/60*r*1.1,r*.34,r*.1,-.25,0,TAU);ctx.fill();}
 ctx.globalAlpha=.35;ctx.fillStyle=w.c3;
 for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(x-r*.6+((i*53)%100)/100*r*1.2,y-r*.5+((i*71)%100)/100*r,r*(.09+((i*29)%10)/90),0,TAU);ctx.fill();}
 let sh=ctx.createLinearGradient(x-r,y,x+r,y);sh.addColorStop(.55,'rgba(0,0,20,0)');sh.addColorStop(1,'rgba(0,0,25,.55)');
 ctx.globalAlpha=1;ctx.fillStyle=sh;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
 if(w.ring){ctx.save();ctx.translate(x,y);ctx.rotate(-.32);
  for(let i=0;i<3;i++){ctx.strokeStyle=['rgba(255,225,170,.85)','rgba(230,190,130,.55)','rgba(255,240,210,.35)'][i];
   ctx.lineWidth=5-i;ctx.beginPath();ctx.ellipse(0,0,r*(1.45+i*.22),r*(.42+i*.07),0,0,TAU);ctx.stroke();}
  ctx.restore();}
 const done=S.charted.has(w.name);
 ctx.font='bold 16px Georgia';ctx.textAlign='center';
 ctx.fillStyle='rgba(0,0,10,.65)';const tw=ctx.measureText(w.name).width+18;
 ctx.beginPath();ctx.roundRect(x-tw/2,y+r+8,tw,24,8);ctx.fill();
 ctx.fillStyle=done?'#7ee2a8':'#ffe9b0';ctx.fillText((done?'✓ ':'')+w.name,x,y+r+25);
 ctx.font='10px Verdana';ctx.fillStyle='#9db8e8';ctx.fillText(w.kind,x,y+r+42);}
function site(s){ctx.save();ctx.translate(s.x,s.y);
 if(s.kind==='GAS NEBULA'){for(let i=0;i<7;i++){const g=ctx.createRadialGradient((i-3)*16,(i%3-1)*20,2,(i-3)*16,(i%3-1)*20,58);
   g.addColorStop(0,i%2?'rgba(255,154,213,.5)':'rgba(110,230,220,.45)');g.addColorStop(1,'rgba(0,0,0,0)');
   ctx.fillStyle=g;ctx.beginPath();ctx.arc((i-3)*16,(i%3-1)*20,58,0,TAU);ctx.fill();}}
 else if(s.kind==='COMET'){ctx.strokeStyle='rgba(160,225,255,.75)';ctx.lineWidth=7;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-95,-52);ctx.stroke();
  ctx.strokeStyle='rgba(220,245,255,.5)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-120,-38);ctx.stroke();
  let g=ctx.createRadialGradient(-4,-4,1,0,0,17);g.addColorStop(0,'#fff');g.addColorStop(1,'#5fb6e8');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,15,0,TAU);ctx.fill();}
 else{ctx.strokeStyle='#ffd76a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,17,Math.PI*.15,Math.PI*.85);ctx.stroke();
  ctx.beginPath();ctx.moveTo(-17,4);ctx.lineTo(17,4);ctx.stroke();
  ctx.fillStyle='#ffe9b0';ctx.beginPath();ctx.arc(0,-8,5,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(255,215,106,.6)';ctx.beginPath();ctx.arc(0,0,26+Math.sin(S.t*2.4)*3,0,TAU);ctx.stroke();}
 ctx.restore();
 ctx.font='bold 13px Georgia';ctx.textAlign='center';ctx.fillStyle='rgba(0,0,10,.6)';
 const tw=ctx.measureText(s.name).width+14;ctx.beginPath();ctx.roundRect(s.x-tw/2,s.y+s.r+22,tw,21,7);ctx.fill();
 ctx.fillStyle='#bfeaff';ctx.fillText(s.name,s.x,s.y+s.r+37);}
function ship(){const sh=S.ship;ctx.save();ctx.translate(sh.x,sh.y);ctx.rotate(sh.ang);
 const sp=Math.hypot(sh.vx,sh.vy);
 if(sp>.3||S.mode!=='play'){const fl=16+Math.sin(S.t*22)*5+sp*7;
  let g=ctx.createLinearGradient(-14,0,-14-fl,0);g.addColorStop(0,'rgba(255,220,150,.95)');g.addColorStop(.5,'rgba(255,140,50,.8)');g.addColorStop(1,'rgba(255,80,30,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-13,-6);ctx.lineTo(-14-fl,0);ctx.lineTo(-13,6);ctx.closePath();ctx.fill();}
 ctx.fillStyle='#dfe9f7';ctx.strokeStyle='#5b7bb3';ctx.lineWidth=1.6;
 ctx.beginPath();ctx.moveTo(26,0);ctx.quadraticCurveTo(10,-11,-14,-8);ctx.lineTo(-18,0);ctx.lineTo(-14,8);ctx.quadraticCurveTo(10,11,26,0);ctx.fill();ctx.stroke();
 ctx.fillStyle='#2c4d96';ctx.beginPath();ctx.moveTo(-4,-7);ctx.lineTo(-20,-24);ctx.lineTo(-9,-5);ctx.closePath();ctx.fill();
 ctx.beginPath();ctx.moveTo(-4,7);ctx.lineTo(-20,24);ctx.lineTo(-9,5);ctx.closePath();ctx.fill();
 ctx.fillStyle='#ffb347';ctx.fillRect(-16,-3,7,6);
 let g=ctx.createRadialGradient(9,-3,1,11,0,8);g.addColorStop(0,'#dff6ff');g.addColorStop(1,'#2e7fc4');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(11,0,6.5,0,TAU);ctx.fill();ctx.stroke();
 ctx.restore();
 ctx.font='bold 12px Georgia';ctx.textAlign='center';ctx.fillStyle='#ffffff';
 ctx.shadowColor='#000';ctx.shadowBlur=5;ctx.fillText('Meridian Lark',sh.x,sh.y-32);ctx.shadowBlur=0;}
function draw(){ctx.save();
 if(S.shake>.4)ctx.translate((Math.random()-.5)*S.shake,(Math.random()-.5)*S.shake);
 let bg=ctx.createRadialGradient(440,380,80,440,400,760);
 bg.addColorStop(0,'#101a42');bg.addColorStop(.55,'#081026');bg.addColorStop(1,'#03050f');
 ctx.fillStyle=bg;ctx.fillRect(-10,-10,W+20,H+20);
 for(const w of WISPS){const g=ctx.createRadialGradient(w.x,w.y,4,w.x,w.y,w.r);
  g.addColorStop(0,w.c+w.a+')');g.addColorStop(1,w.c+'0)');ctx.fillStyle=g;
  ctx.beginPath();ctx.arc(w.x,w.y,w.r,0,TAU);ctx.fill();}
 for(const s of STARS){ctx.globalAlpha=.55+.45*Math.sin(S.t*2+s.tw);ctx.fillStyle=s.c;
  ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,TAU);ctx.fill();}
 ctx.globalAlpha=1;
 /* orbit rings + dashed courses to uncharted worlds */
 ctx.strokeStyle='rgba(120,160,230,.16)';ctx.lineWidth=1;
 for(const r of[150,255,365]){ctx.beginPath();ctx.ellipse(440,400,r*1.18,r*.92,0,0,TAU);ctx.stroke();}
 ctx.setLineDash([5,8]);ctx.strokeStyle='rgba(255,215,106,.4)';ctx.lineWidth=1.6;
 for(const w of WORLDS)if(!S.charted.has(w.name)){ctx.beginPath();ctx.moveTo(S.ship.x,S.ship.y);ctx.lineTo(w.x,w.y);ctx.stroke();}
 ctx.setLineDash([]);
 if(S.course){ctx.strokeStyle='#ffd76a';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(S.course.x,S.course.y,10+Math.sin(S.t*5)*2,0,TAU);ctx.stroke();
  ctx.beginPath();ctx.moveTo(S.course.x-16,S.course.y);ctx.lineTo(S.course.x+16,S.course.y);
  ctx.moveTo(S.course.x,S.course.y-16);ctx.lineTo(S.course.x,S.course.y+16);ctx.stroke();}
 for(const r of ROCKS){ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.rot);
  ctx.fillStyle='#6b5a4a';ctx.strokeStyle='#a68a6d';ctx.lineWidth=1.4;ctx.beginPath();
  r.pts.forEach((p,i)=>{const a=i/8*TAU;i?ctx.lineTo(Math.cos(a)*r.r*p,Math.sin(a)*r.r*p):ctx.moveTo(Math.cos(a)*r.r*p,Math.sin(a)*r.r*p);});
  ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
 for(const s of SITES)site(s);
 for(const w of WORLDS)planet(w);
 /* home beacon */
 ctx.save();ctx.translate(BEACON.x,BEACON.y);
 ctx.strokeStyle='rgba(126,226,168,.8)';ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(0,0,20+Math.sin(S.t*3)*3,0,TAU);ctx.stroke();
 ctx.fillStyle='#7ee2a8';ctx.beginPath();ctx.arc(0,0,7,0,TAU);ctx.fill();
 ctx.fillStyle='#0a2e1a';ctx.beginPath();ctx.arc(0,0,3,0,TAU);ctx.fill();ctx.restore();
 ctx.font='bold 13px Georgia';ctx.textAlign='center';ctx.fillStyle='#7ee2a8';ctx.fillText('⌂ Home Beacon',BEACON.x,BEACON.y+38);
 if(S.near&&S.mode==='play'){ctx.strokeStyle='rgba(255,215,106,'+(.55+.35*Math.sin(S.t*5))+')';ctx.lineWidth=2.5;
  ctx.setLineDash([8,7]);ctx.beginPath();ctx.arc(S.near.x,S.near.y,S.near.r+20,0,TAU);ctx.stroke();ctx.setLineDash([]);}
 if(S.scanFx>0&&S.near){ctx.strokeStyle='rgba(127,212,255,'+S.scanFx+')';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(S.ship.x,S.ship.y);ctx.lineTo(S.near.x,S.near.y);ctx.stroke();
  ctx.beginPath();ctx.arc(S.near.x,S.near.y,(1-S.scanFx)*90+20,0,TAU);ctx.stroke();}
 ship();
 if(S.msg){ctx.font='bold 16px Georgia';ctx.textAlign='center';ctx.fillStyle='#ffe9b0';
  ctx.shadowColor='#000';ctx.shadowBlur=6;ctx.fillText(S.msg,440,34);ctx.shadowBlur=0;}
 ctx.restore();}

/* ---------- screenshot presets (?shot=1..4): real game states ---------- */
function preset(n){reset();start();S.frozen=true;
 const go=(x,y,ang)=>{S.ship.x=x;S.ship.y=y;S.ship.vx=1.1;S.ship.vy=-.35;S.ship.ang=ang;};
 const chart=(i)=>{const w=WORLDS[i];S.charted.add(w.name);S.visited.add(w.name);S.sci+=w.sci;
  addLog(w.kind,'<b>'+w.name+'</b> — '+w.find);};
 if(n===1){chart(0);chart(1);chart(3);S.fuel=74;S.hull=92;go(612,252,-.5);S.near=WORLDS[2];S.course={x:715,y:175};}
 if(n===2){chart(0);chart(1);chart(2);chart(3);S.fuel=61;S.hull=88;go(668,452,-.7);S.near=WORLDS[5];
  const w=WORLDS[5];S.charted.add(w.name);S.visited.add(w.name);S.sci+=w.sci;
  addLog(w.kind,'<b>'+w.name+'</b> — '+w.find);
  showCard(w.name,w.kind+' · WORLD 5 OF 7 CHARTED',w.find,w.gain);}
 if(n===3){chart(0);chart(1);S.fuel=83;S.hull=96;go(548,338,-.45);S.near=SITES[0];S.scanFx=.75;
  addLog('COMET','<b>Comet Ysolde</b> — '+SITES[0].find);}
 if(n===4){[0,1,2,3,4,5,6].forEach(chart);S.fuel=38;S.hull=81;go(440,712,-Math.PI/2);S.won=true;
  addLog('CHART COMPLETE','Seven worlds named and mapped. Science total: '+S.sci+'. The Reach is yours, cartographer.');
  showCard('The Chart Is Complete','ALL 7 WORLDS CHARTED · '+S.sci+' SCIENCE',
   'Emberfall to Aurora Prime, every world in the Veyra Reach now carries a name, a coastline and a warning for the next ship. The Meridian Lark comes home with 38 fuel to spare.',
   '★ Survey complete — press R to fly it again');}
 sync();draw();}
reset();
const shot=new URLSearchParams(location.search).get('shot');
if(shot)preset(+shot);else $('title').style.display='block';
requestAnimationFrame(step);
