import * as T from './vendor/three.module.min.js';
import {satin,tex} from './studio.js';

const PI=Math.PI, UP=new T.Vector3(0,1,0);
const V=(x,y,z)=>new T.Vector3(x,y,z);
const point=(x,y,d)=>V(x,y,-d);

// Combine fixed fittings by finish. The flower, string and printed label
// move independently, with all coordinates in first-person camera space.
function batch(group) {
  const sets=new Map();
  for(const item of group.children) {
    item.updateMatrix();
    const geo=item.geometry.clone().applyMatrix4(item.matrix);
    if(!sets.has(item.material)) sets.set(item.material,{p:[],n:[],uv:[],i:[]});
    const {p,n,uv,i}=sets.get(item.material),count=p.length/3;
    for(let k=0;k<geo.attributes.position.count;k++){
      const {position,normal,uv:coord}=geo.attributes;
      p.push(position.getX(k),position.getY(k),position.getZ(k));
      n.push(normal.getX(k),normal.getY(k),normal.getZ(k));
      uv.push(coord?.getX(k)||0,coord?.getY(k)||0);
    }
    if(geo.index) for(const j of geo.index.array)i.push(count+j);
    else for(let j=0;j<geo.attributes.position.count;j++)i.push(count+j);
    geo.dispose();
  }
  group.clear();
  for(const [mat,{p,n,uv,i}] of sets) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(i);
    group.add(new T.Mesh(g,mat));
  }
}

function grid(u,v,vertex) {
  const shape=new T.PlaneGeometry(1,1,u,v);
  const points=shape.attributes.position;
  for(let i=0;i<points.count;i++){
    const p=vertex(points.getX(i)+.5,.5-points.getY(i));
    points.setXYZ(i,p.x,p.y,p.z);
  }
  shape.computeVertexNormals();
  return shape;
}

function labelMap(round) {
  return tex(864,504,(c,w,h)=>{
    c.fillStyle='#efe8d5';c.fillRect(0,0,w,h);
    c.lineWidth=5;c.strokeStyle='#191814';
    c.beginPath();c.moveTo(44,186);c.lineTo(820,186);c.stroke();
    c.fillStyle='#141310';
    c.font='700 114px Arial, Helvetica, sans-serif';
    c.letterSpacing='-5px';
    c.fillText('LOT 0'+(round+1),42,140);
    c.font='900 145px Arial, Helvetica, sans-serif';
    c.letterSpacing='-7px';
    c.fillText('THE ARTIST',39,342,780);
    c.font='bold 77px Arial, Helvetica, sans-serif';
    c.letterSpacing='3px';
    c.fillText('DECEASED',46,454);
    for(let x=612,i=0;x<818;i++){
      const length=[4,8,2,6,9,3,3,11][i%8];
      c.fillRect(x,395,length,61);
      x+=length+4+(i%3);
    }
    c.fillStyle='#f72b18';c.beginPath();c.arc(753,98,61,0,PI*2);c.fill();
    c.fillStyle='#141310';c.beginPath();c.arc(567,86,24,0,PI*2);c.fill();
  },7);
}

