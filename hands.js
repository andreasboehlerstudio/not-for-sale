import * as T from './vendor/three.module.min.js';
import {createCoffin} from './coffin.js';
import {tailoredHand} from './glove.js';
import {add,satin,lightScene} from './studio.js';

export function createHands(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.012,4);
  lightScene(scene);scene.background=null;
  const paper=satin(0xf4eee1),wax=satin(0xfe2111,.34);
  const hands=new T.Group();scene.add(hands);
  const coffin=createCoffin();scene.add(coffin.root);
  const tray=new T.Group();hands.add(tray);
  const arms=[];
  for(const s of [-1,1]){
    const hand=new T.Group();hands.add(hand);arms.push(hand);
    hand.scale.x=s;
    hand.userData.pose=tailoredHand(hand,s);
  }
  const [left,right]=arms;
  const sticker=new T.Group();right.add(sticker);sticker.position.set(-.098,.097,-.008);
  sticker.rotation.set(-.18,-.21,.12);
  const sheet=add(sticker,new T.CylinderGeometry(.052,.052,.0016,48),wax);
  sheet.rotation.x=Math.PI/2;
  const roll=new T.Group();left.add(roll);roll.position.set(-.072,.081,-.036);
  roll.rotation.set(.48,.1,.97);
  const ring=new T.Shape();
  ring.absarc(0,0,.077,0,Math.PI*2,false);
  const hole=new T.Path();hole.absarc(0,0,.045,0,Math.PI*2,true);ring.holes.push(hole);
  add(roll,new T.ExtrudeGeometry(ring,{depth:.077,bevelEnabled:false,curveSegments:32}),paper,0,0,-.0385);
  const inside=add(roll,new T.CylinderGeometry(.0449,.0449,.0771,48,1,true),satin(0x8c633e));
  inside.material.side=T.DoubleSide;inside.rotation.x=Math.PI/2;
  for(let i=0;i<7;i++){
    const geo=new T.RingGeometry(.00001,.03,48,8),p=geo.attributes.position;
    for(let j=0;j<p.count;j++){
      const t=-p.getX(j)/.077+i*Math.PI*2/7;
      p.setXYZ(j,.0776*Math.sin(t),.0776*Math.cos(t),p.getY(j));
    }
    geo.computeVertexNormals();add(roll,geo,wax);
  }
  const uniform=hands;
  const trayState={lift:0,tiltX:0,tiltZ:0};
  const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const {smoothstep,clamp,lerp}=T.MathUtils;
  let stamp=1,hidden=false,rollTarget=.97,examining=0,motion=0,raise=0,previous=-1;
  let land=0,ground=true,lastYaw=null,lag=0,strafe=0;
  const rest=new T.Vector3(.189,-.132,-.344);
  function show(which,player,dt,t,walk,alt,funeral){
    const amount=which===1?funeral.amount:0;
    coffin.update(amount,funeral.round,t,camera.aspect);
    const sale=which===0,food=which===2;
    const ease=1-Math.exp(-dt*12);
    if(which!==previous){
      previous=which;stamp=1;lag=strafe=examining=land=0;
      motion=0;lastYaw=null;raise=0;
    }
    motion=lerp(motion,clamp(player.speed/3.5,0,1.28),ease);
    raise=lerp(raise,1,1-Math.exp(-dt*14));
    const yaw=player.yaw-(lastYaw??player.yaw);
    lastYaw=player.yaw;
    lag=lerp(lag,clamp(yaw/Math.max(.001,dt),-3,3),ease);
    strafe=lerp(strafe,clamp(player.right/4,-1,1),ease);
    if(player.grounded&&!ground)land=1;
    ground=player.grounded;
    land=Math.max(0,land-dt*3.1);
    const dip=quiet?0:Math.sin(land*Math.PI)*land*.043;
    const inertia=quiet?0:lag*.006-strafe*.013;
    roll.visible=sale;
    sticker.visible=sale&&(stamp>.47||stamp<.28);
    hands.visible=!hidden && amount<.24 && (sale||food||motion>.02);
    if(!hands.visible)return;
    // Draw back, press the dot, let the wrist recover, then expose the next one.
    stamp=Math.min(1,stamp+dt*2.39);
    const pulse=smoothstep(stamp,.027,.292)*(1-smoothstep(stamp,.32,.906));
    const flick=Math.sin(stamp*2*Math.PI)*(1-stamp);
    roll.rotation.z=lerp(roll.rotation.z,rollTarget,1-Math.exp(-dt*11));
    sticker.scale.setScalar(stamp<.47?1:.08+.92*smoothstep(stamp,.47,.69));
    examining=lerp(examining,alt&&sale?1:0,1-Math.exp(-dt*15));
    const step=quiet?0:Math.sin(walk)*.018*motion;
    const breath=quiet?0:Math.sin(t*1.95)*.003;
    const spread=Math.max(.56,Math.min(1,camera.aspect/1.49));
    const small=camera.aspect<.87;
    const lift=trayState.lift;
    tray.visible=food;
    tray.position.set(0,-.16+breath+lift*.287,-.603+.123*lift);
    tray.rotation.set(trayState.tiltX+.078,0,trayState.tiltZ+step*.5);
    for(let j=0;j<arms.length;j++){
      const h=arms[j],s=j?1:-1;
      const inspect=j?examining*(1-pulse):0;
      h.userData.pose(food?'tray':sale?'sale':'walk');
      if(food){
        // Anchor both palms to the underside so the grip survives tilting,
        // walking and lifting, including on narrow screens.
        h.position.set(s*.187,-.064,.078).applyQuaternion(tray.quaternion).add(tray.position);
        h.rotation.set(-.31,0,s*.3);
        h.quaternion.premultiply(tray.quaternion);
      }else{
        const y=sale?-.236:-.302-.113*(1-motion);
        const swing=step*s;
        h.position.set(s*(j?.309:.29)*spread+(j?-pulse*.148:.012*flick),
          y+swing+breath+(j?pulse*.101:-pulse*.018),-.407-swing*1.32-(j?pulse*.233:0));
        h.position.lerp(rest,inspect);
        h.rotation.set((j?.03+.11*flick:.24-.07*pulse)-swing*2.1,
          -s*.11+.38*inspect+.069*pulse,s*.072+step*1.33+(j?.15*flick:.041*pulse));
        h.rotation.z+=.084*inspect;
      }
    }
    const narrow=Math.max(0,Math.min(1.5,1.15*(1/camera.aspect-.95)));
    uniform.position.x=inertia*(food?.4:1);
    uniform.rotation.z=inertia*.42;
    uniform.position.z=food?-.42*narrow:(small?-.16:0);
    uniform.position.y=(food?narrow*(-.075+.086*lift):(small?-.075:0))-dip;
    if(!quiet)uniform.position.y-=.151*(1-raise)+.19*amount;
  }
  return {scene,trayState,mountTray(obj){tray.add(obj)},stamp(){stamp=0;rollTarget+=Math.PI*2/7},
    hide(v){hidden=v},update:show,
    resize(w,h){camera.aspect=w/h;camera.updateProjectionMatrix()},
    render(renderer){
      if(!hands.visible&&!coffin.root.visible)return;
      renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,camera);renderer.autoClear=true;
    }};
}
