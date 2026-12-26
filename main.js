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
import {commissions,printCanvas,printDownload} from './editions.js';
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
let prints=[null,null,null];
let scores=[null,null,null],enabled=true,audioStarted=false;
function stored(){
  try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
function mergeProgress(prev){
  let changed=false;
  for(let i=0;i<3;i++){
    const score=prev.scores?.[i],serial=prev.prints?.[i];
    if(!scores[i]&&typeof score==='string'&&score){
      scores[i]=score;changed=true;
    }
    if(!prints[i]&&typeof serial==='string'&&/^[0-9A-F]{8}$/.test(serial)){
      prints[i]=serial;changed=true;
    }
  }
  return changed;
}
const restored=stored();
mergeProgress(restored);enabled=restored.enabled!==false;
function save(){
  // Another tab can have earned a different edition since our last save.
  if(mergeProgress(stored())){updateScores();updatePrints()}
  try{localStorage.setItem(key,JSON.stringify({scores,enabled,prints}))}catch{}
}
window.addEventListener('storage',e=>{
  if(e.key!==key||!mergeProgress(stored()))return;
  updateScores();updatePrints();
  if(stage==='collection')catalogue();
});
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
  $('reticle').hidden=active!==0||copy.startsWith('Click to sell ');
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
  return ray.intersectObjects(museum.targets,false)[0]?.object.userData.wing??-1;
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
const wallLabels=['Meet the collector','Inspect Cash Flow','Inspect Tax Relief',...commissions.map(m=>'Inspect '+m.name)];
let newPrint=false,awardUntil=0,hover=-1;
function updatePrints(){
  prints.forEach((serial,i)=>museum.hang(i,serial));
  const count=prints.filter(Boolean).length;
  $('collection').querySelector('i').hidden=!count;
  $('collection').title='Private collection · '+count+' of 3 prints (C)';
}
function collect(i){
  if(prints[i]||i!==active||stage!=='playing')return;
  prints[i]=crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8,'0').toUpperCase();
  newPrint=true;
  updatePrints();save();sound('bell');
  write('award','Print unlocked  /  '+commissions[i].name);
  $('award').hidden=false;awardUntil=time+3.1;
}
function mission(i){
  $('mission').hidden=i<0;
  if(i<0)return;
  const item=commissions[i],id=prints[i];
  $('mission').classList.toggle('earned',!!id);
  write('missionLabel',(id?(newPrint?'Print unlocked':'Collected'):'Bonus print')+'   /   '+item.name);
  write('objective',id?item.line:item.task);
  $('saveReward').hidden=!id;
  $('saveReward').onclick=()=>{printDownload(i,id);sound('paper')};
}
function atWall(){
  atrium();
  // Stay in the central aisle. Pull back on narrow screens to fit the triptych.
  const distance=clamp(10.2/camera.aspect,7.65,13.55);
  walk.place({x:0,z:15.84-distance,yaw:Math.PI,pitch:Math.atan2(1.48,distance)});
  sync();
}
function guideTo(i){
  close();stage='foyer';
  walk.approach(i);
}
function catalogue(focus=-1,fromCollector=false){
  if(walk.approaching)atrium();
  const inside=active>=0;
  stage='collection';gesture();
  const count=prints.filter(Boolean).length;
  const labels=['01   /   Sold.','02   /   Estate Sale','03   /   Feed the Artist'];
  const shelf=$('editions');
  shelf.replaceChildren();
  commissions.forEach(({name,task},i)=>{
    const row=document.createElement('article');
    const serial=prints[i],proof=printCanvas(i,serial,420);
    proof.setAttribute('aria-label',name+' exhibition print');
    const info=document.createElement('div'),index=document.createElement('span');
    const heading=document.createElement('h2'),description=document.createElement('p');
    index.textContent=labels[i];heading.textContent=name;description.textContent=task;
    info.append(index,heading,description);
    row.append(proof,info);
    row.classList.toggle('selected',focus===i);
    const action=document.createElement('button');
    if(serial){
      action.className='savePrint';action.textContent='Save print ↓';
      action.onclick=()=>{printDownload(i,serial);sound('paper')};
      action.title='PNG · 2400 × 3200 · '+serial;
    }else if(!inside){
      action.textContent='Enter room 0'+(i+1)+' →';
      action.onclick=()=>guideTo(i);
    }else{
      action.disabled=true;action.textContent=i===active?'In this room':'On reserve';
    }
    info.append(action);shelf.append(row);
  });
  const welcome=count===3?'All three prints are yours. The museum will deny this.':
    'Complete each commission to hang a print in the atrium and keep your own numbered copy.';
  panel({label:(fromCollector?'The collector':'Collection')+'    /    '+count+' of 3 prints',
    title:'Private collection.',shelf:true,
    lead:fromCollector?'“You look like someone who can afford to work for free. I have three commissions for you.”':welcome,
    buttons:inside?[['Resume',resume]]:[['See the wall',atWall],['Back to gallery',resume]],exit:resume});
  if(focus>=0)shelf.children[focus].querySelector('button').focus();
}
function visit(code){
  if(code===3||code>=6){catalogue(code-6,code===3);return}
  const left=code===4,i=left?0:2;
  gesture();stage='label';sound('tap');
  panel({label:'Private loan    /    '+(left?'01':'02'),title:left?'Cash Flow':'Tax Relief',
    lead:left?'The money goes round in circles. Occasionally it passes an artist.':
      'Four perfectly balanced deductions. Please do not alert the authorities.',
    notes:left?'The buyer in Sold. wants everything. The door behind you is still yours.':
      'Collectors can smell a free lunch. In Feed the Artist, keep the tray high until their hands drop.',
    buttons:[['Enter '+names[i],()=>guideTo(i)],['View collection',()=>catalogue(i)]],exit:resume});
}
$('collection').onclick=()=>catalogue();
document.addEventListener('keydown',e=>{
  if(e.code==='KeyC'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!card.open&&walk){
    e.preventDefault();catalogue();
  }
});
function clearPlacard(){
  hover=-1;$('placard').hidden=true;view.classList.remove('door');
}
view.addEventListener('pointermove',e=>{
  if(active>=0||card.open||e.buttons||walk?.looking||walk?.approaching||e.pointerType!=='mouse'||!museum)return;
  hover=door(e.clientX,e.clientY);
  view.classList.toggle('door',hover>=0);
  const el=$('placard');
  el.hidden=hover<3;
  if(el.hidden)return;
  write('placard',wallLabels[hover-3]+'  ↗');
  const box=view.getBoundingClientRect();
  el.style.left=clamp(e.clientX-box.left+16,4,box.width-el.offsetWidth-5)+'px';
  el.style.top=clamp(e.clientY-box.top-40,4,box.height-el.offsetHeight-5)+'px';
});
view.addEventListener('pointerleave',clearPlacard);
view.addEventListener('pointerdown',clearPlacard);
document.addEventListener('keydown',clearPlacard);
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
    collect(){collect(i)},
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
  dismissGuide();clearPlacard();$('award').hidden=true;
  $('hud').hidden=$('reticle').hidden=$('marker').hidden=true;
  notice('');$('hint').hidden=true;
}
function close(){
  card.close();card.className='';view.focus({preventScroll:true});
}
function panel({label,title,lead,notes,buttons,exit,field=false,owned=false,help=false,shelf=false,bonus=-1}){
  silence();hideUI();paintedPanel=false;
  card.classList.toggle('catalogue',shelf);
  $('editions').hidden=!shelf;
  mission(bonus);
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
  active=-1;marker=null;newPrint=false;hideUI();controls();nextPA=time+18;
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
 'Sell six things in 60 seconds. Then sell the entire game or walk out to keep it public. Try selling the plinth before the bronze.',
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
  panel({bonus:i,label:'Work 0'+(i+1)+' / 03',title:names[i],lead:rooms[i][0],notes:rooms[i][1]+'\n\n'+tips[i]+cursor,
    buttons:[[rooms[i][2],start],['Back to atrium',()=>atrium()]],exit:()=>atrium()});
}
function spawn(i){
  walk.place({x:centres[i]+(i===0?.36:0),z:i===0?-1.31:-1,yaw:0,pitch:i===0?.028:0});sync();
}
function start(){
  close();stage='playing';newPrint=false;
  games[active].stop();spawn(active);
  games[active].start();sound('tap');walk.lock();
}
function result({won,title,text:copy,score,refused=false}){
  if(refused)collect(0);
  stage='result';
  if(won||!scores[active])scores[active]=score;
  updateScores();save();
  const complete=scores.every(Boolean);
  const buttons=won?[['Back to atrium',()=>atrium()],['Play again',start]]:[['Try again',start],['Back to atrium',()=>atrium()]];
  if(complete)buttons.push(['Certificate',certificate]);
  panel({bonus:active,label:names[active]+'   /   '+score,title,lead:copy,
    notes:complete?'Three works performed. Your certificate is ready.':scores.filter(Boolean).length+' of 3 works performed.',
    buttons,exit:()=>atrium(),owned:active===0&&won&&!refused});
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
    ['Collection','Tap the arch at the top to find bonus prints.'],
    ['Pause','Tap Controls at the top right.']
  ]:[
    ['Look around','Hold the left mouse button and move the mouse. If the cursor disappears, just move the mouse.'],
    ['Show cursor','Press Esc to bring the cursor back.'],
    ['Walk','Hold W to go forward or S to go back. A moves left and D moves right.'],
    [inside?'Play':'Enter a room',inside?act[active]:'Click a doorway or press 1, 2 or 3.'],
    ['Run or jump','Hold Shift while walking to run. Press Space to jump.'],
    ['Collection','Press C to see the three bonus commissions.'],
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
  write('verb',i>=3?'View':'Enter');write('use',i>=3?'View':'Enter');
  if(walk.looking&&(time<cursorHelpUntil||i===-1))hint('Move the mouse to look around. Press Esc to show the cursor.');
  else if(i>=3)hint((walk.mobile?'Tap View to ':'Press E to ')+wallLabels[i-3].replace(/^./,ch=>ch.toLowerCase()));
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
      if(time>=awardUntil)$('award').hidden=true;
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
  walk=createWalk({view,camera,obstacles:museum.obstacles,door,visit,enter,leave:()=>{
      if(active===0&&games[0].exitOffer())return;
      atrium(true);
    },sound,pause,gesture,notice,full,
    blocked:()=>card.open,active:()=>active,interact:(x,y,source)=>games[active]?.action(x,y,source)});
  resize();walk.place(entry);sync();
  document.querySelectorAll('#shortcuts button').forEach((el,i)=>el.onclick=()=>{gesture();walk.approach(i)});
  games=[createSale(api(0)),createEstate(api(1)),createFeast(api(2))];
  printModels(scene);printModels(rig.scene,true);
  updateScores();updatePrints();controls();scene.updateMatrixWorld(true);
  new ResizeObserver(resize).observe($('stage'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden){silence();if(active>=0)pause()}});
  view.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();write('loading','Recovering the exhibition…');$('loading').hidden=false});
  view.addEventListener('webglcontextrestored',resize);
  requestAnimationFrame(frame);
}
try{boot()}catch(err){console.error(err);write('loading','The museum could not open. Reload to try again.')}
