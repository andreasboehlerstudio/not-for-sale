import * as T from './vendor/three.module.min.js'
import { reception } from './feast-props.js'

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const smooth=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const artist={x:0,z:-12.5}
const liftDuration=2

export function createFeast(api) {
  const {room,player:p,tray}=api
  const {snack,crumbs,painter,bite,artistPlate,flute,tables,plinths}=reception(api)
  const social=[],hunters=[]
  let time=0,elapsed=0,playing=false,ending='',timer=0,stolen=null
  let energy=1,tap=0,lock=0,slide=0,turn=0,sway=0,yaw=0,right=0
  let threat=false,lastPrompt=-10,lastWarning=-10,lastHUD='',lastClink=-10

  // Twenty-four guests cluster around six drinks tables. Keep the inner
  // lane passable, leaving a moving pair of collectors in each gap.
  tables.forEach(({x,z,side},index)=>{
    for(let i=0;i<4;i++){
      const a=i*Math.PI*.5+.52+Math.sin(index*3.1+i)*.16
      const position={x:x+.847*Math.cos(a),z:z+.862*Math.sin(a)}
      const actor=api.human({variant:index*4+i})
      actor.root.position.set(position.x,0,position.z)
      actor.root.rotation.y=Math.atan2(x-position.x,z-position.z)+.24*Math.sin(i+index)
      actor.root.scale.setScalar(.928+.092*Math.cos(i*3+index))
      room.add(actor.root)
      api.shadow(position.x,position.z,.91,.72,.56)
      api.block(position.x,position.z,.32,.32)
      const glass=(i+index)%2===0 ? flute.clone() : null
      if(glass){
        actor.rightHand.add(glass)
        glass.userData.grip=new T.Vector3(0,-.074,.039)
      }
      social.push({actor,glass,phase:2.41*i+index,side,table:index,seat:i})
    }
  })

  for(let wave=0;wave<3;wave++)for(const side of [-1,1]){
    const actor=api.human({variant:24+hunters.length})
    const x=side*[1.69,1.97,1.34][wave],z=[-3.05,-6.47,-10.65][wave]+side*.12
    actor.root.position.set(x,0,z)
    actor.root.rotation.y=-side*.86
    room.add(actor.root)
    const shade=api.shadow(x,z,1.05,.82,.6)
    const arm=side===1?actor.rightArm:actor.leftArm
    const hand=side===1?actor.rightHand:actor.leftHand
    hunters.push({actor,home:{x,z},side,wave,arm,hand,shade,reach:0,grab:0,missed:false,watch:0,missedAt:null,grip:new T.Vector3(0,-.094,.019)})
  }
  const stolenBite=snack.clone()
  stolenBite.position.set(0,-.146,.025)

  const S=T.MathUtils.smoothstep
  const beat=(t,a,b,c,d)=>S(t,a,b)-S(t,c,d)
  const wrist=new T.Quaternion(), leftPad=new T.Vector3(), rightPad=new T.Vector3(), lips=new T.Vector3()
  function poseSpine(actor,lean,twist,roll){
    actor.spine?.rotation.set(lean,twist,roll,'YXZ')
  }

  // A table has one conversation clock. Its four speakers take turns,
  // listeners follow the current speaker, and the toasts end with a hold.
  function mingle({actor,glass,phase,side,table,seat}){
    const t=time+phase
    const clock=time*(.92+.029*table)+table*1.73
    const turn=Math.floor(clock/2.84), u=clock-turn*2.84
    const talking=turn%4===seat
    const emphasis=beat(u,.06,.52,1.88,2.52)
    const gesture=talking?emphasis:0
    const style=(seat+table+Math.floor(turn/4))%3
    const response=talking?0:beat(u,.85,1.07,1.16,1.51)+.48*beat(u,1.53,1.71,1.78,2.04)
    const toast=beat(clock%11.36,8.76+.06*seat,9.52+.06*seat,10.03+.06*seat,11.27)
    const focus=(id)=>{
      const other=id%4===seat?(id+1)%4:id%4
      const friend=social[table*4+other].actor.root.position
      const here=actor.root.position
      return clamp(angle(Math.atan2(friend.x-here.x,friend.z-here.z)-actor.root.rotation.y),-.81,.81)
    }
    const look=T.MathUtils.lerp(focus(turn+3),focus(turn),S(u,0,.61))
    const laugh=style===2 && !talking ? beat(u,1.68,1.94,2.07,2.61) : 0
    const playerNear=playing ? 1-S(distance(p,actor.root.position),.8,2.3) : 0
    const glance=clamp(angle(Math.atan2(p.x-actor.root.position.x,p.z-actor.root.position.z)-actor.root.rotation.y),-1,1)
    const attention=T.MathUtils.lerp(look,glance,playerNear)
    poseSpine(actor,.026+.077*gesture-.084*laugh,.30*attention,.036*Math.sin(t*.92)+side*.026*gesture)
    actor.head.rotation.set(.05+.16*response-.19*laugh+.032*Math.sin(6*t)*gesture,
      .69*attention+.086*Math.sin(t*1.44),.038*Math.sin(t*.98)-side*.09*response,'YXZ')
    const flick=Math.sin(6*u+.4*seat)*gesture
    const lift=gesture*[.91,.56,1.03][style]+.08*response
    actor.leftArm.rotation.set(-.087-.35*lift-.15*flick,-.2*lift,.13+.29*lift,'YXZ')
    actor.leftElbow.rotation.set(-.21-1.10*lift+.17*flick,-.53*lift,-.21*lift,'YXZ')
    actor.leftHand.rotation.set(-.19*flick,.34*lift,-.16*lift+.07*flick)
    if(glass){
      actor.rightArm.rotation.set(-.23-.67*toast-.068*gesture,.15+.17*toast,-.16+.048*Math.sin(t),'YXZ')
      actor.rightElbow.rotation.set(-1.27-.13*toast-.095*Math.sin(t*1.09),.24+.17*toast,.055,'YXZ')
      actor.rightHand.rotation.x=.095+.08*toast
      // Cancel the whole chain including torso lean, not just elbow pitch.
      actor.rightHand.getWorldQuaternion(wrist)
      glass.quaternion.copy(wrist.invert())
      glass.position.set(0,-.056,0).applyQuaternion(glass.quaternion).add(glass.userData.grip)
    }else{
      const answer=style===1?gesture:.41*gesture
      actor.rightArm.rotation.set(-.06-.36*answer+.044*Math.cos(t),.11*answer,-.1-.24*answer)
      actor.rightElbow.rotation.set(-.23-.95*answer-.24*response,.36*answer,.11*answer,'YXZ')
      actor.rightHand.rotation.z=.38*answer
    }
  }

  function idle() {
    social.forEach(mingle)
    const near=playing?1-S(distance(p,artist),1.5,8):0
    const turnTo=clamp(Math.atan2(p.x,p.z-artist.z),-.62,.62)
    const eating=ending==='win', upset=ending && !eating ? S(timer,.02,.51) : 0
    const lift=eating ? beat(timer,0,.39,.77,1.2) : 0
    const flick=eating ? beat(timer,.15,.32,.39,.58) : 0
    const biteDown=eating ? beat(timer,.59,.79,.84,1.16) : 0
    const waiting=beat(time%6.4,.46,1.23,2.27,3.35)*(1-near)
    const hope=near*(1-lift)*(1-upset)
    const sway=.048*Math.sin(time*1.17)
    poseSpine(painter,.09+.093*waiting-.089*hope+.14*biteDown+.12*upset,.23*turnTo,sway*.48)
    painter.head.rotation.set(.034+.36*waiting+.08*hope-.25*lift+.24*biteDown+.18*upset,
      .69*turnTo*(1-lift)+.18*Math.sin(timer*17)*upset,-sway+.05*hope,'YXZ')
    const fidget=Math.sin(time*1.72)*.021
    for(const s of [-1,1]){
      const arm=s<0?painter.rightArm:painter.leftArm
      const elbow=s<0?painter.rightElbow:painter.leftElbow
      arm.rotation.set(-.37-.27*hope-.29*lift+.105*upset-fidget,0,s*.081,'YXZ')
      elbow.rotation.set(-1.16+.095*hope-.32*lift-.23*flick,-s*.195,0,'YXZ')
    }
    // Both palms support the same plate even when shoulders turn or dip.
    const host=artistPlate.parent
    host.worldToLocal(painter.leftHand.localToWorld(leftPad.set(0,-.065,.024)))
    host.worldToLocal(painter.rightHand.localToWorld(rightPad.set(0,-.065,.024)))
    artistPlate.position.lerpVectors(leftPad,rightPad,.5)
    artistPlate.position.y+=.024
    artistPlate.rotation.x=.038+.22*flick-.11*lift
    if(eating){
      const t=clamp((timer-.34)/.44,0,1)
      artistPlate.worldToLocal(painter.head.localToWorld(lips.set(0,.012,.208)))
      bite.position.set(0,.026,0).lerp(lips,t)
      bite.position.y+=.59*t*(1-t)
      bite.scale.setScalar(1-S(timer,.7,.82))
      bite.rotation.x=t*3.1
    }
  }

  function collector(guest,interested,plate,speed,dt){
    const {actor,arm,side,wave,reach}=guest
    const bend=side===1?actor.rightElbow:actor.leftElbow
    const free=side===1?actor.leftArm:actor.rightArm
    const freeBend=side===1?actor.leftElbow:actor.rightElbow
    const pos=actor.root.position
    if(guest.missed && guest.missedAt===null)guest.missedAt=time
    const caught=stolen===guest
    const recoil=guest.missed ? beat(time-guest.missedAt,0,.15,.34,.86) : 0
    const retreat=caught ? S(timer,.02,.47) : 0
    guest.watch=smooth(guest.watch,interested?1:0,6,dt)
    const watch=guest.watch
    const aim=clamp(angle(Math.atan2(plate.x-pos.x,plate.z-pos.z)-actor.root.rotation.y),-.74,.74)
    const stride=-side*.22*actor.swing*Math.min(1,speed)
    const scoop=reach*(1-retreat)
    const gather=4*scoop*(1-scoop)
    const pitch=tray.lift*.46
    poseSpine(actor,.07*watch+.155*scoop-.17*recoil-.086*retreat,.32*aim*watch+side*(.21*scoop-.16*recoil),side*(.071*scoop-.09*recoil))
    actor.head.rotation.set(watch*(.14-pitch)+.041*Math.sin(time*2.1)-.14*recoil+.25*retreat,
      .63*aim*watch+.22*Math.sin(time*1.24+side)*(1-watch),side*(.14*recoil-.055*watch),'YXZ')
    // A cocked elbow straightens as the shoulder follows through. A miss
    // recoils into an open-handed shrug, a catch tucks the prize in close.
    arm.rotation.set(-.1+stride*(1-scoop)-scoop*(1.12+pitch)-.22*retreat,
      side*(.32*scoop+.15*retreat),-side*(.13+.31*gather+.40*recoil),'YXZ')
    bend.rotation.set(-.31-.38*watch-.94*gather+.55*scoop-1.23*retreat-.85*recoil,
      side*(.27*gather+.33*retreat),side*.085*watch,'YXZ')
    guest.hand.rotation.set(.21*scoop-.34*gather,.19*side*scoop,side*.44*recoil)
    free.rotation.set(-.08-stride+.23*scoop-.21*recoil,0,side*(.11+.28*recoil+.13*scoop))
    freeBend.rotation.set(-.22-.38*watch-.77*recoil-.47*retreat,-side*.27*recoil,0,'YXZ')
    if(caught){
      guest.hand.getWorldQuaternion(wrist)
      stolenBite.quaternion.copy(wrist.invert())
      stolenBite.position.set(0,.044,0).applyQuaternion(stolenBite.quaternion).add(guest.grip)
    }
  }

  // Hard collisions with the bar and sculptures are shared with the host.
  // A reaching guest yields to the moving player instead of sealing a lane.
  function separate(pos,centre,minimum,side) {
    const dx=pos.x-centre.x,dz=pos.z-centre.z,d=Math.hypot(dx,dz)
    if(d>=minimum)return
    if(d<.001){pos.x=centre.x+side*minimum;return}
    const push=(minimum-d)/d
    pos.x+=dx*push;pos.z+=dz*push
  }
  function avoidPlinths(pos){
    for(const {x,z,w} of plinths){
      const margin=w*.5+.28
      if(Math.abs(pos.x-x)>=margin || Math.abs(pos.z-z)>=margin)continue
      if(Math.abs(pos.x-x)>Math.abs(pos.z-z))pos.x=x+Math.sign(pos.x-x)*margin
      else pos.z=z+Math.sign(pos.z-z)*margin
    }
  }

  function crowd(dt) {
    const plate={x:p.x-.56*Math.sin(p.yaw),z:p.z-.56*Math.cos(p.yaw)}
    let danger=false
    const live=playing && !ending
    for(const guest of hunters){
      const {actor,side,home,wave,shade}=guest
      const pos=actor.root.position
      const dz=p.z-home.z
      const interested=live && dz>-.9 && dz<2.6+.31*wave && !guest.missed
      const x=interested ? clamp(plate.x+side*.52,-2.36,2.36) : home.x+.155*Math.cos(time*.91+wave)
      const z=interested ? clamp(plate.z-.055,home.z-.55,home.z+.42) : home.z+.14*Math.sin(time*.94+side)
      const dx=x-pos.x,j=z-pos.z
      const step=Math.min(1,dt*(interested ? 2.08+wave*.72 : .85)/(Math.hypot(dx,j)||1))
      const beforeX=pos.x,beforeZ=pos.z
      pos.x+=dx*step;pos.z+=j*step
      separate(pos,p,.59,side)
      for(const other of hunters)if(other!==guest)separate(pos,other.actor.root.position,.55,side)
      avoidPlinths(pos)
      pos.x=clamp(pos.x,-2.46,2.46)
      shade.position.x=pos.x;shade.position.z=pos.z
      const speed=Math.hypot(beforeX-pos.x,beforeZ-pos.z)/Math.max(dt,.001)
      actor.animate(time,Math.min(2,speed))
      const dist=distance(pos,plate)
      const reaching=interested && dist<1.6+.10*wave
      const facing=interested?Math.atan2(plate.x-pos.x,plate.z-pos.z):-side*.94+.12*Math.sin(time*.81+wave)
      actor.root.rotation.y+=angle(facing-actor.root.rotation.y)*(1-Math.exp(-9*dt))
      guest.reach=smooth(guest.reach,reaching||stolen===guest?1:0,10,dt)
      collector(guest,interested,plate,speed,dt)
      if(!reaching){guest.grab=0;continue}
      danger=true
      if(dist<.93 && guest.reach>.52){
        if(tray.lift>.58){
          guest.grab=0
          if(dz<.75)guest.missed=true
          if(elapsed-lastClink>.58){api.sound('glass');lastClink=elapsed}
        }else{
          guest.grab+=dt
          if(guest.grab>=.28-.05*wave){resolve('theft',guest);break}
        }
      }else guest.grab=Math.max(0,guest.grab-2*dt)
    }
    if(live && danger && !threat && tray.lift<.4 && elapsed-lastPrompt>1.2 && !ending) {
      const call=p.z> -3.8 ? 'Hands! Lift the tray.' : p.z> -7.5 ? 'Lift! A collector is bidding.' : 'Lift! The board is hungry.'
      api.message(call,.88)
      lastPrompt=elapsed
    }
    threat=danger
  }

  function action(){
    if(!playing || ending || lock>0)return
    tap=.83
  }
  function balance(dt){
    lock=Math.max(0,lock-dt)
    const lifting=(tap>0||api.held) && lock<=0
    tap=Math.max(0,tap-dt)
    tray.lift=smooth(tray.lift,lifting?1:0,15,dt)
    if(lifting){
      energy=Math.max(0,energy-dt/liftDuration)
      if(energy<=0){
        lock=1.05;tap=0
        api.message('Arm tired. Give it a second.',.96)
      }
    }else energy=Math.min(1,energy+dt*.88)

    // The canapé lags the hand on turns and lateral changes. Running long
    // enough to reach the rim loses it. Normal walking always recovers.
    const sprint=clamp((p.speed-3.56)/2.65,0,1)
    const change=angle(p.yaw-yaw)
    yaw=p.yaw
    turn=smooth(turn,clamp(change/Math.max(.001,dt),-3.5,3.5),12,dt)
    sway=clamp(sway-(p.right-right)*.0042,-.038,.038)*Math.exp(-4.3*dt)
    right=p.right
    slide=clamp(slide+dt*(sprint>.1 ? sprint*(.86+.33*tray.lift+.065*Math.abs(turn)) : -.8),0,1)
    const steps=Math.sin(time*12)*clamp(p.speed/3.4,0,1)
    const x=sway+turn*.012+steps*(.006+slide*.017)
    const z=slide*.186+.01*steps+.004*p.forward
    snack.position.set(x,.009+Math.max(0,slide-.85)*.066,z)
    snack.rotation.y=.22*turn+slide*.77
    tray.tiltX=slide*.105+.026*tray.lift+.014*steps
    tray.tiltZ=-x*1.67+.015*steps
    if(slide>.57 && elapsed-lastWarning>1.5){
      api.message('Slow down. It’s sliding.',1.12)
      api.sound('tick');lastWarning=elapsed
    }
    if(slide>=1)resolve('drop')
  }

  function hud(){
    const metres=Math.ceil(Math.max(0,distance(p,artist)-1.2))
    const value=metres+' m'
    const hint=slide>.52 ? 'Slow down' : lock>0 ? 'Resting arm' : tray.lift>.46 ? 'Tray raised' : 'Lift tray'
    const progress=Math.round(energy*100)/100
    const key=value+hint+progress
    if(key===lastHUD)return
    lastHUD=key
    api.hud({label:'Artist',value,detail:'Arm strength · '+Math.round(progress*100)+'%',hint,progress})
  }

  function resolve(outcome,guest){
    if(ending)return
    ending=outcome;timer=0
    if(outcome==='theft'){
      stolen=guest;snack.visible=false
      guest.hand.add(stolenBite)
      api.sound('glass')
    }else if(outcome==='win'){
      snack.visible=false
      for(const crumb of crumbs)crumb.visible=true
      bite.visible=true
      api.sound('cheer')
      api.message('The curator has noticed the crumbs.',1.18)
    }else api.sound('fail')
  }

  function aftermath(dt){
    timer+=dt
    tray.lift=smooth(tray.lift,0,8,dt)
    if(ending==='drop'){
      snack.position.z=.2+.58*timer
      snack.position.y=.019+.19*timer-4.9*timer*timer
      snack.rotation.x=timer*7
      if(timer>.36)snack.visible=false
    }
    if(timer<(ending==='win'?1.26:.62))return
    playing=false
    const won=ending==='win', dropped=ending==='drop'
    api.finish({
      won,
      title:won?'UNTITLED (LEFTOVERS), 2026':dropped?'Floor piece.':'Private collection.',
      text:won?'Breadcrumbs on silver. Acquired for €780,000. The artist received €0.':
        dropped?'The canapé hit the floor. The gallery sold the impact. The artist is still hungry.':
        'A collector acquired the canapé before the artist could eat it. The catering budget was €48,000.',
      score:won?'1/1 canapé':'0/1 canapés'
    })
  }
  function reset(){
    energy=1;elapsed=slide=turn=sway=right=tap=lock=timer=0
    threat=false;lastPrompt=lastWarning=lastClink=-10
    lastHUD=ending='';yaw=p.yaw
    tray.lift=tray.tiltX=tray.tiltZ=0
    stolenBite.removeFromParent();stolen=null
    snack.visible=true;snack.position.set(0,.009,0);snack.rotation.set(0,0,0)
    bite.visible=false;bite.scale.setScalar(1);bite.rotation.x=0
    bite.position.set(0,.026,0)
    crumbs.forEach((m,i)=>m.visible=i<4)
    for(const guest of hunters){
      guest.reach=guest.grab=guest.watch=0;guest.missed=false;guest.missedAt=null
      guest.actor.root.position.set(guest.home.x,0,guest.home.z)
      guest.actor.root.rotation.y=-guest.side*.86
    }
  }
  function start(){
    reset();playing=true
    api.target?.({x:0,y:2.18,z:artist.z,label:'ARTIST'})
    hud()
  }
  function stop(){
    playing=false;reset()
    api.target?.(null)
  }
  function tick(dt){
    time+=dt
    idle()
    if(playing){
      elapsed+=dt
      if(ending)aftermath(dt)
      else if(distance(p,artist)<1.36)resolve('win')
      else{balance(dt);hud()}
    }
    crowd(dt)
  }
  reset();idle()
  return {start,tick,action,stop,get delivering(){return ending==='win'}}
}
