import * as T from './vendor/three.module.min.js';
import {houseLights} from './after-hours.js';

// One draw call for a shower of lilies. Each petal has its own drift,
// rotation, floor contact and final resting angle.
export function memorial(room){
  const count=126,curve=new T.PlaneGeometry(1,1,6,8),p=curve.attributes.position;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i);
    p.setXYZ(i,u*Math.cos(v*2.9)*.81,v,.61*u*u+.34*v*v);
  }
  curve.computeVertexNormals();
  const surface=new T.MeshBasicMaterial({side:T.DoubleSide});
  const petals=new T.InstancedMesh(curve,surface,count);
  petals.frustumCulled=false;petals.visible=false;room.add(petals);
  const pivot=new T.Object3D();
  const rnd=i=>{const x=Math.sin(i*139.89+15.93)*18121;return x-Math.floor(x)};
  const seeds=Array.from({length:count},(_,i)=>{
    petals.setColorAt(i,new T.Color(i%6===0?0xf93a27:i%3===0?0xeedfbf:0xfffdf4));
    return {x:rnd(i)*8.5-4.25,z:-1.55-rnd(i+357)*11.5,
      offset:rnd(i+686)*3.35,r:rnd(i+116)*6.28,size:.055+rnd(i+510)*.087,
      speed:.84+.66*rnd(i+291)};
  });
  const state={amount:0,round:0};
  let moment=0;
  function set(amount,round,dt){
    state.amount=amount;state.round=round;
    houseLights.value=amount;
    petals.visible=amount>.05;
    if(!petals.visible){moment=0;return}
    moment+=dt;
    for(let i=0;i<count;i++){
      const s=seeds[i],t=Math.max(0,moment-s.offset);
      const age=Math.min(t,4.7/s.speed),spin=age*s.speed;
      const h=4.7-spin,fall=T.MathUtils.smoothstep(h,0,.4);
      pivot.position.set(s.x+.31*Math.sin(age*3+s.r),h+.018+.08*fall*Math.sin(s.r+age*7),s.z+.27*Math.cos(s.r+spin*2.5));
      pivot.rotation.set(-1.57+fall*(age*4+s.r),fall*Math.sin(s.r+age)*1.24,s.r+age*2.04);
      pivot.scale.setScalar(t>0?s.size*T.MathUtils.smoothstep(amount,.05,.68):0);
      pivot.updateMatrix();petals.setMatrixAt(i,pivot.matrix);
    }
    petals.instanceMatrix.needsUpdate=true;
  }
  return {state,set};
}
