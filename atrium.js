import * as T from './vendor/three.module.min.js';
import {bearing,blend,cue,pose,reach} from './gesture.js';

const {clamp,smoothstep}=T.MathUtils;
// One guest walks between the sculpture and the opening. The obstacle and
// contact shadow follow her, and she waits if the player is in her path.
function promenade(v,dt,p){
  const {root,shade,block,x,z}=v;
  const u=v.clock%16;
  const out=smoothstep(u,.72,5.13),back=smoothstep(u,8.35,12.76);
  const a=out-back;
  const tx=x-2.69*a,tz=z+2.42*a+.19*Math.sin(Math.PI*a);
  const d=Math.hypot(tx-p.x,tz-p.z),pos=root.position;
  const yielding=d<.89&&d<Math.hypot(pos.x-p.x,pos.z-p.z);
  const speed=yielding?0:Math.hypot(tx-pos.x,tz-pos.z)/dt;
  if(!yielding){
    pos.x=block.x=shade.position.x=tx;
    pos.z=block.z=shade.position.z=tz;
    v.clock+=dt;
  }
  const moving=blend(v.walk,clamp(speed,0,1),10,dt);
  v.walk=moving;
  const yaw=-2.36+1.53*smoothstep(u,.32,1.33)+.67*smoothstep(u,4.55,5.68)
    +2.46*smoothstep(u,7.68,8.94)+1.62*smoothstep(u,12.23,13.63);
  root.rotation.y+=bearing(yaw,root.rotation.y)*(1-Math.exp(-9*dt));
  v.animate(u,speed);
  const sight=clamp(bearing(Math.atan2(p.x-pos.x,p.z-pos.z),root.rotation.y),-.88,.88);
  const check=cue(u,5.13,5.7,6.11,6.78);
  const gesture=cue(u,13.53,14.01,14.6,15.46);
  const change=bearing(yaw,root.rotation.y);
  pose(v.head,.042+.18*check-.09*gesture,.51*sight+change*.76-.26*gesture,.12*check,dt);
  pose(v.spine,.049*moving+.077*check,.14*sight+.29*change,-.059*gesture,dt);
  const swing=.32*v.swing*moving;
  v.leftArm.rotation.set(-.04+swing-.41*check,0,.097+.13*check);
  v.rightArm.rotation.set(-.02-swing-.36*gesture,0,-.106-.24*gesture);
  v.leftElbow.rotation.set(-.23-1.54*check-.21*moving,-.73*check,-.12*check,'YXZ');
  v.rightElbow.rotation.set(-.25-1.1*gesture-.18*moving,.32*gesture,0,'YXZ');
}

// A slight nod, then a push at the temple of the amber glasses.
function collector(v,t,focus,attention,dt){
  const phase=(t+1.18)%10.45;
  const adjust=cue(phase,2.38,3.04,3.53,4.35);
  const touch=cue(phase,3,3.23,3.31,3.63);
  const inspect=cue(phase,5.55,6.38,8.18,9.43)*(1-attention);
  const nod=cue(phase,1.05,1.34,1.38,1.77);
  const turn=focus*(1-adjust)+.18*adjust-.73*inspect;
  pose(v.spine,.069*inspect-.04*adjust,.23*turn,.042*inspect-.031*adjust,dt);
  pose(v.head,.12*nod+.09*adjust-.046*touch-.068*inspect,.75*turn,-.05*adjust+.075*inspect,dt,13);
  v.rightArm.rotation.set(.078,0,-.197);
  v.rightElbow.rotation.set(-.315,.145,.743,'YXZ');
  v.rightHand.rotation.set(0,0,0);
  const visible=smoothstep(adjust,.035,.23);
  v.rightHand.visible=visible>0;
  v.rightHand.scale.setScalar(Math.max(.001,visible));
  reach(v,-1,adjust,-.109+.014*touch,1.553+.029*touch,.246-.016*touch,-3.39,0,-.04,.93);
}
export function galleryMotion(visitors,t,dt,player){
  for(const v of visitors){
    if(v.i===1){promenade(v,dt,player);continue}
    const {x,z,i}=v;
    const dx=player.x-x,dz=player.z-z;
    const bearingToPlayer=bearing(Math.atan2(dx,dz),v.root.rotation.y);
    const attention=(1-smoothstep(Math.hypot(dx,dz),1.22,4.4))*(1-smoothstep(Math.abs(bearingToPlayer),1.38,2.43));
    const u=(t+i*2.7)%7.6;
    const talk=cue(u,.54,1.41,2.27,3.32),nod=cue(u,4.33,4.52,4.63,5.11);
    const gaze=.22*Math.sin(t*.86+i)+.24*talk-.27*nod;
    const focus=gaze+(clamp(bearingToPlayer,-1.12,1.12)-gaze)*attention;
    if(i===30){collector(v,t,focus,attention,dt);continue}
    const sweep=talk*(.9+.11*Math.cos(8*u));
    pose(v.head,.165*nod-.073*talk+.027*Math.sin(u*3.1),.76*focus,.091*talk-.037*nod,dt);
    pose(v.spine,.066*nod+.032*talk,.26*focus-.134*talk,-.042*talk,dt);
    pose(v.leftArm,-.118-.38*sweep,-.21*sweep,.096+.31*sweep,dt);
    pose(v.leftElbow,-.21-.97*sweep,-.54*sweep,-.094*sweep,dt);
    pose(v.leftHand,-.18*sweep,.81*sweep,.36*sweep,dt);
    pose(v.rightArm,-.07-.14*nod,.05,-.094-.12*nod,dt);
    pose(v.rightElbow,-.19-.53*nod-.28*(i%2),.27*nod,0,dt);
  }
}
