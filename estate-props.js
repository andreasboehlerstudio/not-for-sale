import * as T from './vendor/three.module.min.js';

const PI = Math.PI;
const up = new T.Vector3(0, 1, 0);

// All positions are in room coordinates. The room and its contents live for
// the whole exhibition, including while the visitor is playing another work.
export function retrospective(api) {
  const {room} = api;
  const cube = new T.BoxGeometry(), plane = new T.PlaneGeometry();
  const cylinder = new T.CylinderGeometry(1,1,1,18);
  const sphere = new T.SphereGeometry(1,10,7);
  const disc = new T.CircleGeometry(1,36);
  const flat = (color,props) => new T.MeshBasicMaterial({color,...props});
  const finish = (color,gloss=0x171717) => new T.MeshPhongMaterial({color,shininess:54,specular:gloss});
  const ink = flat(0x171716), ivory = finish(0xfffcf4), dark = finish(0x1b1b19);
  const lacquer = finish(0x161618,0x686865), brass = finish(0xc8a96c,0x8d754f);
  const velvet = finish(0x242123), maple = finish(0x704630);
  const stem = finish(0x4c6036), leaves = finish(0x315338), white = finish(0xfff9e3);
  const pollen = finish(0xe4b045);
  const glass = new T.MeshPhongMaterial({
    color:0xf8f8ed,transparent:true,opacity:.37,specular:0xffffff,
    shininess:98,depthWrite:false,side:T.DoubleSide
  });
  const wine = finish(0xecc477,0x986226);
  const group = (parent,x=0,y=0,z=0,yaw=0) => {
    const obj = new T.Group();
    obj.position.set(x,y,z);
    obj.rotation.y=yaw;
    parent.add(obj);
    return obj;
  };
  const add = (g,geo,mat,x,y,z,w=1,h=1,d=1) => {
    const m = new T.Mesh(geo,mat);
    m.position.set(x,y,z); m.scale.set(w,h,d);
    g.add(m);
    return m;
  };
  const box = (g,m,...p) => add(g,cube,m,...p);
  const oval = (g,m,...p) => add(g,sphere,m,...p);
  const rod = (g,m,x,y,z,r,h) => add(g,cylinder,m,x,y,z,r,h,r);
  const print = (g,copy,x,y,z,width,height,weight=700,color='#111') => {
    const tag=api.text(copy,{width,height,weight,color});
    tag.position.set(x,y,z);
    g.add(tag);
    return tag;
  };
  const art = api.art(2);
  const artMap = new T.Texture(art);
  artMap.colorSpace = T.SRGBColorSpace;
  if(art.complete && art.naturalWidth) artMap.needsUpdate=true;
  else art.addEventListener('load',()=>{artMap.needsUpdate=true},{once:true});

  // Batch repeated rigid parts in each prop's own space. The dozens of piano
  // keys, flower petals and gilt mouldings cost one draw per shared finish.
  function batch(g) {
    const groups=new Map(), matrix=new T.Matrix4();
    g.updateWorldMatrix(true,true);
    const inverse=g.matrixWorld.clone().invert();
    g.traverse(o=>{
      if(!o.isMesh || o.isInstancedMesh || o.material.transparent) return;
      const key=o.geometry.id+'/'+o.material.id;
      if(!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(o);
    });
    for (const list of groups.values()) {
      if(list.length<2) continue;
      const {geometry,material}=list[0];
      const instances=new T.InstancedMesh(geometry,material,list.length);
      list.forEach((obj,i)=>{
        instances.setMatrixAt(i,matrix.multiplyMatrices(inverse,obj.matrixWorld));
        obj.removeFromParent();
      });
      g.add(instances);
    }
  }
  const decor=group(room);
  // Black memorial sash across the original work. Extra depth on the rails
  // keeps the frame substantial from the adjacent galleries.
  const memorial=group(decor,0,3.14,-13.95);
  box(memorial,maple,0,0,.065,2.52,2.5,.13);
  box(memorial,brass,0,0,.122,2.57,2.55,.05);
  add(memorial,plane,flat(0xffffff,{map:artMap,alphaTest:.5}),0,0,.151,2.84,2.84);
  const ribbon=new T.Shape();
  ribbon.moveTo(-1.285,.59);
  ribbon.lineTo(-.60,1.275);
  ribbon.lineTo(-.83,1.275);
  ribbon.lineTo(-1.285,.82);
  ribbon.closePath();
  // The registrar redresses the portrait for each change of market status.
  const sash=group(room,0,3.14,-13.95);
  add(sash,new T.ShapeGeometry(ribbon),velvet,0,0,.165);
  box(sash,velvet,-1.286,.705,.097,.005,.23,.134);
  box(sash,velvet,-.715,1.276,.097,.23,.004,.134);
  const notices=[
    ['THE ARTIST','IS STILL','WITH US.'],
    ['IN LOVING','MEMORY','OF YOU.'],
    ['WE REGRET','TO REPORT','A PULSE.']
  ].map(lines=>{
    const plaque=group(room,-3.1,3.13,-13.94);
    lines.forEach((s,i)=>print(plaque,s,0,(1-i)*.45,0,2.46,.4));
    return plaque;
  });
  function dress(amount,alive){
    const edition=amount>.5?1:alive?2:0;
    notices.forEach((p,i)=>p.visible=i===edition);
    sash.visible=amount>.02;
    sash.scale.set(amount,amount,1);
    // Keep the ribbon aligned to the top left of the frame as it grows.
    sash.position.x=-1.285*(1-amount);
    sash.position.y=3.14+1.275*(1-amount);
  }
  dress(0,false);

  const screen=group(room,3.08,3.09,-13.91);
  box(screen,dark,0,0,.03,2.63,1.22,.065);
  const font=document.createElement('canvas');
  font.width=768; font.height=352;
  const ctx=font.getContext('2d');
  const map=new T.CanvasTexture(font);
  map.colorSpace=T.SRGBColorSpace;
  add(screen,plane,flat(0xffffff,{map}),0,0,.068,2.58,1.17);
  let lastDisplay='';
  function display(top,value) {
    if(lastDisplay===top+value) return;
    lastDisplay=top+value;
    ctx.fillStyle='#19191a'; ctx.fillRect(0,0,768,352);
    ctx.fillStyle='#ff3423'; ctx.beginPath(); ctx.arc(61,62,12,0,2*PI); ctx.fill();
    ctx.fillStyle='#fff'; ctx.font='bold 34px Arial'; ctx.fillText(top,92,74,625);
    ctx.font='bold 128px Arial'; ctx.fillText(value,42,235,690);
    ctx.font='28px Arial'; ctx.fillText('Artist commission  0.05%',48,314);
    map.needsUpdate=true;
  }
  display('ESTATE SALE','€34');

  // A set of six original crayon studies. All share the same stem, each
  // successive plate adds a petal and the provenance becomes more valuable.
  const works=['Seed capital','Early promise','Turned down','Wrong season','Almost important','Private collection'];
  const paper=finish(0xfaf8f1), graphite=finish(0x222120);
  const wax=finish(0xd52b21), green=finish(0x447952);
  function mark(g,points,material,r) {
    const line=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,.072)));
    add(g,new T.TubeGeometry(line,18,r,5),material,0,0,0);
  }
  for(let i=0;i<6;i++) {
    const side=i<3?-1:1;
    const frame=group(decor,side*4.939,2.32,-3.15-(i%3)*3.16,-side*PI/2);
    box(frame,graphite,0,0,0,1.51,1.94,.09);
    box(frame,paper,0,0,.05,1.44,1.87,.018);
    mark(frame,[[.13,-.68],[.07,-.4],[.093,-.12],[0,.24]],green,.018);
    if(i>0) mark(frame,[[.08,-.32],[-.11,-.15],[-.33,-.14],[-.19,-.29],[.08,-.32]],green,.013);
    if(i>1) mark(frame,[[.08,-.41],[.18,-.21],[.37,-.18],[.29,-.34],[.08,-.41]],green,.013);
    for(let n=0;n<i;n++){
      const angle=n*2*PI/5;
      const petal=[[0,.08],[-.147,.264],[.017,.459],[.155,.259],[0,.072]];
      mark(frame,petal.map(([x,y])=>[x*Math.cos(angle)+y*Math.sin(angle),.24+y*Math.cos(angle)-x*Math.sin(angle)]),wax,.024);
    }
    oval(frame,pollen,0,.24,.075,.106,.101,.015);
    print(frame,works[i],0,-1.13,.03,1.22,.111,500);
  }

  function flowers(parent) {
    const bunch=group(parent);
    for(let i=0;i<11;i++) {
      const r=.21*Math.sqrt(i/10), t=i*2.39996;
      const tip=new T.Vector3(r*Math.cos(t),.67-r*.76+.04*Math.sin(i),r*Math.sin(t));
      const stalk=rod(bunch,stem,tip.x*.5,tip.y*.5,tip.z*.5,.007,tip.length());
      stalk.quaternion.setFromUnitVectors(up,tip.clone().normalize());
      const leaf=oval(bunch,leaves,tip.x*.86,tip.y*.49,tip.z*.86,.039,.127,.013);
      leaf.rotation.set(Math.sin(t)*.81,t,-Math.cos(t)*.71);
      const bud=group(bunch,tip.x,tip.y,tip.z,t);
      bud.rotation.x=.4+(i%3)*.51;
      oval(bud,pollen,0,.012,0,.023,.023,.023);
      for(let j=0;j<6;j++){
        const a=j*PI/3;
        const petal=oval(bud,white,.044*Math.sin(a),.017,.044*Math.cos(a),.034,.016,.047);
        petal.rotation.order='YXZ';
        petal.rotation.set(-.34,a,0);
      }
    }
    batch(bunch);
    return bunch;
  }
  for(const side of [-1,1]){
    const x=side*1.41, z=-12.44;
    box(decor,ivory,x,.44,z,.52,.88,.52);
    box(decor,dark,x,.028,z,.47,.056,.47);
    rod(decor,velvet,x,1.029,z,.119,.30);
    rod(decor,brass,x,1.18,z,.12,.012);
    api.block(x,z,.54,.54); api.shadow(x,z,1.21,1.04,.52);
    if(side<0) flowers(group(room,x,1.08,z));
  }
  const delivery=flowers(room);

  // The rostrum, auction hammer and microphone.
  const stand=group(decor,0,0,-11.79);
  box(stand,dark,0,.56,0,.99,1.1,.53);
  box(stand,maple,0,1.138,0,1.17,.094,.72);
  box(stand,brass,0,1.081,0,1.07,.018,.63);
  print(stand,'ESTATES',0,.73,.268,.73,.14,700,'#fff');
  rod(stand,maple,.21,1.211,.06,.113,.048);
  rod(stand,dark,-.37,1.19,.11,.056,.02);
  rod(stand,dark,-.37,1.354,.11,.009,.32);
  oval(stand,dark,-.37,1.521,.105,.034,.037,.067);
  api.block(0,-12.1,1.15,1.41); api.shadow(0,-11.84,1.95,1.24,.55);
  const hammer=group(room,.21,1.29,-12.13);
  // Grip is the origin. The mallet head lands on the block at y=1.235.
  box(hammer,maple,0,0,.083,.031,.031,.27);
  rod(hammer,maple,0,0,.224,.063,.151).rotation.z=PI/2;
  rod(hammer,brass,0,0,.224,.064,.043).rotation.z=PI/2;

  // An upright piano with a full-width keyboard and an unpaid accompanist.
  const piano=group(decor,-3.93,0,-11.78,PI/2);
  box(piano,lacquer,0,.729,-.20,1.94,1.45,.43);
  box(piano,lacquer,0,1.49,-.19,2.00,.053,.51);
  box(piano,lacquer,0,.953,.206,1.96,.122,.47);
  for(const side of [-1,1]){
    box(piano,lacquer,side*.934,1.031,.235,.061,.17,.442);
    box(piano,lacquer,side*.922,.454,.346,.078,.889,.087);
    rod(piano,brass,side*.923,.038,.346,.055,.076);
  }
  const keys=[];
  for(let i=0; i<52; i++){
    const x=(i-25.5)*.0343;
    const key=box(piano,ivory,x,1.038,.251,.0325,.046,.362);
    keys.push(key);
    if(i<51 && [0,2,3,5,6].includes(i%7)) box(piano,dark,x+.017,1.085,.173,.018,.044,.219);
  }
  for(let i=-1;i<=1;i++)box(piano,brass,.085*i,.078,.103,.057,.024,.18);
  print(piano,'P O S T H U M O U S',0,1.235,.018,.806,.081,500,'#e1c892');
  api.block(-3.92,-11.78,.9,1.97); api.shadow(-3.92,-11.78,2.22,3.39,.55);
  // Keep the entire moving keyboard in one draw. Only the four keys under
  // the hands in the previous/current chord need a fresh matrix.
  const ivories=new T.InstancedMesh(cube,ivory,keys.length);
  const keyboard=group(room,-3.93,0,-11.78,PI/2);
  keyboard.add(ivories);
  keys.forEach((key,i)=>{
    key.removeFromParent(); key.updateMatrix();
    ivories.setMatrixAt(i,key.matrix);
  });
  let bass=20,treble=32;
  function depress(i,amount){
    const key=keys[i];
    key.rotation.x=amount*.033;
    key.position.y=1.038-amount*.006;
    key.updateMatrix();
    ivories.setMatrixAt(i,key.matrix);
  }
  function playKeys(a,b,left,right){
    if(bass!==a) depress(bass,0);
    if(treble!==b) depress(treble,0);
    bass=a;treble=b;
    depress(a,left);depress(b,right);
    ivories.instanceMatrix.needsUpdate=true;
  }
  batch(decor);

  function champagne(person) {
    const hand=person.rightHand;
    person.elbow=person.rightElbow;
    const flute=group(hand);
    rod(flute,glass,0,-.045,0,.037,.009);
    rod(flute,glass,0,.009,0,.005,.112);
    add(flute,new T.CylinderGeometry(.038,.021,.133,16),glass,0,.122,0);
    add(flute,new T.CylinderGeometry(.029,.020,.071,16),wine,0,.095,0);
    return flute;
  }
  function paddle(hand,number) {
    const g=group(hand);
    rod(g,dark,0,.15,0,.016,.48);
    const rim=rod(g,dark,0,.452,0,.205,.032);
    rim.rotation.x=PI/2;
    const face=flat(0xfff9f0);
    for(const side of [-1,1]){
      const layer=group(g,0,.452,side*.018,side===1?0:PI);
      add(layer,disc,face,0,0,0,.191,.191);
      print(layer,String(number),0,0,.003,.258,.174);
    }
    return {root:g,face};
  }
  function pressCamera(hand) {
    const body=group(hand), grip=group(body,.085,.038,.025);
    box(grip,dark,0,0,0,.237,.148,.104);
    const lens=rod(grip,lacquer,0,0,.083,.061,.094);
    lens.rotation.x=PI/2;
    box(grip,dark,0,.121,0,.125,.11,.087);
    const flash=box(grip,flat(0xf8f8e9),0,.136,.047,.117,.052,.018);
    return {body,flash};
  }
  const spill=group(room), fragments=[];
  for(let i=0;i<14;i++){
    const r=.07+(i%4)*.06;
    const piece=box(spill,i%2?ivory:wine,Math.sin(i*2.4)*r,.01,Math.cos(i*2.4)*r,.052,.014,.026);
    piece.rotation.y=i*1.08;
    fragments.push({piece,x:piece.position.x,z:piece.position.z,flight:.16+.068*(i%5)});
  }
  const shards=new T.InstancedMesh(cube,ivory,fragments.length);
  spill.add(shards);
  fragments.forEach(({piece},i)=>{
    piece.removeFromParent();
    shards.setColorAt(i,piece.material.color);
  });
  function scatter(t) {
    for(let i=0;i<fragments.length;i++){
      const {piece,x,z,flight}=fragments[i];
      const p=Math.min(1,t/flight), travel=p*(2-p);
      piece.position.set(x*travel,.009+4.905*flight*flight*p*(1-p),z*travel);
      piece.rotation.x=(1-p)*i;
      piece.updateMatrix();
      shards.setMatrixAt(i,piece.matrix);
    }
    shards.instanceMatrix.needsUpdate=true;
  }
  spill.visible=false;
  return {champagne,paddle,pressCamera,hammer,spill,scatter,playKeys,delivery,display,dress};
}
