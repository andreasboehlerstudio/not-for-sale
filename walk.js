import {centres,entry} from './museum.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const PI=Math.PI;
export function createWalk({view,camera,obstacles,sound,door,visit,enter,leave,interact,pause,full,blocked,active,gesture,notice}){
  const $=id=>document.getElementById(id);
  const keys=new Set(),holds=new Set();
  const p={...entry,y:0,speed:0,right:0,forward:0,sprinting:false,grounded:true};
  const mobile=matchMedia('(pointer:coarse)').matches;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let strideWeight=0;
  let vy=0,phase=0,steps=0,auto=null,drag=null,thumb=null,axisX=0,axisY=0;
  let look=false,running=false,opening=true,alt=false,zoom=0;
  let yawDelta=0,pitchDelta=0,focusTurn=false;
  function setRun(on){running=on;$('run').classList.toggle('on',on)}
  function reset(){
    keys.clear();holds.clear();alt=false;drag=thumb=null;axisX=axisY=yawDelta=pitchDelta=0;focusTurn=false;
    setRun(false);$('stick').firstElementChild.style.transform='';
    p.speed=p.forward=p.right=0;
  }
  function place(pose){
    reset();Object.assign(p,pose,{y:0,grounded:true,sprinting:false});vy=phase=steps=zoom=0;
    auto=null;opening=pose===entry;
    aim(0,true);
  }
  function unlock(){reset();if(document.pointerLockElement===view)document.exitPointerLock()}
  function lock(){
    if(mobile||blocked()||look||!view.requestPointerLock)return;
    try{view.requestPointerLock()?.catch(()=>{})}catch{}
  }
  document.addEventListener('pointerlockchange',()=>{
    const was=look;
    look=document.pointerLockElement===view;
    drag=null;
    if(look && blocked())unlock();
    else if(was&&!look&&!blocked()&&active()>=0)pause();
  });
  function jump(){
    if(!p.grounded||auto)return;
    p.grounded=false;vy=4.75;sound('jump');opening=false;
  }
  function rotate(dx,dy,s){
    // A captured mouse can still emit small deltas during a guided walk.
    // Only deliberate movement keys or the joystick cancel the approach.
    if(auto||(!dx&&!dy)||Math.abs(dx)+Math.abs(dy)>1500)return;
    if(focusTurn){yawDelta=pitchDelta=0;focusTurn=false}
    yawDelta-=dx*s;pitchDelta-=dy*s;opening=false;
  }
  function face(x,z){
    const target=Math.atan2(p.x-x,p.z-z)-p.yaw;
    yawDelta=Math.atan2(Math.sin(target),Math.cos(target));
    pitchDelta=-p.pitch+.028;
    focusTurn=true;
    if(reduced)aim(0,true);
  }
  function aim(dt,snap=false){
    const decay=snap?1:1-Math.exp(-(focusTurn?13:30)*dt);
    p.yaw+=yawDelta*decay;p.pitch=clamp(p.pitch+pitchDelta*decay,-1.34,1.33);
    yawDelta*=1-decay;pitchDelta*=1-decay;
    if(Math.abs(yawDelta)+Math.abs(pitchDelta)<.005)focusTurn=false;
    const amount=reduced||!p.grounded?0:Math.min(1,p.speed/3.4);
    strideWeight=snap?amount:strideWeight+(amount-strideWeight)*(1-Math.exp(-dt*14));
    const stride=strideWeight;
    const bob=Math.cos(phase*2)*.022*stride;
    camera.position.set(p.x,1.635+p.y+bob,p.z);
    camera.rotation.set(p.pitch,p.yaw,Math.sin(phase)*.006*stride,'YXZ');
    const wide=2*Math.atan(1.062/camera.aspect)*180/PI;
    // The first two reaching guests flank the tray. Allow room for their
    // faces on narrow screens while leaving the other rooms unchanged.
    const extra=active()===2?clamp((.81-camera.aspect)*63,0,20):0;
    const normal=camera.aspect<.86?80+extra:65;
    const target=opening?clamp(wide,56,96):normal+(p.sprinting&&!reduced?4:0)-(alt&&active()===0?13:0);
    zoom=snap?target:zoom+(target-zoom)*(1-Math.exp(-5*dt));
    if(Math.abs(camera.fov-zoom)>.015){camera.fov=zoom;camera.updateProjectionMatrix()}
    camera.updateMatrixWorld();
  }
  // Axis-separated collision allows sliding along exhibits and the door jambs.
  function valid(x,z){
    if(Math.abs(x)>14.72||z>15.71||z< -13.69)return false;
    const dist=Math.abs(x-centres[wing(x)]);
    if(z<.68 && (z>-.31 ? dist>2.91 : dist>4.7))return false;
    for(const o of obstacles){
      if(o.active!==false&&Math.abs(x-o.x)<o.w/2+.27&&Math.abs(z-o.z)<o.d/2+.27)return false;
    }
    return true;
  }
  function wing(x){return x< -5?0:x>5?2:1}
  function approach(i){
    if(!Number.isInteger(i)||i<0||i>2||active()!==-1||blocked()||auto)return;
    reset();
    auto={...p,i,t:0,len:reduced?.05:1.55};
    sound('tap');
  }
  function select(i){
    if(i>=3)visit(i);
    else approach(i);
  }
  function tick(dt){
    // With a free cursor, wait briefly for a look drag before lifting.
    // Use the hold alone so a later drag can lower the tray immediately.
    if(active()===2&&drag?.click&&!drag.moved&&!drag.lifting){
      drag.wait+=dt;
      if(drag.wait>=.13){drag.lifting=true;holds.add('mouse')}
    }
    if(auto){
      const a=auto;
      a.t+=dt;
      const t=clamp(a.t/a.len,0,1),k=t*t*(3-2*t);
      const tx=centres[a.i];
      const out=Math.min(1,k*1.35);
      p.x=a.x+(tx-a.x)*out;
      p.z=a.z+(-1-a.z)*k;
      if(a.z<6&&Math.abs(tx-a.x)>5)p.z+=Math.sin(k*PI)*5.2;
      p.yaw=(1-k)*Math.atan2(Math.sin(a.yaw),Math.cos(a.yaw));
      p.pitch=(1-k)*a.pitch;p.speed=3.4;p.y=0;
      if(t>=1){auto=null;enter(a.i);return}
    }else{
      const pressed=k=>Number(keys.has(k));
      const f=clamp(pressed('KeyW')+pressed('ArrowUp')-pressed('KeyS')-pressed('ArrowDown')-axisY,-1,1);
      const r=clamp(pressed('KeyD')-pressed('KeyA')+axisX,-1,1);
      p.yaw+=(pressed('ArrowLeft')-pressed('ArrowRight'))*dt*2.15;
      p.pitch=clamp(p.pitch+(pressed('PageUp')-pressed('PageDown'))*dt*1.28,-1.34,1.33);
      const sprint=running||pressed('ShiftLeft')||pressed('ShiftRight');
      const scale=(sprint?6.4:3.4)/Math.max(1,Math.hypot(f,r));
      const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
      const dx=(r*cos-f*sin)*scale*dt,dz=(-r*sin-f*cos)*scale*dt;
      const prevX=p.x,prevZ=p.z;
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.115));
      for(let j=0;j<n;j++){
        if(valid(p.x+dx/n,p.z))p.x+=dx/n;
        if(valid(p.x,p.z+dz/n))p.z+=dz/n;
      }
      const vx=(p.x-prevX)/dt,vz=(p.z-prevZ)/dt;
      p.forward=-vx*sin-vz*cos;p.right=vx*cos-vz*sin;
      p.speed=Math.hypot(vx,vz);p.sprinting=!!sprint&&p.speed>3.5;
      if(p.speed>.01)opening=false;
      if(!p.grounded){
        vy-=14.5*dt;p.y+=vy*dt;
        if(p.y<=0){p.grounded=true;p.y=0;vy=0;sound('land')}
      }
      if(p.z<=-.31&&active()<0){enter(wing(p.x));return}
      if(p.z>.28&&active()>=0){leave();return}
    }
    phase+=dt*p.speed*Math.PI/1.17;
    if(p.grounded && p.speed>.2){
      steps+=dt*p.speed;
      if(steps>1.17){sound('step');steps%=1.17}
    }
    aim(dt);
  }
  function use(code){
    if(auto)return;
    if(active()<0){
      const i=door();
      if(i>=0)select(i);
      else notice('Walk through a doorway or aim at its sign.',1.8);
    }else{holds.add(code);interact(undefined,undefined,code)}
  }
  document.addEventListener('keydown',e=>{
    if(blocked()||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.target instanceof HTMLButtonElement&&['Space','Enter'].includes(e.code))return;
    if(!/^(Key[WASDEFPR]|Digit[123]|Arrow(Up|Left|Right|Down)|Page(Up|Down)|Shift(Left|Right)|Escape|Space)$/.test(e.code))return;
    e.preventDefault();if(e.repeat)return;
    gesture();
    if(e.code==='Escape'||e.code==='KeyP'){pause();return}
    if(e.code==='KeyF'){full();return}
    if(e.code.startsWith('Digit')){approach(Number(e.code.at(-1))-1);return}
    if(e.code==='Space'){jump();return}
    if(e.code==='KeyE'){use('E');return}
    if(e.code==='KeyR'){alt=true;return}
    if(!e.code.startsWith('Shift')){auto=null;opening=false}
    keys.add(e.code);
  });
  document.addEventListener('keyup',e=>{
    keys.delete(e.code);if(e.code==='KeyE')holds.delete('E');if(e.code==='KeyR')alt=false;
  });
  view.addEventListener('contextmenu',e=>e.preventDefault());
  view.addEventListener('pointerdown',e=>{
    if(blocked()||auto)return;
    gesture();view.focus({preventScroll:true});
    if(e.button===2){alt=true;return}
    if(e.button!==0)return;
    if(look){use('mouse');return}
    view.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,click:e.pointerType!=='touch',wait:0,lifting:false};
  });
  document.addEventListener('mousemove',e=>{
    if(look&&!blocked())rotate(e.movementX,e.movementY,.00225);
  });
  view.addEventListener('pointermove',e=>{
    if(look||blocked()||auto)return;
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<=5)return;
    if(drag.lifting)holds.delete('mouse');
    drag.x=e.clientX;drag.y=e.clientY;drag.moved=true;
    rotate(dx,dy,drag.click?.004:.006);
  });
  document.addEventListener('pointerup',e=>{
    if(e.button===2){alt=false;return}
    if(e.button!==0)return;
    holds.delete('mouse');
    if(look||blocked()||!drag||e.pointerId!==drag.id)return;
    const d=drag;drag=null;
    if(d.moved||auto)return;
    if(active()<0){
      const i=door(e.clientX,e.clientY);
      if(i>=0){select(i);return}
    }else if(active()===0){
      interact(e.clientX,e.clientY);return;
    }else if(active()===2){
      if(d.click&&!d.lifting)interact();
      return;
    }else interact();
    if(d.click)lock();
  });
  document.addEventListener('pointercancel',()=>{reset()});
  const stick=$('stick');
  function joystick(e){
    if(e.pointerId!==thumb)return;
    const b=stick.getBoundingClientRect();
    let x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2;
    const len=Math.max(32,Math.hypot(x,y));
    axisX=x/len;axisY=y/len;
    if(Math.abs(axisX)<.115)axisX=0;
    if(Math.abs(axisY)<.115)axisY=0;
    stick.firstElementChild.style.transform='translate('+axisX*32+'px,'+axisY*32+'px)';
  }
  stick.onpointerdown=e=>{gesture();auto=null;thumb=e.pointerId;stick.setPointerCapture(thumb);joystick(e)};
  stick.onpointermove=joystick;
  stick.onlostpointercapture=()=>{thumb=null;axisX=axisY=0;stick.firstElementChild.style.transform=''};
  $('run').onclick=()=>setRun(!running);
  $('jump').onpointerdown=jump;
  $('use').onpointerdown=e=>{gesture();$('use').setPointerCapture(e.pointerId);use('touch')};
  $('use').onlostpointercapture=()=>holds.delete('touch');
  window.addEventListener('blur',()=>{reset();if(!blocked()&&active()>=0)pause()});
  // Lower the eye into the coffin without touching the player's actual
  // position, yaw or input. They can still turn to locate the highest bid.
  function recline(amount){
    if(amount<=0)return;
    const bend=reduced?0:Math.sin(Math.PI*amount);
    camera.position.y-=amount*.91;
    camera.rotation.set(p.pitch+amount*.098+bend*.085,p.yaw,bend*.037,'YXZ');
    camera.updateMatrixWorld();
  }
  return {p,tick,place,recline,face,approach,unlock,lock,reset,aim,mobile,
    get phase(){return phase},get held(){return holds.size>0},get alt(){return alt},
    get looking(){return look},get approaching(){return !!auto},get opening(){return opening}};
}
