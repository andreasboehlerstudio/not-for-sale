import * as T from './vendor/three.module.min.js';
import {buildMuseum,centres,entry,names} from './museum.js';
import {createWalk} from './walk.js';
import {createHands} from './hands.js';
import {printModels} from './press.js';
import {animateVisitors} from './motion.js';
import {human} from './people.js';
import {text,shadow} from './studio.js';
import {createSale} from './sale.js';
import {createEstate} from './estate.js';
import {createFeast} from './feast.js';
import {enableSound,sound} from './audio.js';
import {makeCertificate} from './certificate.js';

const $=id=>document.getElementById(id);
const write=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value};
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const view=$('view'),card=$('card');
const key='not-for-sale:v3';
const announcements=[
 'The museum is committed to accessibility. Admission is €42.',
 'Artists are kindly requested to use the service entrance.',
 'We thank our anonymous sponsor, named on all fourteen walls.',
 'Please refrain from touching the artwork. The artist is available for touching.',
 'The unpaid internships are fully booked. Thank you for your generosity.'
];
let scores=[null,null,null],enabled=true,audioStarted=false;
try{
  const prev=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(prev?.scores)&&prev.scores.length===3)scores=prev.scores.map(s=>typeof s==='string'?s:null);
  enabled=prev?.enabled!==false;
}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify({scores,enabled}))}catch{}}
function silence(){if(window.speechSynthesis?.speaking)window.speechSynthesis.cancel()}
function gesture(){
  if(enabled&&!audioStarted)audioStarted=enableSound(true);
}
function announce(line){
  notice(line,4.7);
  if(!audioStarted||!enabled||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
  const voice=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('en'));
  if(!voice)return;
  const u=new SpeechSynthesisUtterance(line);
  u.lang=voice.lang;u.voice=voice;u.rate=.93;u.volume=.56;
  speechSynthesis.speak(u);
}
function soundUI(){
  $('sound').setAttribute('aria-pressed',String(enabled));
  $('sound').querySelector('span').textContent=enabled?'Sound on':'Sound off';
  $('waves').setAttribute('d',enabled?'M15 8q4 4 0 8m3-11q7 7 0 14':'M15 8l7 8m0-8-7 8');
}
$('sound').onclick=()=>{
  enabled=!enabled;audioStarted=enableSound(enabled);
  if(enabled)sound('bell');else silence();
  soundUI();save();view.focus({preventScroll:true});
};
soundUI();
async function full(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{notice('Full screen is unavailable in this browser.')}
  view.focus({preventScroll:true});
}
$('full').onclick=full;
$('full').hidden=!document.fullscreenEnabled;
let active=-1,stage='foyer',time=0,marker=null,last='',expiry=0,nextPA=17,announcement=0;
function notice(message,duration=2.2){
  expiry=time+duration;write('notice',message);$('notice').hidden=!message;
}
function hint(copy){
  write('hint',copy);$('hint').hidden=!copy;
}
function hud({label,value,detail,hint:copy,progress}){
  $('hud').hidden=false;
  for(const [id,v] of Object.entries({label,value,detail}))if(v!==undefined)write(id,v);
  const x=clamp(progress||0,0,1).toFixed(3);
  if(last!==x){$('meter').style.transform='scaleX('+x+')';last=x}
  const sell=active===0&&copy.startsWith('Sell ');
  $('reticle').classList.toggle('hot',sell);
  if(active===2&&copy==='Lift tray')copy=walk.mobile?'Hold Lift near reaching hands':'Hold E to lift near reaching hands';
  if(sell&&!walk.mobile)copy='E   /   '+copy;
  if(walk.mobile)copy=copy.replace('E  /  ','');
  hint(copy);
}
let scene,camera,renderer,museum,rig,walk,games;
const ray=new T.Raycaster(),ndc=new T.Vector2(),world=new T.Vector3(),locals=centres.map(()=>({}));
function door(x,y){
  if(x===undefined)ndc.set(0,0);
  else{
    const b=view.getBoundingClientRect();
    ndc.set((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2);
  }
  ray.setFromCamera(ndc,camera);
  return ray.intersectObjects(museum.thresholds,false)[0]?.object.userData.wing??-1;
}
function project(){
  const m=$('marker');m.hidden=!marker||active<0;
  if(m.hidden)return;
  const {x,y,z,label}=marker;
  world.set(centres[active]+x,y,z).applyMatrix4(camera.matrixWorldInverse);
  const behind=world.z>-.01,side=world.x<0?-1:1;
  world.applyMatrix4(camera.projectionMatrix);
  const w=view.clientWidth,h=view.clientHeight;
  const offset=behind?side*2:world.x;
  const pos=clamp(w*(.5+.5*offset),66,w-66);
  const top=clamp(behind?h*.48:(1-world.y)*h*.5,48,h*.82);
  m.style.left=pos+'px';m.style.top=top+'px';
  write('marker',(offset<-.91?'←  ':'')+label+(offset>.91?'  →':''));
}
function updateScores(){
  const count=scores.filter(Boolean).length;
  write('count',count===3?'Certificate ↓':count+' / 3');
  document.querySelectorAll('#record i').forEach((el,i)=>{
    el.classList.toggle('done',!!scores[i]);museum.badges[i].visible=!!scores[i];
  });
}
function api(i){
  const room=museum.rooms[i];
  return {room,mobile:walk.mobile,face:(x,z)=>walk.face(centres[i]+x,z),player:locals[i],camera,scene,renderer,text,human,sound,
    art(){const img=new Image();img.src='assets/nachlass.webp';return img},
    shadow:(...args)=>shadow(room,...args),
    block(x,z,w,d){
      const o={x:x+centres[i],z,w,d,active:true};
      museum.obstacles.push(o);return o;
    },
    tray:rig.trayState,mountTray:rig.mountTray,
    get alt(){return walk.alt},get held(){return walk.held},
    stamp(){rig.stamp();sound('paper')},
    dim(v){$('dim').classList.toggle('dark',v)},
    hands(v){rig.hide(!v)},
    hud(v){if(active===i)hud(v)},
    message(v,s){if(active===i)notice(v,s)},
    target(v){if(active===i)marker=v},
    finish(v){if(active===i)result(v)}
  };
}
function sync(){
  for(let i=0;i<3;i++){
    const p=walk.p;
    Object.assign(locals[i],p,{x:p.x-centres[i]});
    museum.rooms[i].visible=p.z>-.28||Math.abs(locals[i].x)<5;
  }
}
function controls(){
  const verb=['Sell','Die','Lift'][active]||'Enter';
  write('use',verb);write('verb',verb);
  $('stage').classList.toggle('reception',active===2);
  write('place',active<0?'':'0'+(active+1)+'   /   '+names[active]);
  $('shortcuts').hidden=active!==-1;
  write('mobileHelp',active===2?'Walk slowly':active===1?'Tap Run to sprint':'Drag to look');
  $('reticle').classList.remove('hot');
}
let welcoming=true,cursorHelpUntil=0;
function dismissGuide(){
  welcoming=false;
  $('welcome').hidden=true;
  view.removeAttribute('aria-describedby');
}
$('dismiss').onclick=()=>{
  dismissGuide();
  view.focus({preventScroll:true});
};
document.addEventListener('pointerlockchange',()=>{
  const captured=document.pointerLockElement===view;
  if(captured&&active<0)cursorHelpUntil=time+4;
  $('lookTip').hidden=captured;
  $('freeTip').hidden=!captured;
});
function hideUI(){
  dismissGuide();
  $('hud').hidden=$('reticle').hidden=$('marker').hidden=true;
  notice('');$('hint').hidden=true;
}
function close(){
  card.close();card.className='';view.focus({preventScroll:true});
}
function panel({label,title,lead,notes,buttons,exit,field=false,owned=false,help=false}){
  silence();hideUI();paintedPanel=false;
  $('instructions').hidden=!help;
  $('notes').hidden=!notes;
  $('lead').hidden=!lead;
  card.classList.toggle('owned',owned);
  write('eyebrow',label);write('heading',title);write('lead',lead);write('notes',notes);
  $('heading').classList.toggle('long',title.length>18);
  $('collector').hidden=!field;
  ['primary','secondary','tertiary'].forEach((id,j)=>{
    const el=$(id),b=buttons[j];el.hidden=!b;
    if(b){el.textContent=b[0];el.onclick=()=>{gesture();b[1]()}}
  });
  $('close').onclick=exit;
  card.oncancel=e=>{e.preventDefault();exit()};
  if(!card.open)card.showModal();
  walk.unlock();card.scrollTop=0;
  (field?$('collector'):$('primary')).focus({preventScroll:true});
}
function clean(){
  if(active>=0)games[active].stop();
  active=-1;marker=null;hideUI();controls();nextPA=time+18;
  $('stage').classList.remove('funeral');
}
function atrium(atDoor=false){
  const id=active;
  close();clean();stage='foyer';
  walk.place(atDoor&&id>=0?{x:centres[id],z:1.04,yaw:Math.PI,pitch:.012}:entry);
  sync();sound('tap');
}
const rooms=[
 ['Everything has a price. Especially dignity.',
 'Sell six things in 60 seconds, then accept the offer for the game. Aim at anything within reach. Try selling the plinth before the bronze.',
 'Start selling'],
 ['Your dealer has one suggestion for your career. Die.',
 'Choose your spot and play dead. Stay in the coffin until a red paddle goes up. Sprint to the bidder before the price crashes. Three deaths to make €850 in rent.',
 'Enter auction'],
 ['The catering budget was €48,000. The artist received €0.',
 'Walk the last canapé to the artist in red. Lift the tray past reaching hands. Lower it between groups to rest your arm. Running spills the food.',
 'Pick up tray']
];
function enter(i){
  gesture();clean();active=i;stage='briefing';controls();
  spawn(i);
  const tips=walk.mobile?['Tap Sell to stick a red dot.','Tap Die. When you see red, tap Face, then Run and move.','Hold Lift, then release.']:
    ['Click or press E to sell. Hold right click to inspect.','Press E to die and again to face the bidder. Hold Shift to sprint.','Hold E or the mouse button to lift.'];
  const cursor=walk.mobile?'':'\n\nIf the cursor disappears, just move the mouse to look around. Press Esc to bring it back.';
  panel({label:'Work 0'+(i+1)+' / 03',title:names[i],lead:rooms[i][0],notes:rooms[i][1]+'\n\n'+tips[i]+cursor,
    buttons:[[rooms[i][2],start],['Back to atrium',()=>atrium()]],exit:()=>atrium()});
}
function spawn(i){
  walk.place({x:centres[i]+(i===0?.36:0),z:i===0?-1.31:-1,yaw:0,pitch:i===0?.028:0});sync();
}
function start(){
  close();stage='playing';
  games[active].stop();spawn(active);
  games[active].start();sound('tap');walk.lock();
}
function result({won,title,text:copy,score}){
  stage='result';
  if(won||!scores[active])scores[active]=score;
  updateScores();save();
  const complete=scores.every(Boolean);
  const buttons=won?[['Back to atrium',()=>atrium()],['Play again',start]]:[['Try again',start],['Back to atrium',()=>atrium()]];
  if(complete)buttons.push(['Certificate',certificate]);
  panel({label:names[active]+'   /   '+score,title,lead:copy,
    notes:complete?'Three works performed. Your certificate is ready.':scores.filter(Boolean).length+' of 3 works performed.',
    buttons,exit:()=>atrium(),owned:active===0&&won});
}
function resume(){
  close();
  if(active>=0){stage='playing';walk.lock();$('hud').hidden=false;$('hint').hidden=false}
  else stage='foyer';
}
function pause(){
  if(card.open)return;
  if(walk.approaching)atrium();
  const inside=active>=0;
  stage='paused';
  const action=inside?names[active]:'Museum of Market Value';
  const act=walk.mobile?
    ['Tap Sell to stick a red dot.','Tap Die, then Face when the red paddle goes up.','Hold Lift to raise the tray. Let go to lower it.']:
    ['Click to sell. Hold the right mouse button to inspect.',
      'Press E to play dead. Press E again to face the red paddle.',
      'Hold the left mouse button or E to lift the tray. Let go to lower it.'];
  const rows=walk.mobile?[
    ['Look around','Swipe across the gallery with one finger.'],
    ['Walk','Drag the circle at the bottom left. Let go to stop.'],
    [inside?'Play':'Enter a room',inside?act[active]:'Tap a doorway or walk through it.'],
    ['Run or jump','Tap Run to switch running on or off. Tap ↑ to jump.'],
    ['Pause','Tap Controls at the top right.']
  ]:[
    ['Look around','Hold the left mouse button and move the mouse. If the cursor disappears, just move the mouse.'],
    ['Show cursor','Press Esc to bring the cursor back.'],
    ['Walk','Hold W to go forward or S to go back. A moves left and D moves right.'],
    [inside?'Play':'Enter a room',inside?act[active]:'Click a doorway or press 1, 2 or 3.'],
    ['Run or jump','Hold Shift while walking to run. Press Space to jump.'],
    ['Pause','Press P or click Controls at the top right.']
  ];
  const list=$('instructions');
  list.replaceChildren();
  for(const [name,detail] of rows){
    const term=document.createElement('dt'),description=document.createElement('dd');
    term.textContent=name;description.textContent=detail;list.append(term,description);
  }
  panel({label:action,title:'Controls',help:true,
    lead:inside?rooms[active][1]:'',
    buttons:inside?[['Resume',resume],['Restart',start],['Atrium',()=>atrium()]]:[['Resume',resume],['Start position',()=>atrium()],['Record',certificate]],exit:resume});
}
function certificate(){
  const complete=scores.every(Boolean);
  const back=stage==='result'?()=>atrium():resume;
  panel({label:'Visitor record',title:complete?'Certificate of Authenticity':'Three works.',
    lead:complete?'This certificate certifies its own authenticity.':'Finish a round in each room to receive a PDF record of your visit.',
    notes:names.map((n,i)=>'0'+(i+1)+'   '+n+'     /     '+(scores[i]||'Pending')).join('\n'),
    field:complete,buttons:complete?[['Download PDF',download],['Return',back]]:[['Return',back]],exit:back});
}
function download(){
  const serial='MMV / '+crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8,'0').toUpperCase();
  const date=new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});
  const blob=makeCertificate($('collector').value,scores,serial,date,'NOT FOR SALE.');
  const link=document.createElement('a');link.download='NOT FOR SALE - Certificate.pdf';
  link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);sound('paper');
}
$('collector').onkeydown=e=>{if(e.key==='Enter')download()};
$('menu').onclick=pause;$('record').onclick=certificate;
function resize(){
  paintedPanel=false;
  const w=view.clientWidth,h=Math.max(1,view.clientHeight);
  renderer.setPixelRatio(Math.min(1.7,devicePixelRatio,Math.sqrt(1850000/(w*h))));
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();rig.resize(w,h);
  const scale=Math.min(1,camera.aspect*1.63);
  museum.sign.scale.set(17.4*scale,2.59*scale,1);museum.sign.position.y=6.96-.82*(1-scale);
  walk.aim(0,true);
}
function foyer(){
  const i=door();
  const near=walk.p.z<5.2;
  const focus=walk.looking||!walk.opening||near;
  if(welcoming){
    if(walk.approaching||focus)dismissGuide();
    else{
      if($('welcome').hidden)$('welcome').hidden=false;
      return;
    }
  }
  if(walk.approaching){hint('');$('reticle').hidden=true;return}
  $('reticle').hidden=!focus;
  if(walk.looking&&(time<cursorHelpUntil||i===-1))hint('Move the mouse to look around. Press Esc to show the cursor.');
  else if(focus&&i!==-1)hint((walk.mobile?'Tap Enter for ':'Press E to enter ')+names[i]);
  else if(walk.opening)hint(walk.mobile?'Tap a doorway to enter':'Click a doorway or hold W to walk forward');
  else hint('');
  if(time>nextPA&&time>=expiry){
    announce(announcements[announcement++%announcements.length]);nextPA=time+32;
  }
}
let previous=0,paintedPanel=false;
function frame(now){
  const dt=clamp((now-previous)/1000,.001,.083);previous=now;
  if(card.open&&paintedPanel){requestAnimationFrame(frame);return}
  if(!card.open){
    time+=dt;
    if(active===2&&games[2].delivering)walk.reset();
    walk.tick(dt);sync();
    if(!card.open){
      museum.tick(time,dt,walk.p);
      if(time>=expiry)$('notice').hidden=true;
      if(active<0)foyer();
      else $('reticle').hidden=active!==0;
      for(let i=0;i<games.length;i++)if(museum.rooms[i].visible)games[i].tick(dt);
      animateVisitors(dt);
      if(!card.open&&active!==1)project();
    }
  }
  const burial=games[1].burial;
  if(active===1 && !card.open){
    walk.recline(burial.amount);
    project();
    const phase=games[1].phase;
    const verb=phase==='ready'?'Die':phase==='bid'||phase==='run'?'Face':'Wait';
    write('verb',verb);write('use',verb);
    $('stage').classList.toggle('funeral',burial.amount>.14);
  }
  rig.update(active,walk.p,card.open?0:dt,time,walk.phase,walk.alt,burial);
  renderer.render(scene,camera);rig.render(renderer);paintedPanel=card.open;
  $('loading').hidden=true;
  requestAnimationFrame(frame);
}
function boot(){
  if(!view.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})){
    write('loading','This exhibition requires WebGL 2. Open it in a browser with hardware acceleration enabled.');return;
  }
  renderer=new T.WebGLRenderer({canvas:view,antialias:true,powerPreference:'high-performance'});
  scene=new T.Scene();camera=new T.PerspectiveCamera(60,1,.038,72);
  museum=buildMuseum(scene);rig=createHands();
  walk=createWalk({view,camera,obstacles:museum.obstacles,door,enter,leave:()=>atrium(true),sound,pause,gesture,notice,full,
    blocked:()=>card.open,active:()=>active,interact:()=>games[active]?.action()});
  resize();walk.place(entry);sync();
  document.querySelectorAll('#shortcuts button').forEach((el,i)=>el.onclick=()=>{gesture();walk.approach(i)});
  games=[createSale(api(0)),createEstate(api(1)),createFeast(api(2))];
  printModels(scene);printModels(rig.scene,true);
  updateScores();controls();scene.updateMatrixWorld(true);
  new ResizeObserver(resize).observe($('stage'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden){silence();if(active>=0)pause()}});
  view.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();write('loading','Recovering the exhibition…');$('loading').hidden=false});
  view.addEventListener('webglcontextrestored',resize);
  requestAnimationFrame(frame);
}
try{boot()}catch(err){console.error(err);write('loading','The museum could not open. Reload to try again.')}
