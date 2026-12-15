import * as T from './vendor/three.module.min.js';
import {tastingFace} from './faces.js';
import {stemGrip} from './limbs.js';

const {smoothstep:S,clamp,lerp}=T.MathUtils;
const beat=(t,a,b,c,d)=>S(t,a,b)*(1-S(t,c,d));
const turn=(q,x,y,z)=>q.setFromEuler(angles.set(x,y,z,'YXZ'));
const angles=new T.Euler();
const v=()=>new T.Vector3(),q=()=>new T.Quaternion();
const sides=16,grip=new T.Vector3(.037,.017,.081);
const lathe=rows=>new T.LatheGeometry(rows.map(p=>new T.Vector2(...p)),sides);
const stem=lathe([[0,-.055],[.032,-.055],[.031,-.052],[.005,-.047],[.003,-.04],
  [.003,.041],[.006,.049],[.013,.053],[0,.053]]);
const bowl=lathe([[.005,.049],[.016,.053],[.023,.066],[.026,.092],[.023,.166],[.021,.166]]);
const edge=lathe([[.021,.164],[.024,.164],[.024,.166],[.021,.166]]);
const fill=lathe([[.001,.053],[.014,.055],[.021,.068],[.023,.076],[.021,.12],[0,.12]]);
const silver=new T.MeshPhongMaterial({color:0xe9e5d7,specular:0xffffff,shininess:85});
const crystal=new T.MeshPhongMaterial({color:0xd9e1eb,transparent:true,opacity:.27,
  specular:0xffffff,shininess:95,depthWrite:false,side:T.DoubleSide});
const champagne=new T.MeshPhongMaterial({color:0xf9bd50,shininess:73,specular:0xfff0ac});
const hands=new Map();
const tip=v(),target=v(),pole=v(),direction=v(),joint=v(),pad=v(),up=v();
const body=q(),face=q(),cup=q(),palm=q(),forearm=q(),temp=q();

// A two-link reach in shoulder space. The pole steers the elbow outside
// the ribs independently of the path of the stem. Both cuffs keep their length.
function reach(actor,links,wrist,flare){
  const {a,b,upper,lower}=links;
  const shoulder=actor.shoulders[1],arm=actor.rightArm,elbow=actor.rightElbow;
  const inv=temp.copy(shoulder.quaternion).invert();
  direction.subVectors(wrist,shoulder.position).applyQuaternion(inv);
  const distance=clamp(direction.length(),.08,a+b-.0001);
  direction.normalize();
  pole.set(-flare,-1,-.18).addScaledVector(direction,-pole.dot(direction)).normalize();
  const along=(a*a-b*b+distance*distance)/(2*distance);
  joint.copy(direction).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
  direction.multiplyScalar(distance).sub(joint).normalize();
  arm.quaternion.setFromUnitVectors(upper,joint.normalize());
  forearm.setFromUnitVectors(lower,direction);
  elbow.quaternion.copy(arm.quaternion).invert().multiply(forearm);
  actor.rightHand.quaternion.copy(forearm).invert().multiply(inv).multiply(palm);
}

function flute(hand){
  const glass=new T.Group();
  glass.name='Champagne';
  const liquid=fill.clone();
  glass.add(new T.Mesh(stem,silver),new T.Mesh(bowl,crystal),new T.Mesh(edge,silver),new T.Mesh(liquid,champagne));
  hand.add(glass);
  glass.position.copy(grip);
  // Intersect the surface of the drink with gravity in glass space. Keep the
  // near edge just inside the rim even at the last, exaggerated tip.
  const positions=liquid.attributes.position,lastUp=v();
  function level(orientation,sway){
    up.set(0,1,0).applyQuaternion(temp.copy(orientation).invert());
    up.z+=sway;
    if(lastUp.distanceToSquared(up)<.000016)return;
    lastUp.copy(up);
    const slope=1/Math.max(.41,up.y);
    for(let i=4;i<positions.count;i+=6){
      const offset=(up.x*positions.getX(i)+up.z*positions.getZ(i))*slope;
      positions.setY(i,clamp(.12-offset,.078,.165));
    }
    positions.needsUpdate=true;
    liquid.computeVertexNormals();
  }
  return {glass,level};
}

