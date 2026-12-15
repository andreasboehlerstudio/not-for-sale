import * as T from './vendor/three.module.min.js';
import {bearing,blend,cue,pose,reach} from './gesture.js';

const {clamp,smoothstep}=T.MathUtils;
const tau=Math.PI*2;
export function present(c,player,t,dt,shock,sold){
  const x=player.x+2.51,z=player.z+5.8;
  const gaze=clamp(bearing(Math.atan2(x,z),.45),-1.28,1.28);
  const close=1-smoothstep(Math.hypot(x,z),.78,2.38);
  const u=(t+.8)%6.1;
  const show=cue(u,.54,1.32,2.66,3.54)*(1-close);
  const recoil=cue(shock,0,.115,.22,.69);
  const nod=cue(u,3.51,3.75,3.82,4.14);
  const look=gaze+(1.35-gaze)*(.72*show+.63*recoil);
  const panic=sold?1:0;
  pose(c.head,.06+.18*nod-.17*recoil-.11*panic,.71*look,.054*show-.135*close+.21*panic,dt,12);
  pose(c.spine,.033+.061*show-.092*close-.15*recoil,.23*look,.041*show-.092*panic,dt);
  pose(c.rightArm,-.22-.31*show-.29*close-.5*panic,.11,-.19-.24*recoil-.47*panic,dt);
  pose(c.rightElbow,-.64-.69*close-.44*nod-.36*panic,.39+.32*show,.11,dt);
  pose(c.rightHand,.05-.42*close,.18,.18*nod,dt);
  pose(c.leftArm,-.09-.76*show-.36*panic,.29*show,.12+.71*show+.55*panic+.22*recoil,dt);
  pose(c.leftElbow,-.28-.37*show-.56*recoil-.88*panic,.18*show,.41*show,dt);
  pose(c.leftHand,-.33*show,-.74*show,.56*show,dt);
}

export function patron(g,j,t,dt,player,impact,wallAt,stamp,sound){
  const s=Math.sign(g.x),p=g.root.position;
  const age=t-impact-j*.076;
  const recoil=cue(age,0,.128,.26,.62);
  const applause=cue(age,.62,1.06,2.43,2.97);
  const drift=smoothstep(t-wallAt-j*.083,0,.87);
  const look=bearing(Math.atan2(player.x-p.x,player.z-p.z),g.root.rotation.y);
  const nearby=(1-smoothstep(Math.hypot(player.x-p.x,player.z-p.z),1,3.7))*(1-smoothstep(Math.abs(look),1.3,2.72));
  const notice=Math.max(nearby,cue(t-stamp-j*.072,.03,.35,.74,1.17));
  const u=(t+j*2.7)%7.21;
  const ponder=cue(u,.78,1.32,2.91,3.48)*(1-Math.max(recoil,applause,drift,notice));
  const attention=notice*clamp(look,-1.34,1.34);
  const turn=.24*Math.sin(t*.79+j*5)*(1-notice)+attention;
  const yes=cue(u,4.05,4.36,4.42,4.71)+cue(u,4.55,4.79,4.86,5.08)*.43;
  const alarm=cue(t-wallAt-j*.083,0,.18,.33,.79);
  g.shade.visible=drift<.03;
  p.y=drift*(.91+.058*Math.sin(t*3.1+j))+.16*alarm;
  p.x=g.x+(s*4.55-g.x)*drift;
  g.root.rotation.z=s*(.22*drift-.117*alarm);
  pose(g.head,.17*yes-.29*recoil-.11*ponder+.41*drift,.77*turn,.148*ponder-.24*s*drift,dt,14);
  pose(g.spine,.035+.082*ponder-.224*recoil+.043*yes,.26*turn,-.048*s*ponder+.083*s*drift,dt);
  const lift=2.42*drift+.57*recoil+.63*alarm;
  const wave=Math.sin(t*4.52+j)*drift;
  g.leftArm.rotation.set(-.104-lift+.23*wave,0,.106+.17*lift,'YXZ');
  g.rightArm.rotation.set(-.11-lift-.23*wave,0,-.116-.16*lift,'YXZ');
  g.leftElbow.rotation.set(-.24-.31*wave-.58*recoil,-.16*drift,0,'YXZ');
  g.rightElbow.rotation.set(-.19+.23*wave-.49*recoil,0,0,'YXZ');
  g.leftHand.rotation.set(.16*wave,0,0);
  g.rightHand.rotation.set(-.19*wave,0,0);
  reach(g,-1,ponder,-.058,1.401,.196,-2.83,.21,-.19,.47);
  // One dry clap per actual contact. The guests enter in a ripple as
  // soon as the new valuation sinks in. A subsequent sale cannot replay it.
  const beat=(age-1.093)*(2.18+.16*j);
  const open=(1-Math.cos(beat*tau))*.5;
  const together=applause*(1-drift);
  if(together>.08){
    const cycle=Math.floor(beat+.06);
    if(cycle>=0&&cycle!==g.lastClap&&together>.96){g.lastClap=cycle;sound('clap')}
    for(const side of [-1,1]){
      reach(g,side,together,side*(.052+.159*open),1.27+.041*open,.351-.025*open,
        -3.05,side*1.33,-side*.29,.79);
    }
  }
}