export function createCoffin() {
  const root=new T.Group(), fixed=new T.Group();
  root.add(fixed);
  const lacquer=satin(0x121116,.21,.25), ebony=satin(0x222027,.36,.25);
  const gold=satin(0xdca74d,.24,.71), gilt=satin(0xffda86,.30,.56);
  const satinRed=satin(0xac0d22,.31,.10), piping=satin(0xde2235,.29,.12), oxblood=satin(0x600915,.57);
  // Keep the wardrobe separate from the lacquer, satin and brass on the box.
  const tailor=(color,roughness,metal=0)=>{
    const m=satin(color,roughness,metal);
    m.userData.tailored=true;
    m.side=T.DoubleSide;
    return m;
  };
  const wool=tailor(0x252326,.91), silk=tailor(0x51483f,.4), shirt=tailor(0x35312d,.74);
  const patent=tailor(0x191518,.175,.40), sole=tailor(0x100e10,.64), seam=tailor(0x64584d,.49);
  const glove=tailor(0xbfb5a7,.79), gloveSeam=tailor(0xa4998d,.84), cuff=tailor(0xe4d6be,.62);
  const stud=tailor(0xd8ad6b,.29,.69);
  const leaf=satin(0x40642d,.47), stem=satin(0x63833c,.5);
  const ivory=satin(0xefebd9,.58), petal=satin(0xe6ddc9,.45), pollen=satin(0x9e5010,.62);
  for(const m of [lacquer,ebony,satinRed,oxblood,leaf,ivory,petal])m.side=T.DoubleSide;
  const ball=new T.SphereGeometry(1,14,9),cube=new T.BoxGeometry();
  function add(mat,geo,pos=V(0,0,0),group=fixed){
    const m=new T.Mesh(geo,mat);m.position.copy(pos);group.add(m);return m;
  }
  function oval(mat,pos,w,h,d,group){
    const m=add(mat,ball,pos,group);m.scale.set(w,h,d);return m;
  }
  function box(mat,pos,w,h,d){
    const m=add(mat,cube,pos);m.scale.set(w,h,d);return m;
  }
  function rod(mat,a,b,r1,r2=r1,group){
    const v=b.clone().sub(a);
    const m=add(mat,new T.CylinderGeometry(r2,r1,v.length(),12),a.clone().lerp(b,.5),group);
    m.quaternion.setFromUnitVectors(UP,v.normalize());
    return m;
  }
  function curve(mat,points,r,n=16){
    const path=new T.CatmullRomCurve3(points);
    return add(mat,new T.TubeGeometry(path,n,r,7));
  }

  // The head is below the camera. The two shoulder breaks follow the player's
  // elbows and the long sides taper towards a much narrower foot board.
  const top=d=>-.236+.055*d;
  const outline=[[-.34,.075],[-.484,.602],[-.289,1.98],[.289,1.98],[.484,.602],[.34,.075]];
  box(oxblood,point(0,-.469,1.016),.643,.033,1.90);
  for(let i=0;i<outline.length-1;i++){
    const [xa,da]=outline[i], [xb,db]=outline[i+1];
    const length=Math.hypot(xb-xa,db-da),nx=(db-da)/length,nz=(xb-xa)/length;
    const yaw=Math.atan2(nx,nz);
    const on=(u,h,offset=0)=>{
      const d=da+(db-da)*u;
      return point(xa+(xb-xa)*u+offset*nx,top(d)+h,d-offset*nz);
    };
    const panel=(m,h1,h2,start,end)=>add(m,grid(1,1,(u,v)=>on(u,h1+(h2-h1)*v,start+(end-start)*v)));
    panel(lacquer,0,-.31,-.063,-.063);
    panel(ebony,.003,.003,-.088,.004);
    panel(oxblood,-.013,-.332,0,0);
    // Pressure along each diagonal seam makes actual diamond-shaped cushions.
    const count=Math.max(2,Math.round(length/.194));
    add(satinRed,grid(count*14,40,(u,v)=>{
      const a=u*count+2*v,b=u*count-2*v;
      const puff=Math.pow(Math.abs(Math.sin(PI*a)*Math.sin(PI*b)),.37);
      return on(u,-.011-v*.278,.004+.037*puff);
    }));
    for(let row=1;row<=3;row++)for(let j=0;j<count;j++){
      const u=(j+(row%2)*.5)/count;
      if(u>.02)oval(gold,on(u,-.011-row*.0695,.013),.0085,.0085,.0085);
    }
    for(const [m,h,d,r] of [[lacquer,-.002,-.081,.021],[gold,.011,-.055,.0045],
      [gold,.006,-.013,.0035],[piping,-.007,.007,.012],[oxblood,-.278,.012,.014]]){
      rod(m,on(-.012,h,d),on(1.012,h,d),r);
    }
    // Brass hinges on the rim, closely spaced rivets and a rounded barrel.
    for(const u of (i===2?[.16,.84]:[.16,.50,.84])) {
      const plate=box(gold,on(u,.009,-.032),.099,.009,.054);
      plate.rotation.order='YXZ';
      plate.rotation.y=yaw;
      plate.rotation.z=(db-da)*.055/length;
      rod(gilt,on(u-.058/length,.016,-.052),on(u+.058/length,.016,-.052),.009);
      for(const s of [-1,1]) oval(gilt,on(u+s*.034/length,.016,-.021),.006,.003,.006);
    }
  }

  // Cut the clothing from planar panels. Independent vertices keep each
  // triangular fold sharp when the material is relit by the gallery.
  function panels(mat,faces) {
    const xyz=[];
    for(const [a,b,c] of faces)xyz.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.computeVertexNormals();
    add(mat,geo);
  }
  function fitted(mat,rings) {
    const faces=[],n=rings[0].length;
    for(let i=1;i<rings.length;i++) {
      const a=rings[i-1],b=rings[i];
      for(let j=0;j<n;j++){
        const k=(j+1)%n;
        if((i+j)%2) faces.push([a[j],a[k],b[j]],[b[j],a[k],b[k]]);
        else faces.push([a[j],a[k],b[k]],[a[j],b[k],b[j]]);
      }
    }
    const a=rings[0],b=rings[rings.length-1];
    for(let j=1;j<n-1;j++)faces.push([a[0],a[j+1],a[j]],[b[0],b[j],b[j+1]]);
    panels(mat,faces);
  }
  function edge(mat,a,b,width) {
    const axis=b.clone().sub(a);
    const bar=box(mat,a.clone().lerp(b,.5),width,axis.length(),width);
    bar.quaternion.setFromUnitVectors(UP,axis.normalize());
  }
  const cloth=[[-.99,-.18],[-.83,.57],[-.43,.88],[.02,1],[.56,.84],[1,.35],[.91,-.48],[.35,-1],[-.69,-.88]];
  for(const s of [-1,1]){
    box(lacquer,point(s*.318,top(1.998)-.016,1.998),.101,.051,.131);
    oval(gold,point(s*.321,top(1.998)+.008,2.00),.048,.013,.047);
    // Pressed trouser crease, broken at the knee, and the folded ankle hem.
    const leg=[[.705,.351,.117],[1.10,.344,.104],[1.21,.337,.099],
      [1.32,.331,.089],[1.54,.333,.077],[1.586,.328,.085],[1.65,.332,.076]];
    fitted(wool,leg.map(([d,h,r],i)=>cloth.map(([x,y],j)=>{
      const fold=i>0&&i<6 ? .018*Math.sin(i*3+j*5) : 0;
      return point(s*(.106+x*r),y*r-h,d+fold);
    })));
    // A clipped toe, raised welt and faceted vamp, all splayed slightly.
    const shoe=(x,y,d)=>point(s*(x+.124+.088*(y+.107)),y,d);
    const outline=[[-.062,-.105],[-.093,-.142],[-.096,-.205],[-.069,-.304],
      [-.068,-.398],[-.048,-.423],[.058,-.426],[.073,-.399],[.073,-.291],
      [.092,-.198],[.088,-.147],[.061,-.106]];
    fitted(sole,[1.864,1.831,1.822].map((d,i)=>outline.map(([x,y])=>shoe(x*(i===1?1.03:1),y,d))));
    const profile=[[0,0],[.67,.074],[1,.44],[.93,1],[-.92,1],[-1,.42],[-.61,.069]];
    fitted(patent,[[-.109,.054,1.784],[-.133,.083,1.705],[-.189,.092,1.678],
      [-.21,.087,1.684],[-.25,.075,1.668],[-.335,.062,1.703],[-.407,.062,1.781]]
      .map(([y,w,d],i)=>profile.map(([x,z])=>shoe(x*w,y+(i===1 ? .017*x : 0),d+(1.83-d)*z))));
    for(const q of [-1,1]){
      edge(seam,shoe(0,-.205,1.678),shoe(.061*q,-.205,1.689),.0035);
      edge(seam,shoe(.061*q,-.205,1.689),shoe(.089*q,-.205,1.741),.0035);
      for(let j=0;j<3;j++){
        const y=-.231-j*.021,d=1.664+j*.003;
        edge(silk,shoe(-.032,y+q*.008,d),shoe(.032,y-q*.008,d),.005);
      }
    }
  }

  fitted(wool,[[.20,.237,.126],[.436,.243,.139],[.676,.226,.13],[.94,.188,.089]]
    .map(([d,w,h])=>cloth.map(([x,y])=>point(x*w,-.346+y*h,d))));
  const left=point(-.123,-.188,.286),right=point(.123,-.188,.286),tip=point(0,-.214,.59);
  panels(shirt,[[left,right,tip]]);
  panels(sole,[[point(-.032,-.182,.282),point(.032,-.182,.282),point(0,-.202,.56)]]);
  for(const s of [-1,1]){
    const lapel=(x,y,d)=>point(s*x,-y,d);
    const a=lapel(.183,.193,.288),b=lapel(.107,.162,.369),c=lapel(.127,.192,.398);
    const d=lapel(.154,.204,.432),e=lapel(.017,.212,.559),f=lapel(.061,.191,.32);
    panels(silk,[[a,b,f],[b,c,d],[b,d,e],[b,e,f]]);
    // Stagger the seam lines to catch light across each elbow and cuff.
    const start=point(s*.303,-.327,.344),end=point(s*.097,-.19,.652);
    const length=end.clone().sub(start),side=V(length.z,0,-length.x).normalize();
    const normal=side.clone().cross(length).normalize();
    if(normal.y<0)normal.negate();
    function arm(t,x,y) {
      return start.clone().addScaledVector(length,t).addScaledVector(side,x*s).addScaledVector(normal,y);
    }
    function ring(t,w,h,crease=0,spin=0){
      return cloth.map(([x,y],j)=>arm(t+crease*Math.sin(j*2.7),w*(x-y*spin),h*(y+x*spin)));
    }
    fitted(wool,[ring(.01,.115,.104),ring(.32,.107,.099,.069,-.26),
      ring(.51,.084,.071,.061,.17),ring(.67,.098,.086,.055,-.15),ring(.851,.078,.073)]);
    fitted(silk,[ring(.842,.078,.074),ring(.862,.078,.074)]);
    fitted(cuff,[ring(.857,.07,.066),ring(.972,.062,.060,.012,.05)]);
    rod(stud,arm(.924,0,.063),arm(.924,0,.069),.009,.008);
    for(let j=0;j<3;j++){
      const t=.787-.066*j;
      const button=arm(t,-.011,[.076,.081,.082][j]);
      const pin=add(stud,new T.CylinderGeometry(.006,.007,.009,8),button);
      pin.quaternion.setFromUnitVectors(UP,normal);
    }
  }

  // Overlapping gloves. Broad leather planes across the palm taper into
  // individually bent fingertips, with three stitched dorsal ribs.
  function hand(side,y,d){
    const pt=(x,h,q)=>point(side*x-(side>0 ? .033 : 0),y+h,d+q);
    const bevel=[[-1,-.28],[-.85,.56],[-.42,.96],[.44,1],[.91,.54],[1,-.34],[.58,-.94],[-.62,-.91]];
    function section(x,h,z,w,r) {
      return bevel.map(([u,v])=>pt(x,h+v*r,z+u*w));
    }
    fitted(glove,[section(.121,-.018,-.028,.04,.038),section(.077,.002,-.001,.056,.041),
      section(.033,.003,.016,.06,.035),section(.006,.002,.025,.052,.025)]);
    for(let j=0;j<4;j++){
      const z=(1.5-j)*.025,r=.0136-j*.00045,lift=.015-j*.002;
      const end=-.077+Math.abs(1-j)*.011;
      fitted(glove,[section(.029,.013,z+.017,r*1.14,r*1.2),
        section(-.011,lift+.004,z+.036,r,r*1.05),section(-.036,lift,z+.047,r,r),
        section(end+.007,-.004-j*.004,z+.053,r*.88,r*.91),
        section(end,-.012-j*.004,z+.054,r*.53,r*.54)]);
      if(j<3)edge(gloveSeam,pt(.079,.042,z-.011),pt(.026,.037,z+.013),.0014);
    }
    fitted(glove,[section(.086,.004,-.026,.018,.02),section(.051,.008,-.053,.019,.022),
      section(.029,-.001,-.059,.017,.02),section(.003,-.014,-.056,.014,.017),
      section(-.004,-.02,-.052,.008,.01)]);
  }
  hand(1,-.206,.605);
  hand(-1,-.173,.677);

  const calyx=point(-.194,-.155,.978);
  curve(stem,[point(.079,-.181,.507),point(.023,-.18,.604),
    point(-.090,-.159,.815),point(-.171,-.182,1.012),calyx],.0058);
  for(const [x,y,d,dx,dy,dd] of [[-.077,-.16,.792,.064,-.012,.202],
    [-.094,-.16,.809,.016,.028,.271],[-.169,-.183,1.004,-.18,-.034,.044]]) {
    add(leaf,grid(16,6,(u,v)=>{
      const breadth=Math.sin(u*PI)*.035;
      const z=(v-.5)*2*breadth;
      const length=Math.hypot(dd,dx);
      return point(x+dx*u+z*dd/length,y+dy*u+Math.sin(PI*u)*.012-Math.abs(z)*.36,d+dd*u-z*dx/length);
    }));
  }
  const flower=new T.Group(); root.add(flower);
  flower.position.copy(calyx);
  flower.rotation.set(-.18,-.16,.29);
  const petals=[];
  for(let j=0;j<6;j++){
    const arm=new T.Group();flower.add(arm);
    arm.rotation.z=PI*j/3;
    const shape=grid(10,18,(u,v)=>{
      const x=(u-.5)*2, bell=Math.sin(Math.pow(v,1.21)*PI);
      return V(x*.031*Math.pow(bell,.84),.007+.084*v,
        .043*Math.sin(v*PI)+.018*v+.021*x*x*bell);
    });
    const blade=add(j%2?ivory:petal,shape,V(0,0,j%2?.003:0),arm);
    petals.push(blade);
  }
  for(let j=0;j<6;j++){
    const a=PI*j/3+.26;
    const p=V(.019*Math.cos(a),.019*Math.sin(a),.068+.006*Math.cos(3*a));
    rod(gilt,V(0,0,.01),p,.0018,.0011,flower);
    oval(pollen,p,.0026,.007,.0023,flower).rotation.z=a;
  }
  oval(stem,V(0,0,.069),.004,.004,.007,flower);
  const label=new T.Group();root.add(label);
  const maps=[0,1,2].map(labelMap);
  const stock=new T.MeshBasicMaterial({map:maps[0]});
  add(satin(0xc3b9a2,.87),cube,V(0,0,-.002),label).scale.set(.153,.09,.003);
  add(stock,new T.PlaneGeometry(.153,.09),V(0,0,0),label);
  oval(gilt,V(.024,.03,.002),.004,.004,.003,label);
  add(gold,new T.TubeGeometry(new T.CatmullRomCurve3([
    V(.024,.03,.003),V(.019,.056,.004),V(-.005,.074,-.021),V(-.028,.051,-.15)
  ]),18,.0013,6),V(0,0,0),label);

  batch(fixed);
  root.visible=false;
  function update(amount,round,t,aspect){
    root.visible=amount>.001;
    if(!root.visible)return;
    const a=T.MathUtils.clamp(amount,0,1), left=1-a;
    root.position.set(0,-1.02*left**2.55,.14*left);
    root.rotation.x=-.021*Math.sin(a*PI);
    const sx=T.MathUtils.clamp(Math.sqrt(aspect/1.49),.51,1.15);
    root.scale.x=sx;
    const narrow=T.MathUtils.clamp((1.1-aspect)*1.42,0,1);
    const inset=Math.min(1,aspect/.459);
    label.position.set((.142-.102*narrow)*inset,-.146+.015*narrow,-.473).multiplyScalar(.78);
    label.rotation.set(-.34,-.064,-.145+.035*narrow);
    label.scale.set((.705+.158*narrow)*inset,.705,.705);
    stock.map=maps[round]||maps[0];
    const bloom=T.MathUtils.smoothstep(a,.39,.98);
    flower.rotation.z=.27+.08*bloom+.016*Math.sin(t*1.21);
    for(let j=0;j<6;j++)petals[j].rotation.x=(1-bloom)*1.11+(j%2 ? .098 : -.104);
  }
  return {root,update};
}