// The room sets the time of a gesture. Breathing and planted feet are
// evaluated before the reach, so the rim follows a moving face exactly.
export function serveDrink(actor,seed){
  const {rightHand:hand,rightArm:arm,rightElbow:elbow,neck,chest,spine,head}=actor;
  const mesh=hand.children[0],open=mesh.geometry,f=actor.costume;
  const links={a:elbow.position.length(),b:hand.position.length(),
    upper:elbow.position.clone().normalize(),lower:hand.position.clone().normalize()};
  if(!hands.has(f.v))hands.set(f.v,stemGrip(f));
  const fingers=hands.get(f.v);
  const portrait=head.children[0];
  portrait.geometry=tastingFace(portrait.geometry);
  portrait.updateMorphTargets();
  const expression=portrait.morphTargetInfluences,shape=portrait.morphTargetDictionary;
  const {glass,level}=flute(hand);
  const style=Math.sin(seed*5.13),delay=.064*Math.cos(seed*2.7);
  const double=seed%3===2;
  let t=0,idleTime=seed,available=1,clink=0,talk=0,startle=0,shrink=0;
  let raise=0,dip=0,tipBack=0,pour=0,swallow=0,lower=0,look=0;
  const drink={glass,shift:0,cue,pose};
  actor.drink=drink;
  function cue(age,dt,enabled=true,toast=0,gesture=0,flinch=0,recoil=0){
    t=age;idleTime+=dt;
    clink=toast;talk=gesture;startle=flinch;shrink=recoil;
    available=clamp(available+(enabled?1.27:-1.85)*dt,0,1);
    const k=S(available,0,1);
    // Glance, wind-up, contact, wrist roll, swallow and the settling hand.
    const extra=double?.25:0;
    look=k*beat(t,.04,.45,.61,1.14);
    dip=k*beat(t,.12,.38,.42,.71);
    raise=k*beat(t,.37+delay,1.34,2.2+extra,3.27+delay+extra);
    tipBack=k*(beat(t,1.27,1.83+delay,1.94+extra,2.45+extra)-
      (double?.32*beat(t,1.79,1.94,1.97,2.14):0));
    pour=k*(beat(t,1.36,1.9+delay,2.02+extra,2.49+extra)-
      (double?.25*beat(t,1.85,1.98,2.01,2.19):0));
    swallow=k*beat(t,2.04+extra,2.31+extra,2.39+extra,2.85+extra);
    expression[shape.sip]=k*beat(t,1.03,1.34,2.21+extra,2.62+extra);
    expression[shape.verdict]=k*beat(t,2.51+extra,2.86+extra,3.21+extra,3.82+extra)*(.86+.14*style);
    lower=k*beat(t,2.8+extra,3.26+extra,3.31+extra,3.85+extra);
    drink.shift=(.021*raise-.013*dip-.012*lower+.013*clink)*(1+.22*style);
    return Math.max(.72*look,raise,swallow*.55);
  }
  function pose(dt,quiet){
    if(glass.parent!==hand){
      // A startled buyer lets go. The room now owns the falling flute.
      mesh.geometry=open;
      const weight=1-Math.exp(-dt*9);
      arm.quaternion.slerp(turn(temp,-.05+.28*startle,0,-.17-.22*shrink),weight);
      elbow.quaternion.slerp(turn(temp,-.22-.39*startle,.12,0),weight);
      hand.quaternion.slerp(temp.identity(),weight);
      return;
    }
    mesh.geometry=fingers;
    const s=actor.shoulders[1],lift=raise;
    const idle=(.63*Math.sin((1.69+.14*style)*idleTime)+.37*Math.cos(.78*idleTime))*quiet;
    const accent=1+.17*style;
    const rock=(.055*dip-.073*tipBack+.039*swallow-.024*lower)*quiet;
    chest.rotation.x+=rock+.025*clink;
    chest.rotation.z+=(-.046*lift+.031*lower)*accent*quiet;
    chest.rotation.y+=(.095*lift-.055*dip-.052*lower)*accent;
    neck.rotation.x+=.194*look+.038*lift-.355*tipBack-.085*swallow+.05*lower;
    neck.rotation.y-=.20*look+.14*lift-.054*swallow;
    neck.rotation.z+=(.079*lift+.037*swallow-.033*lower)*accent;
    s.position.y+=.028*lift+.019*clink-.013*dip-.008*lower;
    s.position.z=.031*lift+.03*clink-.015*dip;
    actor.shoulders[0].position.y-=.014*lift-.009*swallow;
    if(shape.blink!==undefined){
      expression[shape.blink]=Math.max(expression[shape.blink],(.84+.15*style)*tipBack,.41*swallow);
      expression[shape.glance]=lerp(expression[shape.glance],-.6,Math.max(look,lift));
    }

    // Work in torso space. Keep the glass upright until it nears the lips,
    // then roll it about the inside edge of the rim.
    face.copy(neck.quaternion).multiply(head.quaternion);
    tip.set(0,.033,.168).applyQuaternion(face).add(neck.position);
    body.copy(chest.quaternion).multiply(spine.quaternion);
    const arc=4*lift*(1-lift),returning=S(t,1.43,2.14);
    const lean=-.036*idle-.09*clink+.066*dip-.054*lower+.105*startle;
    cup.copy(body).invert().multiply(turn(temp,lean,-.23,-.032*idle-.05*talk));
    turn(temp,-.32-.433*pour,-.215+.039*style,-.046);
    face.multiply(temp);
    cup.slerp(face,lift);
    tip.sub(pad.set(0,.166,-.022).applyQuaternion(cup));
    const rise=.115*style+.019*idle;
    target.set(-.158+.032*idle+.076*clink-.046*startle,
      1.215+.43*rise+.249*clink+.061*talk+.047*startle-.049*shrink-.052*dip-.035*lower,
      .357+.016*idle+.161*clink+.039*talk-.067*shrink);
    target.lerp(tip,lift);
    target.x-=arc*(.052+.034*style);
    target.z+=arc*(.086+.018*style);
    target.y+=arc*(.031-.051*returning);

    // Curl the hand towards the mouth independently of the tilt of the stem.
    turn(palm,-.218-.60*lift-.155*pour-.08*talk+.073*dip,
      .47+.57*lift+.058*idle-.12*clink,-.11+.18*lift+.048*idle);
    target.sub(pad.copy(grip).applyQuaternion(palm));
    reach(actor,links,target,.235+.06*idle+.48*lift+.18*arc+.23*tipBack+.19*clink);
    glass.position.copy(grip);
    glass.quaternion.copy(palm).invert().multiply(cup);
    level(body.multiply(cup),.068*arc*(1-2*returning)+.043*lower);
  }
  return drink;
}
