import * as T from './vendor/three.module.min.js';
const {clamp,smoothstep}=T.MathUtils;
export const blend=(v,to,rate,dt)=>v+(to-v)*(1-Math.exp(-rate*dt));
export const cue=(t,a,b,c,d)=>smoothstep(t,a,b)*(1-smoothstep(t,c,d));
export const bearing=(x,y)=>Math.atan2(Math.sin(x-y),Math.cos(x-y));
export function pose(node,x,y,z,dt,rate=9){
  const r=node.rotation;
  r.set(blend(r.x,x,rate,dt),blend(r.y,y,rate,dt),blend(r.z,z,rate,dt),'YXZ');
}

// A two-link reach in the moving chest frame. Keep the elbow outside the
// jacket, choose an independent hand orientation, then blend from the pose.
const target=new T.Vector3(),pole=new T.Vector3(),joint=new T.Vector3(),from=new T.Vector3();
const qa=new T.Quaternion(),qb=new T.Quaternion(),qh=new T.Quaternion(),e=new T.Euler();
const upper=Math.hypot(.312,.015),lower=Math.hypot(.293,.026);
export function reach(p,s,weight,x,y,z,pitch,yaw,roll,out=.6){
  if(weight<=0)return;
  const left=s>0;
  const arm=left?p.leftArm:p.rightArm,bend=left?p.leftElbow:p.rightElbow;
  const hand=left?p.leftHand:p.rightHand,j=arm.parent;
  target.set(x,y,z).sub(j.position);
  const d=clamp(target.length(),.07,upper+lower-.0001);
  target.normalize();
  pole.set(s*out,-1,.29);
  pole.addScaledVector(target,-pole.dot(target)).normalize();
  const along=(d*d+upper*upper-lower*lower)/(2*d);
  joint.copy(target).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along)));
  target.multiplyScalar(d).sub(joint);
  qa.setFromUnitVectors(from.copy(bend.position).normalize(),joint.normalize());
  qb.setFromUnitVectors(from.copy(hand.position).normalize(),target.normalize());
  arm.quaternion.slerp(qa.premultiply(qh.copy(j.quaternion).invert()),weight);
  qb.premultiply(qh);
  bend.quaternion.slerp(qa.invert().multiply(qb),weight);
  qh.setFromEuler(e.set(pitch,yaw,roll,'YXZ'));
  hand.quaternion.slerp(qb.invert().multiply(qa.copy(j.quaternion).invert()).multiply(qh),weight);
}
