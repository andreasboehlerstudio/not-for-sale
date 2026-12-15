import * as T from './vendor/three.module.min.js';
import {memorial} from './memorial.js';
import {human} from './people.js';
import {retrospective} from './estate-props.js';

const money = new Intl.NumberFormat('en-GB',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const euros = n=>money.format(Math.round(n));
const rent=850, stillTime=4, reach=1.48;
const prices=[1050000,1330000,1730000];
const news=[
  ['Cause of death — unpaid invoices.', 'The critics are devastated.', 'Your dealer is fucking delighted.'],
  ['Second death. Limited edition.', 'Your landlord sends flowers.', 'He added them to the rent.'],
  ['Final death. No reprints.', 'A minute of silence, sponsored by a bank.', 'They bought the silence.']
];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const damp=(current,target,rate,dt)=>T.MathUtils.damp(current,target,rate,dt);
const turn=(angle,target,dt)=>angle+Math.atan2(Math.sin(target-angle),Math.cos(target-angle))*(1-Math.exp(-7*dt));

export function createEstate(api) {
  const {room,player}=api;
  const props=retrospective(api);
  const ceremony=memorial(room);
  const smooth=T.MathUtils.smoothstep;
  const visitors=[];
  function person(variant,x,z,yaw,suit=0x1e1e21,block=true) {
    const actor=human({variant,suit});
    room.add(actor.root);
    actor.root.position.set(x,0,z);
    actor.root.rotation.y=yaw;
    actor.home=yaw;
    actor.shadow=api.shadow(x,z,1.14,.81,.56);
    if(block) api.block(x,z,.39,.39);
    visitors.push(actor);
    return actor;
  }
  const bidders=[
    [1,27,-3.22,-4.06,0x211e21],[2,84,3.18,-4.28,0x23252e],
    [3,65,-2.97,-7.12,0x302a2a],[9,12,2.88,-7.21,0x16161b],
    [5,36,-2.12,-9.6,0x1a2127],[6,53,2.12,-9.6,0x2d2926]
  ].map(([variant,number,x,z,suit])=>{
    const p=person(variant,x,z,Math.atan2(-x,-7.5-z),suit);
    p.number=number;
    p.paddle=props.paddle(p.leftHand,number);
    p.flute=props.champagne(p);
    p.leftArm.rotation.x=-.32;
    p.rightArm.rotation.x=-.12;
    return p;
  });
  const auctioneer=person(10,0,-12.49,0,0x161619,false);
  const pianist=person(13,-3.06,-11.78,-Math.PI/2);
  const reporter=person(17,3.77,-9.45,-1.03,0x353330);
  const mourner=person(7,3.65,-12.20,-Math.PI/2,0x211e20,false);
  const press=props.pressCamera(reporter.rightHand);
  reporter.rightArm.rotation.x=-1.87;
  reporter.leftArm.rotation.x=-1.87;
  reporter.rightArm.rotation.z=.24;
  reporter.leftArm.rotation.z=-.24;
  const sparkle=new T.PointLight(0xfffaff,0,4);
  press.body.add(sparkle);
  sparkle.position.z=.2;
  const tears=[];
  for(const person of [bidders[0],bidders[3],mourner]) {
    for(const side of [-1,1]){
      const drop=new T.Mesh(new T.SphereGeometry(.012,6,5),new T.MeshBasicMaterial({color:0xbadcea}));
      drop.position.set(.062*side,.10,.135);
      person.head.add(drop); tears.push(drop);
    }
  }

  let phase='idle', round=0, balance=0, at='', now=0, quote=34, kind=0;
  let buyer=null, previous=null, elapsed=0, lifetime=0, tau=1;
  let reason='', clock=0, piano=0, flash=0, hammerAt=0, glass=null;
  const origin={x:0,z:0};
  const up=new T.Vector3(0,1,0),tmp=new T.Vector3();
  const cardRotation=new T.Quaternion(), parentRotation=new T.Quaternion();
  function upright(obj,yaw=0) {
    obj.parent.getWorldQuaternion(parentRotation).invert();
    obj.quaternion.multiplyQuaternions(parentRotation,cardRotation.setFromAxisAngle(up,yaw));
  }
  function face(p) {
    const pos=p.root.position;
    return Math.atan2(player.x-pos.x,player.z-pos.z);
  }
  function anchor() {
    origin.x=player.x; origin.z=player.z;
    elapsed=0; kind=0; quote=34;
  }
  function restoreGlass(){
    if(glass){
      glass.person.rightHand.add(glass.object);
      glass.object.position.set(0,0,0);
      glass.object.rotation.set(0,0,0);
      glass.object.visible=true;
    }
    glass=null;
    props.spill.visible=false;
  }
  function shatter(dt){
    if(!glass) return;
    if(!glass.object.visible) {
      if(glass.age<.5)props.scatter(glass.age+=dt);
      return;
    }
    const {object,person}=glass;
    glass.vy-=9.81*dt;
    object.position.y+=glass.vy*dt;
    object.position.z+=Math.cos(person.root.rotation.y)*dt*.55;
    object.position.x+=Math.sin(person.root.rotation.y)*dt*.55;
    object.rotation.z+=dt*8;
    if(object.position.y<.048){
      props.spill.position.set(object.position.x,.005,object.position.z);
      props.spill.visible=true;
      glass.age=0;props.scatter(0);
      object.visible=false;
      api.sound('glass');
    }
  }
  const pulse=(time,start,peak,release,end)=>smooth(time,start,peak)*(1-smooth(time,release,end));
  const clamp=T.MathUtils.clamp;
  const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  function rotate(node,x,y,z,dt,rate=9){
    if(!node)return;
    const r=node.rotation;
    r.x=damp(r.x,x,rate,dt); r.y=damp(r.y,y,rate,dt); r.z=damp(r.z,z,rate,dt);
  }
  let bouquet=0,placed=false,beatAt=-2,beat=0;
  // Early bids are white, brief and staggered. Only the actual buyer holds
  // a red number overhead, even when the artist springs back to life.
  function crowd(dt,service,reaction,away){
    const t=now;
    const first=(round*2+2)%6, second=(first+3)%6;
    for(let i=0;i<bidders.length;i++){
      const p=bidders[i], selected=p===buyer;
      const delay=[.20,.04,.32,.13,.26,.09][i], side=i%2?1:-1;
      const wake=service-delay, surprise=reaction-delay*.67;
      const quiet=smooth(wake,.53,1.14);
      const flinch=pulse(surprise,0,.18,.22,.71);
      const recoil=pulse(surprise,.11,.44,.69,1.46);
      const timeToBid=i===first?wake-1.10:i===second?wake-2.25:-1;
      const early=pulse(timeToBid,.03,.35,.64,1.08);
      const raise=selected?smooth(lifetime,0,.24):0;
      const follow=selected?pulse(lifetime,.07,.235,.245,.47):0;
      const hold=raise+.12*follow;
      const eye=face(p);
      const focus=selected || reaction>=0 || quiet>.1;
      // Eyes lead, then shoulders, then feet. A persistent gaze keeps the
      // numbered sign easy to read while the player circles the room.
      const desired=focus?eye:p.home;
      const swivel=clamp(angle(p.root.rotation.y,desired),-.68,.68);
      p.root.rotation.y=turn(p.root.rotation.y,desired,dt*(selected?1.27:.66));
      const glance=Math.sin(t*.84+i*3.47);
      const nod=quiet*(i%3===0 ? .285 : .105)*pulse(wake,.63,1.45,2.1,3.8);
      const breath=Math.sin(t*1.35+i*2.7);
      // A single, concerted sip per guest, with a pause for the toast.
      const sipAt=(t*.84+i*2.24)%8.75;
      const sipTarget=(away||phase==='ready')?pulse(sipAt,.2,1.13,1.74,2.65):0;
      p.sip=damp(p.sip||0,sipTarget,8,dt);
      const sip=p.sip;
      rotate(p.spine,.028*breath+nod*.42-.16*flinch-.041*recoil,
        swivel*.52-.108*early-.088*hold,side*(.033*glance+.06*recoil)+.047*hold,dt);
      rotate(p.head,nod-.18*flinch+.076*recoil-.035*early-.052*sip,
        swivel*.81+(selected?0:glance*.15*(1-sip))+.08*sip,
        side*(.047*glance+.122*recoil)+.045*sip,dt,13);

      rotate(p.leftArm,-.22-.045*breath-1.14*early-2.09*hold-.11*flinch,
        -.07*early,.11+.023*glance+.092*early+.185*hold+.11*recoil,dt,selected?23:9);
      rotate(p.leftElbow,-.16-.37*early-.13*hold-.24*follow,
        -.06*early,-.052-.015*glance,dt,15);
      p.paddle.face.color.set(selected?0xff3025:0xfff9f0);
      upright(p.paddle.root,selected?eye:p.root.rotation.y+.061*glance);
      p.paddle.root.rotateZ(-.08-.045*glance-.063*early+.13*follow);
      p.paddle.root.rotateX(-.11+.10*hold+.11*follow);

      const released=glass?.person===p;
      rotate(p.rightArm,-.106-.544*sip+.137*flinch-.03*breath*(1-sip),0,-.076-.115*flinch-.035*sip,dt);
      rotate(p.elbow,released ? -.22 : -1.12-.10*breath*(1-sip)-.88*sip+.31*recoil,
        .20+.24*sip,.09+.105*sip,dt,10);
      if(!released){
        upright(p.flute,p.root.rotation.y);
        p.flute.rotateZ(-.048-.35*sip);
        p.flute.rotateX(-.03-.36*sip);
      }
    }
    for(let i=0;i<tears.length;i++){
      const drop=tears[i], fraction=((service-.69-i*.116)%1.87)/.97;
      drop.visible=service>.71 && fraction>0 && fraction<1;
      if(!drop.visible)continue;
      const k=pulse(fraction,0,.18,.72,1);
      drop.scale.set(.74*k,k*(1+fraction*.73),.86*k);
      drop.position.y=.105-fraction*fraction*.17;
      drop.position.z=.183-fraction*fraction*.036;
    }
  }

  function accompanist(dt,service,reaction,away){
    const playing=service>.55;
    piano-=dt;
    if(playing && piano<=0){
      api.sound('piano'); piano=1.08; beatAt=now; beat=(beat+1)%8;
    }
    const age=away?now%1.08:now-beatAt;
    const a=playing||away?pulse(age,0,.09,.26,.56):0;
    const b=playing||away?pulse(age,.073,.152,.39,.69):0;
    const startled=pulse(reaction,.10,.26,.42,.94);
    const look=pulse(reaction,.16,.46,1.68,2.88);
    const low=[19,18,20,19,17,18,20,21][beat],high=[33,34,32,31,34,32,30,31][beat];
    // Keyboard left is the musician's right in the room coordinate system.
    props.playKeys(low,high,a,b);
    rotate(pianist.spine,.09+.031*a-.11*startled,-.34*look,.013*Math.sin(now*1.7),dt);
    rotate(pianist.head,.235+.053*b-.21*look,-.72*look+.072*Math.sin(now*1.14),-.05*startled,dt);
    for(const s of [-1,1]){
      const press=s===1?a:b;
      const shift=((s===1?low:high)-25.5)*.0343;
      rotate(s===1?pianist.leftArm:pianist.rightArm,
        -.60+.10*press-.18*startled,0,s*.086,dt,14);
      rotate(s===1?pianist.leftElbow:pianist.rightElbow,
        -.85+.07*press-.18*startled,(-shift-s*.234)*3.1,-s*.06,dt,18);
    }
  }

  function photographer(dt,service,reaction,away){
    const aim=Math.max(pulse(service,1.02,1.72,3.22,3.86),pulse(reaction,.16,.43,.65,1.06));
    const blink=flash/.132;
    reporter.root.rotation.y=turn(reporter.root.rotation.y,away?reporter.home:face(reporter),dt*.81);
    rotate(reporter.spine,.12*aim-.065*blink,0,-.02*aim,dt);
    rotate(reporter.head,.04*aim-.12*blink,.04,-.092*aim,dt);
    for(const s of [-1,1]){
      rotate(s===1?reporter.leftArm:reporter.rightArm,-.24-1.09*aim-.07*blink,0,s*.079,dt,12);
      rotate(s===1?reporter.leftElbow:reporter.rightElbow,-1.02-.715*aim,
        -s*(.55-.125*aim),-s*.24,dt,12);
    }
    upright(press.body,reporter.root.rotation.y);
    press.body.rotateX(.21*(1-aim)+.03*blink);
    flash=Math.max(0,flash-dt);
    sparkle.intensity=flash*34;
    press.flash.material.color.set(flash>0?0xffffff:0x9ca1aa);
  }

  function rostrum(dt,service,reaction){
    const call=pulse(service,.5,1.1,1.7,2.28)+pulse(service,2.52,2.98,3.33,3.84);
    const alarm=pulse(reaction,0,.21,.33,.79);
    const scan=buyer ? clamp(face(auctioneer),-.75,.75) : .39*Math.sin(now*1.17);
    const hit=hammerAt>0 ? .39-hammerAt : -1;
    const wind=pulse(hit,0,.18,.20,.30), bounce=pulse(hit,.30,.34,.345,.39);
    const swing=wind+.18*bounce;
    hammerAt=Math.max(0,hammerAt-dt);
    rotate(auctioneer.spine,.032+.062*call-.076*alarm,.148*scan,.015*call,dt);
    rotate(auctioneer.head,.13*call-.203*alarm+.135*swing,scan*.93,.046*alarm,dt);
    rotate(auctioneer.rightArm,-.48-.48*call-.31*alarm,0,-.17-.26*call,dt);
    rotate(auctioneer.rightElbow,-1.05-.33*alarm-.25*call,.31+.53*scan,.06,dt);
    rotate(auctioneer.leftArm,-.78-.34*swing-.13*alarm,0,-.03,dt,19);
    rotate(auctioneer.leftElbow,-.95-.26*swing,0,-.045,dt,19);
    // Keep the handle in the auctioneer's palm throughout the downswing.
    auctioneer.leftHand.getWorldPosition(tmp);
    props.hammer.position.copy(room.worldToLocal(tmp));
    const dy=props.hammer.position.y-1.298;
    props.hammer.rotation.x=Math.asin(clamp(dy/.224,-.58,.58))-.90*swing-.21*alarm;
  }

  function florist(dt,service,reaction,away){
    const pos=mourner.root.position;
    if(service>.52)placed=true;
    if(away)placed=false;
    const destination=placed?1.96:3.65;
    const travel=clamp(destination-pos.x,-1.11*dt,1.11*dt);
    pos.x+=travel;
    pos.z=damp(pos.z,-12.20,7,dt);
    const gap=distance(pos,player), blocked=gap<.68;
    if(blocked){
      const bearing=gap>.001?Math.atan2(pos.x-player.x,pos.z-player.z):Math.PI;
      pos.x=clamp(player.x+.68*Math.sin(bearing),1.96,4.52);
      pos.z=clamp(player.z+.68*Math.cos(bearing),-13.53,-10.65);
      if(distance(pos,player)<.55) pos.z=player.z+(player.z<-12.2 ? .68 : -.68);
    }
    if(mourner.shadow) {
      mourner.shadow.position.x=pos.x;
      mourner.shadow.position.z=pos.z;
    }
    mourner.animate(now,blocked||Math.abs(travel)<.001?0:1.04);
    mourner.root.rotation.y=turn(mourner.root.rotation.y,away && travel>0 ? Math.PI/2 : -Math.PI/2,dt);
    if(placed && (pos.x<2.02||bouquet>.01))bouquet=Math.min(1,bouquet+dt*1.72);
    if(!placed) bouquet=Math.max(0,bouquet-dt*2.4);
    const bow=pulse(bouquet,0,.42,.5,1),release=smooth(bouquet,.53,1);
    const look=pulse(reaction,.13,.43,1.61,2.44);
    rotate(mourner.spine,.145*bow+.034*release,.17*look,0,dt);
    rotate(mourner.head,.14+.21*bow-.17*look,.7*look,.065*release,dt);
    rotate(mourner.leftArm,-.68+.54*release,0,.086,dt);
    rotate(mourner.leftElbow,-.69+.38*release,-.43,.04,dt);
    rotate(mourner.rightArm,-.72+.57*release,0,-.056,dt);
    rotate(mourner.rightElbow,-.62+.51*release,.08,0,dt);
    mourner.rightHand.getWorldPosition(tmp);
    room.worldToLocal(tmp);
    const transfer=smooth(bouquet,0,.58);
    props.delivery.position.set(T.MathUtils.lerp(tmp.x,1.41,transfer),
      T.MathUtils.lerp(tmp.y,1.08,transfer)+.091*Math.sin(transfer*Math.PI),
      T.MathUtils.lerp(tmp.z,-12.44,transfer));
    props.delivery.rotation.z=-.143*(1-transfer);
  }

  function pose(dt) {
    const away=phase==='idle'||phase==='end';
    const service=phase==='still'?elapsed:phase==='bid'?stillTime+lifetime:-1;
    const reaction=glass?now-glass.time:-1;
    crowd(dt,service,reaction,away);
    accompanist(dt,service,reaction,away);
    photographer(dt,service,reaction,away);
    rostrum(dt,service,reaction);
    florist(dt,service,reaction,away);
    shatter(dt);
  }

  function flashbulb(){
    flash=.132;
    api.sound('camera');
  }
  // Prefer a long, visible route. Penalise lines that cross the body of
  // another collector so there is always room to make a clean approach.
  function chooseBuyer() {
    let best=-Infinity, pick;
    for(const b of bidders){
      const pos=b.root.position, d=distance(pos,player);
      if(b===previous || d<3.6) continue;
      const dx=(pos.x-player.x)/d, dz=(pos.z-player.z)/d;
      let merit=d*.66-2.42*(dx*Math.sin(player.yaw)+dz*Math.cos(player.yaw));
      for(const other of visitors){
        if(other===b) continue;
        const x=other.root.position.x-player.x, z=other.root.position.z-player.z;
        const along=dx*x+dz*z;
        if(along>.25 && along<d-1.05 && Math.abs(dx*z-dz*x)<.73) merit-=4;
      }
      if(merit>best){best=merit;pick=b;}
    }
    return pick;
  }
  function invite(){
    buyer=chooseBuyer();
    const pos=buyer.root.position;
    // Price decay is calibrated to the actual sprint distance, not a fixed
    // timer. The player can look around and line up before breaking cover.
    tau=1.44*(distance(pos,player)-reach)/6.4+.29;
    phase='bid'; elapsed=0; lifetime=0;
    quote=prices[round];
    origin.x=player.x; origin.z=player.z;
    api.sound('bell');
    api.message('Paddle '+buyer.number+' bids '+euros(quote)+'.',1.45);
    api.target({x:pos.x,y:2.79,z:pos.z,label:'SELL · '+buyer.number});
  }
  function run(){
    phase='run'; elapsed=0;api.sound('resurrection');
    const object=buyer.flute;
    room.attach(object);
    glass={object,person:buyer,vy:.32,time:now};
    api.message([
      '“Oh, for fuck’s sake. He’s alive.”',
      '“Has anyone kept the receipt for the wreath?”',
      '“Could you at least look a little unwell?”'
    ][round],2);
  }
  function settle(sold) {
    if(!sold) quote=0;
    const earned=Math.round(quote/2000);
    balance+=earned;
    phase='receipt'; elapsed=0;
    previous=buyer; buyer=null;
    hammerAt=.39;
    api.target(null);
    api.sound(sold?'coin':'fail');
    reason=sold?'Gallery +'+euros(quote-earned)+'     You +'+euros(earned):'The collector withdrew.';
  }
  function nextLot(){
    restoreGlass();
    round++;
    if(round<3) {
      phase='ready';anchor();piano=0;
      api.message('Lot 0'+(round+1)+'. One more death, please.',1.5);
      return;
    }
    phase='end';
    const won=balance>=rent;
    api.finish({won,score:euros(balance),
      title:won?'Rent paid.':'Studio for rent.',
      text:won?'You can stay one more month. The gallery bought the building.':
        'You’re '+euros(rent-balance)+' short. Your landlord won’t accept exposure.'});
  }
  function hud(){
    let hint,progress;
    if(phase==='ready'){
      hint=api.mobile?'Tap Die to start the auction':'E   /   Drop dead';
      progress=0;
    }else if(phase==='still'){
      hint='Stay still until the red paddle goes up';
      progress=elapsed/stillTime;
    }else if(phase==='receipt'){
      hint=reason;
      progress=Math.min(1,balance/rent);
    }else{
      const d=Math.ceil(distance(player,buyer.root.position));
      hint=(phase==='bid'?(api.mobile?'Face bidder, then sprint':'E to face bidder · Shift to sprint'):'Sprint to the red paddle')+' · '+d+' m';
      progress=phase==='bid'?1-lifetime/8:quote/prices[round];
    }
    api.hud({
      label:'Lot 0'+(round+1)+' / 03     ·     '+({ready:'Living',still:elapsed<.66?'Dying':'Deceased',bid:'Final bid',run:'Alive again',receipt:quote?'Sold':'Passed'})[phase],
      value:euros(quote),
      detail:(api.mobile?'Rent ':'Studio rent ')+euros(balance)+' / €850  ·  '+(api.mobile?'You ':'Your cut ')+euros(quote/2000),
      hint,progress
    });
    props.display('LOT 0'+(round+1)+'   /   '+({ready:'LIVING',still:'IN MEMORIAM',bid:'FINAL BID',run:'ALIVE AGAIN',receipt:quote?'SOLD':'PASSED'})[phase],euros(quote));
  }

  function tick(dt){
    now+=dt;
    if(phase==='idle' || phase==='end') {
      if(room.visible && player.z<4 && Math.abs(player.x)<7) pose(dt);
      return;
    }
    elapsed+=dt;
    if(phase==='still'){
      if(!player.grounded || player.speed>.14 || distance(origin,player)>.14) {
        phase='ready';anchor();api.sound('resurrection');
        api.message('The artist moved. Death has been postponed.',1.6);
      }
    }
    if(phase==='still'){
      if(elapsed>=.36 && elapsed-dt<.36)api.sound('burial');
      if(elapsed>=.64 && elapsed-dt<.64)api.sound('heart');
      const idx=elapsed>=3.0?3:elapsed>=1.94?2:elapsed>=.91?1:0;
      if(idx>kind) {
        kind=idx;api.message(news[round][idx-1],.98);
        if(idx===1)api.sound('obituary');else flashbulb();
      }
      const p=T.MathUtils.clamp((elapsed-.56)/(stillTime-.56),0,1);
      quote=Math.round(34*(prices[round]/34)**p);
      if(elapsed>=stillTime) invite();
    }else if(phase==='bid' || phase==='run'){
      lifetime+=dt;
      if(phase==='bid' && (player.speed>.14 || distance(origin,player)>.14 || !player.grounded)) run();
      if(phase==='run') quote=Math.round(34+(prices[round]-34)*Math.exp(-elapsed/tau));
      if(distance(player,buyer.root.position)<=reach) settle(true);
      else if(phase==='bid'?lifetime>=8:elapsed>=6) settle(false);
    }else if(phase==='receipt' && elapsed>=2.2){
      nextLot();
      if(phase==='end')return;
    }
    const was=ceremony.state.amount;
    const level=phase==='still'?smooth(elapsed,.21,.97):phase==='bid'?1:
      Math.max(0,was-dt*(phase==='run'?3.76:2.7));
    ceremony.set(level,round,dt);
    props.dress(level,phase==='run'||phase==='receipt');
    pose(dt);
    clock-=dt;
    if(clock<=0 || at!==phase) {
      clock=.075; at=phase;
      hud();
    }
  }
  function action(){
    if(phase==='ready'){
      if(!player.grounded||player.speed>.14){api.message('Stand still for your funeral.',1.1);return}
      phase='still';anchor();piano=0;api.message('');api.sound('heart');hud();return;
    }
    if(phase==='still')api.message('No autograph. You’re dead.',1.1);
    if(phase==='bid'||phase==='run')api.face(buyer.root.position.x,buyer.root.position.z);
  }
  function stop(){
    phase='idle'; buyer=null; previous=null; round=0;
    ceremony.set(0,0,0);props.dress(0,false);restoreGlass(); api.target(null);
    props.display('ESTATE SALE','€34');
    flash=0; pose(.1);
  }
  function start(){
    stop();
    phase='ready';anchor();balance=0;clock=0;piano=0;
    hud();
  }
  pose(.1);
  return {start,tick,action,stop,burial:ceremony.state,get phase(){return phase}};
}
