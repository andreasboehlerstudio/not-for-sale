import * as T from './vendor/three.module.min.js';
import {add,box,plane,tex,solid,satin,mapped,wash,halo,caption,shadow,dot,lightScene} from './studio.js';
import {galleryMotion} from './atrium.js';
import {printCanvas} from './editions.js';
import {human} from './people.js';

const half=Math.PI/2;
export const centres=[-10,0,10];
export const names=['Sold.','Estate Sale','Feed the Artist'];
export const entry={x:0,z:13.9,yaw:0,pitch:.115};
export function buildMuseum(scene){
  lightScene(scene);
  const foyer=new T.Group();scene.add(foyer);
  const rooms=[],obstacles=[],badges=[],doors=[],lamps=[];
  const charcoal=satin(0x171719),steel=satin(0xd5d5d4,.21,.92);
  const bone=solid(0xfaf9f6),recess=solid(0xb5b3ac),black=solid(0x191918),red=solid(0xff3025);
  const wall=mapped(tex(1024,640,(c,w,h)=>{
    wash(c,w,h,[[0,'#b3b0a9'],[.052,'#dad8d3'],[.27,'#f2f1ee'],[.66,'#f6f5f2'],[.93,'#e5e3dd'],[1,'#c7c5c0']]);
    wash(c,w,h,[[0,'#342b2544'],[.04,'#30241d09'],[.09,'#fff0'],[.91,'#fff0'],[.97,'#2b211b0a'],[1,'#302a2341']],false);
    for(const x of [.21,.51,.79])halo(c,w*x,h*.55,w*.235,h*.79,[[0,'#ffffffe6'],[.54,'#ffffff8e'],[1,'#ffffff00']]);
  },4));
  const concrete=mapped(tex(1536,1536,(c,w,h)=>{
    wash(c,w,h,[[0,'#a8a59e'],[.015,'#ceccc6'],[.17,'#e0dfd9'],[.5,'#ecebe7'],[.98,'#dad9d4'],[1,'#b5b4ac']]);
    wash(c,w,h,[[0,'#23190762'],[.02,'#23190715'],[.07,'#fff0'],[.95,'#fff0'],[1,'#23190744']],false);
    for(let i=0;i<8;i++){
      c.fillStyle='#48433a28';c.fillRect(0,i*h/8,w,1.3);
      c.fillStyle='#ffffff4a';c.fillRect(0,i*h/8+1.3,w,1.6);
      if(i<5){
        c.fillStyle='#48433a32';c.fillRect(i*w/5,0,1.5,h);
        c.fillStyle='#ffffff4f';c.fillRect(i*w/5+1.5,0,1.3,h);
      }
    }
    for(const z of [.16,.49,.79])halo(c,w*.48,h*z,w*.51,w*.32,[[0,'#ffffff77'],[1,'#ffffff00']]);
  },12));
  const terrazzo=mapped(tex(3072,1664,(c,w,h)=>{
    wash(c,w,h,[[0,'#b5b2ab'],[.018,'#d7d4cb'],[.15,'#e2e1db'],[.64,'#d5d3cb'],[1,'#cbc9c3']]);
    for(let i=0;i<15;i++){
      const x=w*i/15,y=h*i/8;
      c.fillStyle='#514c452d';c.fillRect(x,0,1.3,h);c.fillRect(0,y,w,1.3);
      c.fillStyle='#fff5';c.fillRect(x+1.3,0,1.6,h);c.fillRect(0,y+1.3,w,1.6);
    }
    c.filter='blur(4px)';
    for(let j=0;j<3;j++){
      const x=w*(j+.5)/3;
      halo(c,x,-32,443,550,[[0,'#fffefce1'],[1,'#fafaf500']]);
      for(let a=0;a<3;a++)for(let b=0;b<4;b++){
        const X=x-405+a*216+b*43,Y=285+b*218;
        c.fillStyle=j===1?'rgba(255,255,249,.63)':'rgba(255,255,250,.49)';
        c.beginPath();c.moveTo(X,Y);c.lineTo(X+202,Y);c.lineTo(X+242,Y+203);c.lineTo(X+40,Y+203);c.fill();
      }
    }
  },10));
  const floor=plane(foyer,terrazzo,0,0,8,30,16);floor.rotation.x=-half;
  const ceiling=solid(0xe5e4de);
  function track(parent,x,y,z,width,count){
    box(parent,black,x,y,z,width,.045,.045);
    const head=new T.CylinderGeometry(.076,.076,.24,16);
    for(let i=0;i<count;i++){
      const X=x+width*((i+.5)/count-.5);
      box(parent,black,X,y-.078,z,.036,.13,.033);
      const m=add(parent,head,charcoal,X,y-.205,z);
      m.rotation.z=(i%2?1:-1)*.37;m.rotation.x=.58;
      const light=add(m,new T.CircleGeometry(.066,18),bone,0,-.122,0);
      light.rotation.x=half;
    }
  }
  function glass(parent,x,y,z,w,d){
    box(parent,solid(0xffffff),x,y,z,w,.06,d);
    for(let i=0;i<=3;i++)box(parent,ceiling,x-w/2+w*i/3,y-.1,z,.105,.25,d);
    for(let i=0;i<=4;i++)box(parent,ceiling,x,y-.1,z-d/2+d*i/4,w+.1,.25,.115);
  }
  box(foyer,ceiling,0,8.94,8,30,.14,16);
  for(const x of centres)glass(foyer,x,8.83,8,7.4,11.4);
  for(const x of [-15,-5,5,15])box(foyer,solid(0xdfded9),x,8.66,8,.35,.55,16);
  plane(foyer,wall,0,4.45,16,30,8.9,Math.PI);
  for(const s of [-1,1]){
    plane(foyer,wall,s*15,4.45,8,16,8.9,-s*half);
    for(let i=0;i<5;i++){
      box(foyer,recess,s*14.95,4.75,2.4+i*2.85,.14,7.36,2.76);
      box(foyer,solid(0xfffefa),s*14.858,4.75,2.4+i*2.85,.05,7.19,2.64);
    }
    for(const y of [1.09,5.75])box(foyer,bone,s*14.83,y,8,.35,.13,14.4);
  }
  const header=mapped(tex(2048,384,(c,w,h)=>{
    wash(c,w,h,[[0,'#cbc9c1'],[.13,'#ebeae4'],[.51,'#f6f5f2'],[1,'#f7f6f2']]);
    for(let i=0;i<3;i++)halo(c,w*(i+.5)/3,h*.75,w*.225,h*1.1,[[0,'#fff'],[1,'#fff0']]);
  },3));
  plane(foyer,header,0,6.225,.38,30,5.35);
  for(const [x,w] of [[-14.1,1.8],[-5,3.6],[5,3.6],[14.1,1.8]]){
    box(foyer,solid(0xd4d2cc),x,1.775,.18,w,3.55,.4);
    plane(foyer,mapped(tex(16,256,(c,w,h)=>wash(c,w,h,[[0,'#f8f7f4'],[.6,'#efeee9'],[.96,'#dbdad4'],[1,'#b3b1a9']]))),x,1.775,.39,w,3.55);
  }
  const titleMap=tex(4096,610,(c,w,h)=>{
    c.font='bold 564px Arial, Helvetica, sans-serif';c.letterSpacing='-24px';c.fillStyle='#0c0c0b';c.fillText('NOT FOR SALE',-26,516,3910);
    c.fillStyle='#ff3025';c.beginPath();c.arc(3987,469,49,0,Math.PI*2);c.fill();
  });
  const sign=plane(foyer,mapped(titleMap,{transparent:true,depthWrite:false}),0,6.96,.415,17.4,2.59);
  sign.renderOrder=3;
  caption(foyer,'An exhibition made possible by money.',0,5.29,.418,9.3,.46,0,'#171715',500);
  // Three prints on the rear wall, read from left to right when facing +Z.
  caption(foyer,'PRIVATE COLLECTION',0,5.64,15.92,12.25,1.14,Math.PI);
  caption(foyer,'Artist’s proofs. Please do not touch the insurance.',0,4.76,15.92,7.8,.34,Math.PI,'#222',400);
  const frames=[],live=[];
  function target(object,code){
    object.userData.wing=code;
    live.push(object);
    return object;
  }
  for(let i=0;i<3;i++){
    const x=(1-i)*3.94,y=2.55;
    box(foyer,recess,x-.036,y-.056,15.983,2.77,3.65,.018);
    box(foyer,charcoal,x,y,15.913,2.75,3.63,.143);
    const art=target(plane(foyer,solid(0xffffff),x,y,15.837,2.64,3.52,Math.PI),6+i);
    const seal=dot(foyer,x-1.54,y-1.46,15.925,.063,Math.PI);
    frames.push({art,seal,serial:undefined});
  }
  function hang(i,serial){
    const frame=frames[i];if(frame.serial===serial)return;
    const source=printCanvas(i,serial);
    if(!serial){
      const ctx=source.getContext('2d');
      ctx.filter='grayscale(1) contrast(.65) brightness(1.09)';
      ctx.drawImage(source,0,0);ctx.filter='none';
      ctx.fillStyle='#faf9f2';ctx.fillRect(131,306,338,70);
      ctx.textAlign='center';ctx.font='bold 31px Arial';ctx.letterSpacing='-1px';
      ctx.fillStyle='#161616';ctx.fillText('ON RESERVE',300,352);
    }
    const texture=new T.CanvasTexture(source);texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    frame.art.material.map?.dispose();
    frame.art.material.map=texture;frame.art.material.needsUpdate=true;
    frame.seal.visible=!!serial;frame.serial=serial;
  }
  const thresholds=[];
  for(const [i,x] of centres.entries()){
    const room=new T.Group();room.position.x=x;rooms.push(room);scene.add(room);
    const base=plane(room,concrete,0,0,-7,10,14);base.rotation.x=-half;
    const back=plane(room,wall,0,2.75,-14,10,5.5);
    const roof=box(room,ceiling,0,5.56,-7,10,.12,14);
    glass(room,0,5.47,-7,4.35,7.46);
    for(const s of [-1,1]){
      plane(room,wall,s*5,2.75,-7,14,5.5,-s*half);
      plane(room,wall,s*4.1,1.775,-.017,1.8,3.55,Math.PI);
      box(room,recess,s*4.976,.037,-7,.025,.05,14);
    }
    plane(room,wall,0,4.525,-.017,10,1.95,Math.PI);
    caption(room,'←   ATRIUM',0,4.04,-.04,2,.29,Math.PI);
    box(foyer,recess,x,3.575,.18,6.4,.052,.398);
    for(const z of [-2.7,-8.7,-12.1])track(room,0,5.13,z,9.76,6);
    const strip=plane(foyer,red,x,.007,.16,6.38,.043);strip.rotation.x=-half;
    const name=names[i].toUpperCase();
    const label=caption(foyer,'0'+(i+1)+'   '+name,x,4.076,.42,6.36,.584);
    doors.push(label);
    const m=dot(foyer,x+([1.62,2.6,3.15][i]),4.02,.446,.09);badges.push(m);m.visible=false;
    const threshold=box(foyer,solid(0x111111),x,1.975,.39,6.4,4.6,.02);
    threshold.material.visible=false;threshold.userData.wing=i;thresholds.push(threshold);
    lamps.push({back,base,roof});
  }
  const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stack=[];
  let knot,proximity=0;
  // Two installations flank the entrance without closing the central aisle.
  for(const s of [-1,1]){
    const x=s*5.05,z=3.64;
    const pedestal=satin(0xf7f5f0);
    target(box(foyer,pedestal,x,.636,z,1.16,1.225,1.16),s<0?4:5);
    box(foyer,charcoal,x,.025,z,1.09,.05,1.09);
    shadow(foyer,x,z,3.83,2.77,.68);
    shadow(foyer,x+.87,z-.49,3.5,2.3,.38);
    shadow(foyer,x,z,1.1,.94,.46,1.255);
    obstacles.push({x,z,w:1.22,d:1.22});
    const label=box(foyer,bone,x,.856,z+.586,.51,.21,.016);
    caption(foyer,s===1?'TAX RELIEF':'CASH FLOW',x,.889,z+.6,.423,.058);
    caption(foyer,'Private collection',x,.81,z+.6,.39,.039,0,'#333',400);
    if(s===-1){
      const shape=add(foyer,new T.TorusKnotGeometry(.521,.169,160,20,2,3),satin(0xfc1b0e,.144,.32),x,2.054,z);
      knot=target(shape,4);shape.rotation.set(-.04,-.27,-.6);
    }else{
      const positions=[[-.05,1.5,.04,.65,.29,.49,.052],[.092,1.952,-.022,.51,.246,.44,-.18],[-.08,2.405,.04,.454,.273,.37,.31],[.05,2.825,-.01,.31,.217,.27,-.16]];
      for(const [dx,y,dz,w,h,d,r] of positions){
        const pebble=add(foyer,new T.SphereGeometry(1,36,22),steel,x+dx,y,z+dz);
        stack.push({pebble,x:x+dx,y,r});target(pebble,5);pebble.scale.set(w,h,d);pebble.rotation.z=r;
      }
    }
  }
  for(const s of [-1,1]){
    const x=s*10.9,z=8.5;
    for(const end of [-1,1])box(foyer,charcoal,x+end*1.4,.24,z,.095,.48,.66);
    box(foyer,satin(0x342c28),x,.517,z,3.55,.12,.765);
    shadow(foyer,x,z,4.88,2.12,.6);obstacles.push({x,z,w:3.56,d:.76});
  }
  const visitors=[];
  for(const [i,x,z,a] of [[30,-4.41,7.16,.22],[4,-12.52,4.37,-1.34],[2,-13.49,4.68,1.89],[1,6.55,4.42,-2.36],[8,8.85,1.5,2.86],[10,12,10.75,.7],[9,-11.65,7,1.92]]){
    const person=human({variant:i,pockets:i===30});
    person.root.position.set(x,0,z);person.root.rotation.y=a;
    const shade=shadow(foyer,x,z,1.1,.74,.57);foyer.add(person.root);
    if(i===30){
      const coat=target(box(person.root,solid(0x000000),0,.87,0,.61,1.42,.42),3);
      const face=target(box(person.root,solid(0x000000),0,1.73,0,.4,.46,.4),3);
      coat.material.visible=face.material.visible=false;
    }else{
      person.leftArm.rotation.x=-.13;
      person.leftElbow.rotation.x=i%2?-.72:-.14;
      person.rightElbow.rotation.x=i%2?-.19:-.99;
      person.rightElbow.rotation.y=.23;
    }
    const block={x,z,w:.33,d:.33};obstacles.push(block);
    visitors.push(Object.assign(person,{i,block,shade,x,z,clock:0,walk:0}));
  }
  return {foyer,sign,rooms,obstacles,badges,doors,thresholds,lamps,targets:[...thresholds,...live],hang,
    tick(t,dt,p){
      galleryMotion(visitors,t,dt,p);
      if(quiet)return;
      // The top stone lifts first. The stack settles onto its plinth as the
      // visitor steps away. All movement stays inside the existing footprint.
      const distance=Math.hypot(p.x-5.05,p.z-3.64);
      const near=1-T.MathUtils.smoothstep(distance,1.35,5.3);
      proximity=T.MathUtils.damp(proximity,near,3.8,dt);
      for(let j=1;j<stack.length;j++){
        const {pebble,x,y,r}=stack[j],phase=t*1.22+j*.77;
        pebble.position.y=y+proximity*j*(.193+.034*Math.sin(phase));
        pebble.position.x=x+.092*proximity*Math.cos(phase);
        pebble.rotation.z=r+.18*proximity*Math.sin(phase);
      }
      const close=1-T.MathUtils.smoothstep(Math.hypot(p.x+5.05,p.z-3.64),1.5,6);
      knot.rotation.y+=dt*(.115+.57*close);
      knot.rotation.x=-.04+.13*Math.sin(.63*t);
      knot.position.y=2.107+.027*Math.sin(t*1.07);
    }};
}
