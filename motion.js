import * as T from './vendor/three.module.min.js';
import {shadow} from './studio.js';

const {clamp,smoothstep}=T.MathUtils;
const tau=Math.PI*2,upper=.418,lower=.388,sole=.102;
const rotation=new T.Quaternion(),euler=new T.Euler();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const poses=[];

// The room decides translation and yaw. During support we subtract the
// measured displacement from each ankle in local space, including turns.
function leg(root,geometry,mat,s,small){
  const skin=new T.SkinnedMesh(geometry,mat);
  const thigh=new T.Bone(),knee=new T.Bone(),ankle=new T.Bone();
  const base=small?.111:.127;
  skin.name=s===1?'Left leg':'Right leg';
  thigh.name='Hip';knee.name='Knee';ankle.name='Ankle';
  skin.add(thigh);thigh.add(knee);knee.add(ankle);
  knee.position.y=-upper;ankle.position.y=-lower;
  skin.bind(new T.Skeleton([thigh,knee,ankle]));
  skin.boundingSphere=new T.Sphere(new T.Vector3(0,-.415,0),.8);
  skin.position.set(s*.092,.908,0);
  root.add(skin);
  const contact=shadow(root,s*base,.052,.283,.49,.5,.003);
  const state={s,skin,thigh,knee,ankle,base:s*base,contact,x:s*base,z:0,pitch:0,yaw:s*.105,heel:0};
  solve(state,0,.908);
  return state;
}
function solve(f,shift,y){
  const {s,skin,thigh,knee,ankle}=f;
  skin.position.set(shift+s*.092,y,0);
  const dx=f.x-skin.position.x,dy=y-sole-f.heel;
  const r=Math.hypot(dx,dy),d=clamp(Math.hypot(r,f.z),.22,upper+lower-.00001);
  const kneeBend=Math.acos(clamp((d*d-upper*upper-lower*lower)/(2*upper*lower),-1,1));
  const hip=-Math.atan2(f.z,r)-Math.atan2(lower*Math.sin(kneeBend),upper+lower*Math.cos(kneeBend));
  thigh.rotation.set(hip,0,Math.atan2(dx,dy),'ZXY');
  knee.rotation.x=kneeBend;
  rotation.setFromEuler(euler.set(f.pitch,f.yaw,0,'YXZ'));
  ankle.quaternion.copy(thigh.quaternion).multiply(knee.quaternion).invert().multiply(rotation);
  f.contact.position.set(f.x+.052*Math.sin(f.yaw),.003,f.z+.052);
  f.contact.rotation.z=f.yaw;
  f.contact.material.opacity=.59*(1-smoothstep(f.heel,0,.135));
}
function stride(f,phase,localX,localZ,dx,dz,turn,gait,run,dt,scale){
  const cs=Math.cos(turn),sn=Math.sin(turn);
  const x=f.x-dx,z=f.z-dz;
  f.x=x*cs-z*sn;
  f.z=x*sn+z*cs;
  f.yaw-=turn;
  const swing=clamp((phase-.5)*2,0,1);
  // A planted heel holds its world point. During recovery the ankle follows
  // a soft arc to the next heel strike, even if the destination changes.
  const k=1-Math.exp(-dt*(26+46*swing));
  const rest=1-smoothstep(gait,.03,.35);
  const u=Math.max(rest*k,swing>0?k*smoothstep(swing,0,.35):0);
  // The landing point is two steps ahead of the old support point.
  const advance=2*ease(Math.min(1,swing*1.08))-.5-swing;
  const side=clamp(localX*advance,-.135,.135);
  const aim=f.base+side*(f.s*side<0?.43:1);
  f.x=mix(f.x,aim,u);
  f.z=mix(f.z,localZ*advance,u);
  f.yaw=mix(f.yaw,f.s*.105+localX*.64,u);
  f.x=clamp(f.x,f.base-.169,f.base+.169);
  // The outside foot travels farther than the pelvis on a tight turn.
  f.z=clamp(f.z,-.337*scale,.31*scale);
  const arc=Math.sin(swing*Math.PI);
  const roll=(.29+.26*run)*Math.sin(swing*tau)*arc;
  f.pitch=roll*gait;
  f.heel=arc*arc*(.053+.068*run)*gait+Math.max(0,f.pitch*.146);
}
function blinkAt(t){
  // Rapid closure, softer return. A second blink sometimes follows.
  return smoothstep(t,0,.055)*(1-smoothstep(t,.078,.195));
}
export function attachMotion(actor,geometry,material,variant,skirt,seed){
  const {root,head,stance,chest,neck,hip,shoulders}=actor;
  const a=leg(root,geometry,material,1,skirt),b=leg(root,geometry,material,-1,skirt);
  const hem=hip.morphTargetInfluences;
  const offset=seed*1.713+variant*.422;
  const tempo=.91+.144*Math.sin(offset*.72),quiet=reduced?.28:1;
  let px=0,pz=0,yaw=0,started=false,asked=false;
  let gait=0,phase=seed%2?.46:.96,run=0,motionX=0,motionZ=0,settle=0;
  let clock=offset+3,beat=0;
  let nextBlink=clock+.43+Math.abs(Math.cos(offset))*3.8,blink=-10,dbl=false;
  let look=0,eyeTarget=0,lookAt=clock+1;
  const reset=()=>{
    started=false;gait=motionX=motionZ=run=settle=0;
    for(const f of [a,b]){f.x=f.base;f.z=0;f.yaw=f.s*.105;f.heel=f.pitch=0}
  };
  actor.swing=0;
  actor.animate=()=>{asked=true};
  actor.resetMotion=reset;
  actor.feet=[a,b];
  function update(dt){
    const x=root.position.x,z=root.position.z,heading=root.rotation.y;
    const dist=Math.hypot(x-px,z-pz);
    if(!started||dist>.78||!asked&&dist>.0001){
      if(started&&dist>.78)reset();
      px=x;pz=z;yaw=heading;started=true;
    }
    const turn=wrap(heading-yaw);
    const ca=Math.cos(yaw),sa=Math.sin(yaw);
    const dx=((x-px)*ca-(z-pz)*sa)/root.scale.x;
    const dz=((z-pz)*ca+(x-px)*sa)/root.scale.z;
    px=x;pz=z;yaw=heading;asked=false;
    const distance=Math.hypot(dx,dz),v=distance/dt;
    const speed=Math.min(5,v);
    const change=1-Math.exp(-dt*13);
    gait=mix(gait,smoothstep(speed,.07,.63),change);
    run=mix(run,smoothstep(speed,1.42,3.8),change);
    const scale=skirt?.74:1;
    const step=Math.min(.57,.286+speed*.145)*scale;
    const vel=distance>.0001?step*gait/distance:0;
    motionX=mix(motionX,dx*vel,change);
    motionZ=mix(motionZ,dz*vel,change);
    const rate=Math.min(2.35,speed/(2*step));
    phase=(phase+dt*Math.max(rate,.8*gait))%1;
    const wave=phase*tau;
    stride(a,phase,motionX,motionZ,dx,dz,turn,gait,run,dt,scale);
    stride(b,(phase+.5)%1,motionX,motionZ,dx,dz,turn,gait,run,dt,scale);
    clock+=dt*tempo;
    const breath=Math.sin(clock*1.88);
    const idle=Math.sin(clock*.91)*.59+Math.sin(clock*1.41)*.28+.13*Math.cos(clock*.39);
    const support=gait*Math.sin(wave);
    const shift=.033*support+(.025*idle+.008*Math.sin(offset)+(actor.drink?.shift||0))*quiet*(1-gait);
    const grounding=Math.max(
      (a.x-shift-.092)**2+a.z*a.z-1.6*a.heel,
      (b.x-shift+.092)**2+b.z*b.z-1.6*b.heel,0);
    const sink=Math.max(.006+.003*quiet*idle,.81-Math.sqrt(Math.max(.43,.806**2-grounding)));
    settle=mix(settle,sink,1-Math.exp(-17*dt));
    const y=.908-Math.max(sink-.003,settle)-.008*gait;
    solve(a,shift,y);solve(b,shift,y);
    stance.position.set(shift,y-.908,0);
    const counter=gait*Math.cos(wave);
    actor.swing=counter;
    hip.rotation.y=-.088*counter;
    if(hem)hem[0]=gait;
    chest.position.y=.921+(.0042*breath+.0014*Math.sin(3.76*clock))*quiet;
    chest.rotation.set(.013*quiet*breath+.077*motionZ+.041*run,
      .101*counter+.042*quiet*idle,.63*shift+.008*quiet*Math.cos(clock*1.49),'YXZ');
    neck.rotation.set(-.011*breath+.014*support,.029*quiet*Math.sin(clock*1.23)-.036*counter,
      .023*quiet*Math.cos(clock*1.1)-.47*shift,'YXZ');
    for(let i=0;i<2;i++){
      const s=i===0?1:-1;
      shoulders[i].rotation.x=.014*quiet*Math.sin(clock*1.7+s)+s*counter*.094;
      shoulders[i].position.y=1.432+.0045*quiet*Math.sin(clock*1.88+s*.34);
    }
    const face=head.children[0];
    if(face.morphTargetDictionary?.blink!==undefined){
      const morph=face.morphTargetInfluences;
      if(clock>=nextBlink){
        blink=clock;beat++;
        nextBlink+=2.31+2.86*(.5+.5*Math.sin(beat*13.4+offset));
        dbl=beat%4===2;
      }
      if(clock>=lookAt){
        eyeTarget=.77*Math.sin(lookAt*4.21+offset);
        lookAt=clock+.55+1.57*Math.abs(Math.sin(clock*1.4));
      }
      look=mix(look,eyeTarget,1-Math.exp(-dt*39));
      morph[0]=Math.max(blinkAt(clock-blink),dbl?blinkAt(clock-blink-.277):0);
      morph[1]=look;
    }
    // The glass needs the final breathing, blink, neck and shoulder pose.
    actor.drink?.pose(dt,quiet);
  }
  poses.push({root,update,reset,actor});
  actor.pose=update;
}

// Called once per frame after the rooms have authored their gestures.
// Skip suspended rooms, including the time spent in a dialog.
export function animateVisitors(dt){
  for(const item of poses){
    if(item.actor.manual)continue;
    let node=item.root;
    while(node&&node.visible)node=node.parent;
    if(node){item.reset();continue}
    item.update(dt);
  }
}