export function liftWork(crew,fly,guide,dt,t){
  const {obj,start}=fly,person=obj===guide;
  const age=fly.time+=dt;
  const lift=smoothstep(age,.41,.83);
  const k=clamp((age-.58)/3.62,0,1);
  const travel=k*k*(2-k);
  const jolt=cue(age,.13,.42,.49,.79);
  const tilt=person?lift*1.35:0;
  const bounce=.027*Math.sin(29*travel)*lift;
  const x=start.x+Math.sin(travel*Math.PI)*(person?.65:2.28);
  const z=start.z+travel*(2.5-start.z);
  obj.position.set(x+Math.sin(tilt)*.92,start.y+(person?.32:.54)*lift+bounce+.92*(1-Math.cos(tilt)),z);
  if(person)obj.rotation.set(0,.45*(1-lift),tilt,'YXZ');
  for(let i=0;i<crew.length;i++){
    const c=crew[i],s=i?1:-1;
    const enter=1-smoothstep(age,0,.42);
    c.root.position.set(x+s*((person?.76:.96)+enter*.39),0,z-.46*enter);
    c.root.rotation.y=-s*(1.54-.37*lift);
    c.animate(t,1.72);
    c.spine.rotation.set(.12+.18*jolt-.094*lift,s*.18*lift,s*bounce);
    c.head.rotation.set(.27+.14*jolt-.24*lift,s*.65*lift,.08*jolt);
    for(const sign of [-1,1]){
      const arm=sign>0?c.leftArm:c.rightArm,elbow=sign>0?c.leftElbow:c.rightElbow;
      arm.rotation.set(-.55-.47*lift+.23*jolt+sign*bounce*.74,0,sign*.057);
      elbow.rotation.set(-.64-.35*lift,-sign*.17,0,'YXZ');
    }
    c.shade.position.set(c.root.position.x,.008,c.root.position.z);
    c.shade.visible=true;
  }
  return k>=1;
}

export function artistReflection(actor,p,t,dt,stamp,sold){
  const present=cue(t-stamp,0,.113,.17,.407);
  const holding=1-smoothstep(t-stamp,0,.093)+smoothstep(t-stamp,.24,.43);
  const sway=actor.swing*.24;
  actor.root.position.set(p.x,p.y,p.z);
  actor.root.rotation.y=p.yaw+Math.PI;
  actor.animate(t,p.speed);
  actor.head.rotation.x=blend(actor.head.rotation.x,-p.pitch*.78,16,dt);
  actor.spine.rotation.x=-p.pitch*.18;
  actor.leftArm.rotation.x=sold?sway:-.26+sway;
  actor.rightArm.rotation.x=sold?-sway:-.33-.96*present-sway;
  actor.leftElbow.rotation.x=sold?-.23:-1.22;
  actor.rightElbow.rotation.x=sold?-.23:-1.18+.98*present;
  actor.dot.visible=!sold&&holding>.5;
  actor.roll.visible=!sold;
  actor.pose(dt,t);
}
