import * as T from './vendor/three.module.min.js';
import {present,patron,liftWork,artistReflection} from './patrons.js';
import {makeBronze} from './bronze.js';
import {add,box,plane,solid,satin,mapped,caption,shadow,dot} from './studio.js';

const euros=n=>'€'+Math.round(n).toLocaleString('en-GB');
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const PI=Math.PI;

export function createSale(api){
  const {room,player,camera}=api;
  const items=[],gone=new Set(),guests=[],crew=[],stickers=[];
  const baseMat=satin(0xfaf8f1),dark=solid(0x161619),metal=satin(0xd6d2cc,.23,.96),verm=satin(0xe3160b,.44);
  const mark=solid(0xff3025);
  const ray=new T.Raycaster(),aim=new T.Vector2(),hitPos=new T.Vector3();
  const canvas=api.renderer.domElement;
  function lot(id,name,cost,note){
    const g=new T.Group();room.add(g);g.userData.lot={id,name,cost,note};items.push(g);return g;
  }
  const plinth=lot('base','Plinth',73000,'The art world loses its support.');
  box(plinth,baseMat,0,.545,-6.78,2.38,1.05,1.93);
  box(plinth,dark,0,.035,-6.78,2.32,.07,1.87);
  shadow(plinth,0,-6.78,5,3.8,.72);
  shadow(plinth,.83,-7.03,4.2,2.75,.41);
  const stone=api.block(0,-6.78,2.38,1.93);
  const bronze=lot('statue','Self-Made Man',4800000,'Two handlers. Zero questions.');
  const man=makeBronze();bronze.add(man);man.rotation.y=.21;
  bronze.position.set(0,1.074,-6.78);
  shadow(bronze,0,0,2.2,1.5,.65);
  const tag=lot('tag','Attribution',22500,'The artist is now officially unknown.');
  box(tag,solid(0xfffdf4),0,.633,-5.796,1.1,.4,.028);
  caption(tag,'SELF-MADE MAN, 2026',0,.727,-5.776,.97,.077);
  caption(tag,'Bronze, nepotism, inherited wealth.',0,.63,-5.776,1,.054,0,'#252426',400);
  const before=caption(tag,'€4,800,000',0,.534,-5.776,.87,.062);
  const after=caption(tag,'€14,400,000',0,.534,-5.776,.87,.062,0,'#e3160b');
  const guide=lot('curator','Curator',26000,'The buyer has requested a quieter model.');
  const curator=api.human({variant:6,suit:0x171719});
  guide.add(curator.root);guide.position.set(-2.51,0,-5.8);guide.rotation.y=.45;
  curator.rightArm.rotation.x=-.76;
  curator.rightElbow.rotation.x=-.78;
  curator.leftElbow.rotation.x=-.21;
  box(curator.body,dark,.104,1.324,.152,.135,.049,.008);
  caption(curator.body,'CURATOR',.104,1.324,.157,.12,.028,0,'#fff');
  const curatorBlock=api.block(-2.51,-5.8,.4,.4);
  const curShadow=shadow(guide,0,0,1.24,.84,.54);
  const velvet=lot('rope','Exclusivity',142000,'Admission is now free. Nobody comes.');
  for(const s of [-1,1]){
    const x=s*1.72,z=-4.89;
    add(velvet,new T.CylinderGeometry(.104,.153,.06,24),metal,x,.033,z);
    add(velvet,new T.CylinderGeometry(.025,.034,1.07,18),metal,x,.56,z);
    add(velvet,new T.SphereGeometry(.086,20,16),metal,x,1.12,z);
    shadow(velvet,x,z,.81,.56,.58);
  }
  const cord=new T.CatmullRomCurve3([[-1.72,1.05,-4.89],[-.83,.78,-4.89],[0,.685,-4.89],[.83,.78,-4.89],[1.72,1.05,-4.89]].map(p=>new T.Vector3(...p)));
  add(velvet,new T.TubeGeometry(cord,46,.036,10,false),verm);
  const barrier=api.block(0,-4.89,3.39,.08);
  const wallwork=lot('nothing','Nothing',198000,'The collector already owns everything else.');
  box(wallwork,dark,-4.91,2.04,-6,.14,2.7,3.53);
  box(wallwork,solid(0xfdfbf5),-4.836,2.04,-6,.03,2.59,3.425);
  caption(wallwork,'NOTHING.',-4.815,2.04,-6,2.94,.59,PI/2);
  const panel=lot('name','Naming rights',1250000,'The building has been renamed after a bank.');
  caption(panel,'SELF-MADE MAN',-3.61,3.82,-13.93,2.38,.309);
  caption(panel,'A generous loan from his father.',-3.61,3.45,-13.93,2.34,.16,0,'#282826',400);
  const seating=lot('bench','VIP seating',62000,'Please remain standing.');
  box(seating,dark,0,.49,-11.76,3.6,.144,.92);
  for(const s of [-1,1])box(seating,metal,s*1.42,.235,-11.76,.12,.47,.71);
  shadow(seating,0,-11.76,5.1,2.02,.52);
  const bench=api.block(0,-11.76,3.6,.92);
  const sign=lot('lights','Lighting',86000,'The darkness is site-specific.');
  for(const x of [-2.2,0,2.2]){
    add(sign,new T.CylinderGeometry(.314,.29,.43,24),dark,x,4.421,-6.8);
    add(sign,new T.CylinderGeometry(.021,.021,.9,12),dark,x,5,-6.8);
    add(sign,new T.CylinderGeometry(.254,.254,.08,24),solid(0xfffff2),x,4.207,-6.8);
  }
  caption(sign,'LIGHTS',4.925,1.22,-3.38,.75,.178,-PI/2);
  box(sign,dark,4.92,1.51,-3.38,.095,.33,.31);
  box(sign,solid(0xffffee),4.862,1.51,-3.38,.047,.203,.157);
  const flooring=lot('floor','The floor',370000,'The guests have taken to the walls.');
  const grid=new T.GridHelper(10,18,0x64666a,0x434347);
  room.add(grid);grid.position.set(0,.01,-7);
  const voidFloor=plane(room,solid(0x19191b),0,.004,-7,10,14);voidFloor.rotation.x=-PI/2;
  const level=plane(flooring,solid(0xffffff),0,.012,-7,10,14);
  level.rotation.x=-PI/2;level.material.visible=false;
  const roof=plane(sign,solid(0xffffff),0,5.42,-7,10,14);
  roof.rotation.x=PI/2;roof.material.visible=false;
  const crowd=lot('collectors','Private collectors',380000,'A public institution bought the lot.');
  for(const [i,x,z] of [[3,2.41,-5.44],[8,3.43,-9.41],[1,-3.04,-9.8]]){
    const person=api.human({variant:i});crowd.add(person.root);
    person.root.position.set(x,0,z);person.root.rotation.y=x<0?1.32:-1.22;
    guests.push({...person,x,z,block:api.block(x,z,.38,.38),shade:shadow(crowd,x,z,1.3,.86,.54)});
  }
  for(const s of [-1,1]){
    const handler=api.human({variant:s===1?10:4,suit:0x2d3e50});
    room.add(handler.root);handler.leftArm.rotation.x=handler.rightArm.rotation.x=-1.35;
    handler.shade=shadow(room,0,0,1.22,.81,.54);
    handler.shade.visible=handler.root.visible=false;crew.push(handler);
  }

  // The mirror re-renders the room from behind the silvered panel.
  const mirror=lot('reflection','Your reflection',337000,'Congratulations. You no longer have an image problem.');
  const glass=new T.WebGLRenderTarget(api.mobile?320:480,api.mobile?384:576);
  glass.texture.colorSpace=T.SRGBColorSpace;
  glass.texture.repeat.x=-1;glass.texture.offset.x=1;
  box(room,metal,4.934,1.62,-7.56,.108,3.15,2.65);
  const window=plane(room,mapped(glass.texture),4.861,1.62,-7.56,2.5,3,-PI/2);
  const silver=plane(mirror,solid(0xffffff),4.85,1.62,-7.56,2.55,3.05,-PI/2);
  silver.material.visible=false;
  const reflected=api.human({variant:5,suit:0x141418});
  room.add(reflected.root);reflected.root.visible=false;
  caption(room,'THE ARTIST',4.84,3.55,-7.56,2.2,.25,-PI/2);
  reflected.manual=true;
  reflected.dot=dot(reflected.rightHand,-.018,-.084,.07,.059);
  reflected.dot.material.side=T.DoubleSide;
  reflected.roll=add(reflected.leftHand,new T.TorusGeometry(.064,.015,8,24),solid(0xf7eedb),.013,-.089,.061);
  const rcam=new T.PerspectiveCamera();
  let mirrorAt=-1;
  function reflect(){
    if(t-mirrorAt<(player.x>1?.035:.09) || player.x>4.78)return;
    const r=api.renderer;
    const dx=4.861-player.x,eye=camera.position.y;
    if(mirrorAt>=0){
      const vx=-Math.sin(player.yaw),vz=-Math.cos(player.yaw);
      if(vx*dx+vz*(-7.56-player.z)<-1.42)return;
    }
    mirrorAt=t;
    rcam.position.set(room.position.x+4.861+dx,eye,player.z);
    rcam.rotation.y=PI/2;
    const left=player.z+7.56-1.25,bottom=.12-eye;
    rcam.projectionMatrix.makePerspective(left,left+2.5,bottom+3,bottom,dx+.025,45);
    rcam.projectionMatrixInverse.copy(rcam.projectionMatrix).invert();

    reflected.root.visible=!gone.has('reflection');window.visible=false;
    const dest=r.getRenderTarget();r.setRenderTarget(glass);
    r.render(api.scene,rcam);r.setRenderTarget(dest);
    window.visible=true;reflected.root.visible=false;
  }
  const hands=lot('hands','Your hands',925000,'Sold by a show of hands. The last one.');
  caption(hands,'LABOUR',-4.925,1.68,-10.73,2.42,.48,PI/2);
  caption(hands,'Sell your hands.',-4.924,1.213,-10.73,2.1,.23,PI/2,'#191919',400);
  let t=0,time=0,sales=0,active=false,pick=null,fly=null,fall=0,velocity=0,dropped=false,handEnd=0,stampTime=-1;
  let impact=-100,wallAt=Infinity;
  const sticker=lot('sticker','The red dot',1200000,'A record for adhesive.');
  const big=lot('game','The entire game',8400000,'The museum has gone private.');
  const wall=lot('building','Gallery walls',433000,'Collection only. Bring your own van.');
  for(const k of [-1,1]){
    const w=plane(wall,solid(0xffffff),k*4.974,2.75,-7,14,5.5,-k*PI/2);w.material.visible=false;
  }
  const w=plane(wall,solid(0xffffff),0,2.75,-13.971,10,5.5);w.material.visible=false;
  const darkWall=solid(0x343338);
  const back=plane(room,darkWall,0,2.75,-13.985,10,5.5);
  const reserve=plane(room,solid(0x222225),0,2.75,-13.965,10,5.5);
  // Show the price under a free mouse. Camera drags and keyboard input
  // give the aim back to the central dot, as do touch and pointer lock.
  let hoverX,hoverY;
  function clearHover(){hoverX=hoverY=undefined}
  canvas.addEventListener('pointermove',e=>{
    if(!active||document.pointerLockElement||e.buttons||e.pointerType!=='mouse'){
      clearHover();return;
    }
    hoverX=e.clientX;hoverY=e.clientY;
  });
  canvas.addEventListener('pointerleave',clearHover);
  canvas.addEventListener('pointerdown',clearHover);
  document.addEventListener('pointerlockchange',clearHover);
  document.addEventListener('keydown',clearHover);
  function reset(){
    gone.clear();impact=-100;wallAt=Infinity;fly=null;reflected.resetMotion();fall=velocity=0;dropped=false;handEnd=0;t=time=sales=0;stampTime=mirrorAt=-1;
    pick=null;clearHover();
    for(const g of items)g.visible=true;
    for(const st of stickers){st.parent?.remove(st);st.geometry.dispose()}
    stickers.length=0;
    bronze.position.set(0,1.074,-6.78);bronze.rotation.set(0,0,0);
    bronze.userData.lot.cost=4800000;
    guide.position.set(-2.51,0,-5.8);guide.rotation.set(0,.45,0);curShadow.visible=true;
    tag.position.y=0;before.visible=true;after.visible=false;
    for(const g of guests){g.root.position.set(g.x,0,g.z);g.root.rotation.z=0;g.shade.visible=true;g.lastClap=-1}
    for(const c of crew)c.root.visible=c.shade.visible=false;
    curatorBlock.active=barrier.active=stone.active=bench.active=true;
    for(const g of guests)g.block.active=true;
    voidFloor.visible=grid.visible=reserve.visible=back.visible=false;
    window.material.color.set(0xe3e6e9);
  }
  function finish(won,title,text){
    active=false;
    api.finish({won,title,text,score:euros(sales)});
  }
  function exitOffer(){
    if(!active||gone.size<6||time>=60||gone.has('hands'))return false;
    active=false;
    api.finish({won:true,title:'Not for sale.',
      text:'You walked away from €8,400,000. Admission remains free. The museum has invoiced you for the exit.',
      score:euros(sales),refused:true});
    return true;
  }
  function price(g){return g.userData.lot}
  function sell(g){
    if(!active||handEnd>0)return;
    const {id,cost,name,note}=price(g);
    if(gone.has(id))return;
    if(id==='game'){
      sales+=cost;
      finish(true,'THIS EXPERIENCE IS NOW PRIVATELY OWNED.','A Swiss collector has acquired the entire game for €8,400,000. This experience is no longer accessible to the public.');return;
    }
    gone.add(id);sales+=cost;api.sound('coin');api.stamp();
    if(id==='base'){
      tag.position.y=-.428;
      if(!gone.has('statue')){fall=1;price(bronze).cost*=3}
      else stone.active=false;
    }else if(id==='rope')barrier.active=false;
    else if(id==='bench')bench.active=false;
    else if(id==='floor'){wallAt=t;voidFloor.visible=grid.visible=true;for(const g of guests)g.block.active=false}
    else if(id==='collectors'){for(const g of guests)g.block.active=false}
    else if(id==='building'){reserve.visible=true}
    else if(id==='lights')api.dim(true);
    else if(id==='hands'){api.hands(false);handEnd=3}
    else if(id==='reflection')window.material.color.set(0xbabeca);
    else if(id==='curator'||id==='statue'){
      if(fly){fly.obj.visible=false}
      fly={obj:g,start:g.position.clone(),time:0};crew.forEach(c=>c.root.visible=true);
      if(id==='statue'){fall=0;if(gone.has('base'))stone.active=false}
      if(id==='curator')curatorBlock.active=curShadow.visible=false;
    }
    if(id!=='curator'&&id!=='statue')g.visible=false;
    if(!gone.has('sticker')){
      const st=dot(sticker,hitPos.x,hitPos.y,hitPos.z,.107);
      st.position.y=Math.max(.035,st.position.y);stickers.push(st);
    }
    if(gone.size===6&&!gone.has('hands'))api.target({x:0,y:2.55,z:.34,label:'EXIT'});
    stampTime=t;
    api.message(name+'   +'+euros(cost)+'\n'+note,2.4);
  }
  // Measure reach on the floor, so looking up still lets you sell a ceiling light.
  let approach='';
  function find(clientX,clientY){
    approach='';
    if(clientX===undefined)aim.set(0,0);
    else{
      const rect=canvas.getBoundingClientRect();
      aim.set(2*(clientX-rect.left)/rect.width-1,1-2*(clientY-rect.top)/rect.height);
      if(Math.abs(aim.x)>1||Math.abs(aim.y)>1)return null;
    }
    ray.setFromCamera(aim,camera);ray.far=10;
    // Groups contain nested meshes; query only active inventory.
    const all=ray.intersectObjects(items.filter(g=>g.visible&&!gone.has(price(g).id)),true);
    for(const h of all){
      let m=h.object;if(m.material?.map && m.material.opacity<.85)continue;
      while(m.parent!==room&&m.parent)m=m.parent;
      if(!m.userData.lot)continue;
      if(m===sticker && t-stampTime<.42)continue;
      const gap=Math.hypot(h.point.x-camera.position.x,h.point.z-camera.position.z)-2.34;
      if(gap>0){
        approach='Walk closer  ·  '+price(m).name+'  ·  '+(Math.ceil(gap*10)/10).toFixed(1)+' m';
        return null;
      }
      hitPos.copy(h.point);hitPos.x-=room.position.x;
      return m;
    }
    return null;
  }
  function tick(dt){
    t+=dt;
    present(curator,player,t,dt,t-impact,gone.has('curator'));
    for(let j=0;j<guests.length;j++){
      if(crowd.visible)patron(guests[j],j,t,dt,player,impact,wallAt,stampTime,api.sound);
    }
    if(!active)return;
    time+=dt;
    if(fly&&liftWork(crew,fly,guide,dt,t)){
      fly.obj.visible=false;
      for(const c of crew)c.root.visible=c.shade.visible=false;
      fly=null;
    }
    if(fall){
      velocity-=dt*9.81;bronze.position.y+=velocity*dt;
      if(bronze.position.y<=.028){
        bronze.position.y=.028;velocity=-velocity*.22;
        if(!dropped){
          impact=t;api.sound('crash');api.message('THE FALL OF CAPITALISM\nRevalued at €14,400,000.',3);
          before.visible=false;after.visible=true;dropped=true;
        }
        if(velocity<.28)fall=0;
      }
    }
    for(const st of stickers)st.quaternion.copy(camera.quaternion);
    if(handEnd>0){
      handEnd-=dt;
      if(handEnd<=0)finish(false,'Hands off.','You sold your hands. The gallery has hired an unpaid intern to finish the job.');return;
    }
    if(time>=60){finish(false,'Bankrupt.','The liquidator opens his first solo show tomorrow. You’re not on the list.');return}
    if(Math.ceil(60-time)!==Math.ceil(60-time+dt)&&time>51)api.sound('tick');
    artistReflection(reflected,player,t,dt,stampTime,gone.has('hands'));
    reflect();
    pick=find(hoverX,hoverY);
    const available=gone.size>=6;
    const chosen=pick&&price(pick);
    const verb=hoverX===undefined?'Sell ':'Click to sell ';
    let hint=chosen?verb+chosen.name.replace(/^The /,'the ').replace(/^Your /,'your ')+'  ·  '+euros(chosen.cost):approach||'Get closer and aim at a work';
    if(api.alt && chosen)hint=chosen.note;
    if(available)hint=(api.mobile?'Tap Sell':'Press E')+' to accept €8,400,000 · Walk out to refuse';
    api.hud({label:'Sales',value:euros(sales),detail:Math.max(0,Math.ceil(60-time))+'s   ·   '+Math.min(6,gone.size)+' / 6 sold',hint,progress:1-time/60});
  }
  reset();
  return {start(){reset();api.target(null);active=true;api.message('Sell six things. The buyer is waiting.',2.4)},stop(){active=false;reset();api.dim(false);api.hands(true)},
    tick,exitOffer,action(clientX,clientY,source){
      if(!active)return;
      // A double-click on the sixth lot must never sign the contract.
      if(gone.size>=6){
        if(source==='E'||source==='touch')sell(big);
        else api.message(api.mobile?'Use Sell to accept. Walk out to refuse.':'Press E to accept. Walk out to refuse.',1.8);
      }else {
        const g=find(clientX,clientY);
        if(g)sell(g);
        else api.message(approach?'Even your influence has limits.':'Aim at an object, the floor, or even a guest.',1.55);
      }
    }};
}
