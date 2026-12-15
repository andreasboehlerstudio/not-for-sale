import * as T from './vendor/three.module.min.js';
import {attachMotion} from './motion.js';
import {costume,torso,waist} from './wardrobe.js';
import {limbs} from './limbs.js';
import {makeFace} from './faces.js';

const cloth=new T.MeshPhongMaterial({vertexColors:true,flatShading:true});
const portrait=new T.MeshPhongMaterial({vertexColors:true,flatShading:true});
cloth.userData={tailored:true,cut:true};
portrait.userData={head:true,guest:true};
const cache=new Map();
let serial=0;

// Keep each visitor's distinctive, oversized silhouette. The face is a child
// of the neck pivot, so the beret, glasses and tears all turn together.
export function human({variant=0,suit,pockets=false}={}){
  const v=Math.abs(Math.trunc(variant))%31;
  const f=costume(v,suit);
  const id=v+'-'+f.jacket;
  if(!cache.has(id)){
    const faceIndex=v===24?30:v===30?24:v;
    cache.set(id,{...limbs(f),body:torso(f),hip:waist(f),head:makeFace(faceIndex,f.face,f.artist)});
  }
  const spec=cache.get(id);
  const root=new T.Group();
  root.name='Visitor '+v;
  function add(name,x,y,z,parent=root){
    const node=new T.Group(),mesh=new T.Mesh(spec[name],name==='head'?portrait:cloth);
    node.name=name;node.position.set(x,y,z);node.add(mesh);parent.add(node);
    return node;
  }
  function pivot(parent,name,y=0){
    const p=new T.Group();p.name=name;p.position.y=y;parent.add(p);return p;
  }
  const stance=pivot(root,'Balance'),chest=pivot(stance,'Breathing',.921);
  const hip=new T.Mesh(spec.hip,cloth);hip.name='Waist';stance.add(hip);
  const spine=pivot(chest,'Spine');
  const torsoFrame=pivot(spine,'Upper body',-.921);
  const body=add('body',0,0,0,torsoFrame);
  const neck=pivot(torsoFrame,'Neck',1.532);
  const head=add('head',0,0,0,neck);
  head.children[0].scale.set(1.58,1.34,1.47);
  head.children[0].position.set(0,-.055,.006);
  const arms=[],shoulders=[];
  for(const s of [1,-1]){
    const joint=pivot(torsoFrame,'Shoulder',1.432);
    joint.position.x=s*(f.width+.014);
    shoulders.push(joint);
    const arm=add('upper',0,0,0,joint);
    const elbow=add('lower',0,-.312,.015,arm);
    const hand=add(s===1?'left':'right',0,-.293,.026,elbow);
    elbow.rotation.order='YXZ';
    arm.rotation.z=s*.087;
    if(pockets){
      arm.rotation.set(.078,0,s*.197);
      elbow.rotation.set(-.315,-s*.145,-s*.743,'YXZ');
      hand.visible=false;
    }
    arms.push({arm,elbow,hand});
  }
  const [left,right]=arms;
  const actor={costume:f,root,head,body,hip,stance,chest,neck,spine,shoulders,
    leftArm:left.arm,rightArm:right.arm,leftElbow:left.elbow,rightElbow:right.elbow,
    leftHand:left.hand,rightHand:right.hand};
  attachMotion(actor,spec.leg,cloth,v,f.skirt,serial++);
  return actor;
}
