import * as T from './vendor/three.module.min.js';
import {Cut,tint,wool,silk,skin,leather,metal} from './cut.js';
const shoe=0x211d1c,ebony=0x161415,calico=0xf5ebd7,brass=0xc3985b;
// Local negative Y follows each joint to the next one. Both sleeve halves
// overlap at the bent elbow, so the wool covers even the drinking pose.
function sleeve(f){
  const upper=new Cut(f.v+2),lower=new Cut(f.v*3+12);
  const c=f.jacket,small=f.female&&!['coat','overcoat','scarf'].includes(f.cut);
  const a=small?.067:.077,b=small?.054:.061;
  upper.loft(c,[
    [-.366,.042,.044,.024,0,.135,.002,.68],
    [-.318,b,.063,.016,0,-.077,.007,.79,.006],
    [-.252,b+.003,.063,.009,0,.157,.003,1,-.027],
    [-.113,a,.078,.002,0,-.156,.005,.96,.013],
    [-.024,a+.003,.086,-.002,0,.042,.002,1.05,-.005],
    [.031,a-.009,.073,-.005,0,.082,.003,1.13,-.018],
    [.048,a-.042,.045,-.007,0,0,0,1.04,-.006]
  ],8,.81);
  lower.loft(c,[
    [-.263,b-.002,b-.003,.026,0,-.09,.002,.74],
    [-.248,b+.001,b+.002,.026,0,-.09,.001,.98,.004],
    [-.175,b-.002,b,.022,0,.13,.004,1.01,-.019],
    [-.056,b+.004,b+.006,.009,0,-.11,.007,.96,.015],
    [-.016,b+.007,b+.004,.002,0,.214,.004,.8,-.012],
    [.043,b-.012,.048,-.008,0,-.04,0,.74]
  ],8,.8);
  const trim=f.cut==='scarf'||f.skirt||f.cut==='stripes';
  lower.loft(trim?ebony:calico,[[-.287,.046,.045,.026],[-.25,.05,.05,.026]],9,.83,silk);
  lower.loft(tint(c,.6),[[-.254,b+.002,b+.002,.026],[-.25,b+.003,b+.003,.026]],8,.82);
  if(f.cut==='scarf'||f.cut==='stripes'){
    for(let i=0;i<3;i++){
      const y=-.213+i*.045;
      lower.loft(f.cut==='scarf'?ebony:calico,[[y,b+.005,b+.006,.019],[y+.015,b+.005,b+.006,.019]],8,.84,silk);
    }
  }else{
    for(let i=0;i<3;i++){
      const y=-.226+i*.023;
      lower.stud(f.skirt?brass:tint(c,.45),.026,y,b+.018,.007,.003,metal);
    }
    lower.stud(brass,-.017,-.273,.069,.006);
  }
  return {upper:upper.mesh(),lower:lower.mesh()};
}
function palm(f,s,closed){
  const c=f.face,g=new Cut(f.v+18);
  g.loft(c,[[-.079,.039,.028,.009,0,0,0,.75],[-.052,.044,.034,.002],
    [-.017,.041,.035,0,0,-.18,.002], [.014,.032,.028],[.048,.033,.031,0,0,0,0,.57]],8,.86,skin);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.021*s;
    const r=.009+(i===1||i===2?.0017:0);
    const y=[-.127,-.138,-.131,-.109][i];
    const bend=(closed?.027:.011)+.003*i;
    g.loft(c,[[y,r*.61,.006,bend+.011,x*.86,0,0,.9],
      [y+.011,r,.011,bend+.007,x*.96],[-.092,r+.001,.012,bend*.58,x],
      [-.067,r+.002,.017,.007,x],[-.054,r,.012,0,x]],6,.92,skin);
    if(i===2&&(f.female||f.v%2===0))g.loft(brass,[
      [-.091,r+.002,.014,bend*.57,x],[-.084,r+.003,.015,bend*.45,x]],8,.98,metal);
  }
  g.loft(c,[[-.064,.009,.012,.043,-.043*s],[-.046,.016,.018,.036,-.048*s],
    [-.014,.018,.019,.024,-.036*s],[.004,.012,.013,.012,-.025*s]],7,.88,skin);
  return g.mesh();
}

// A relaxed pinch around the stem. The thumb and index finger meet at
// the far side of the glass, with the little finger trailing below.
export function stemGrip(f){
  const c=f.face,g=new Cut(f.v+18);
  g.loft(c,[[-.079,.024,.027,.004,0],[-.062,.026,.037,0,-.001],
    [-.028,.026,.034],[.009,.029,.03],[.048,.028,.026,0,0,0,0,.62]],8,.86,skin);
  for(let i=0;i<4;i++){
    const y=.029-.019*i,z=[.093,.096,.088,.078][i],r=i===3?.0085:.0105;
    const free=i===3;
    g.loft(c,[[-z-.012,r*.56,r*.68,y-.005,free?.013:.049],
      [-z-.009,r-.001,r,y-.002,free?.004:.037],
      [-z,r,r+.001,y,free?-.01:.009],[-.071,r+.002,r+.001,y,-.002],
      [-.054,r+.003,r+.002,y*.88,-.003]],7,.93,skin);
    if(i===2)g.loft(0xdcb668,[[-.082,.013,.012,y,.006],[-.076,.013,.012,y,.002]],8,.96,metal);
  }
  g.loft(c,[[-.081,.009,.009,.017,.05],[-.067,.012,.014,.017,.044],
    [-.05,.014,.017,.012,.038],[-.022,.017,.022,.01,.024],
    [-.002,.013,.016,.005,.012]],7,.92,skin);
  return g.mesh().rotateX(-Math.PI/2);
}

function leg(f){
  const g=new Cut(f.v+5);
  const flare=f.cut==='overcoat'||f.cut==='stripes'||f.cut==='wrap';
  const thin=f.skirt,ankle=thin?.043:flare?.086:.066;
  const outer=thin?.052:f.female?.084:.092;
  const c=thin?0x312c29:f.pants;
  g.loft(c,[
    [-.831,ankle-.01,.069,0,0,-.02,0,.49],
    [-.799,ankle+.003,ankle+.012,.004,0,.083,.002,.75,-.009],
    [-.775,ankle+.006,ankle+.014,.013,0,.204,.004,.86,.021],
    [-.718,ankle-.006,ankle+.002,0,0,-.068,.005,1.03,-.019],
    [-.52,thin?.056:.074,thin?.067:.078,-.009,0,.08,.003,.89,.009],
    [-.447,thin?.055:.071,thin?.071:.077,.021,0,-.071,.005,1.05,-.03],
    [-.387,thin?.051:.079,thin?.063:.083,thin?.003:.023,0,.11,.004,.86,.024],
    [-.161,outer,thin?.059:.101,-.008,0,-.092,.003,.94,-.014],
    [-.043,outer+.003,thin?.061:.099,-.003,0,.043,0,.61],
    [.035,outer-.001,thin?.054:.094,0,0,.036,0,.39]
  ],9,.84,wool,(p,i,j,ca)=>{
    if(!j&&i>1&&i<8){p[2]+=.009;p[3]*=1.1}
    if(ca<-.78&&i===5)p[3]*=.54;
    return p;
  });
  const soleIndex=g.points.length/3;
  // Stacked heel, thin welt and a clipped Oxford toe with a separate vamp.
  const length=thin?.136:.154;
  g.loft(ebony,[[-.907,.069,length-.006,.058,0,0,0,.58],
    [-.897,.075,length+.001,.058],[-.88,.075,length+.001,.058]],10,.63,leather);
  g.loft(tint(shoe,1.45),[[-.885,.076,length+.002,.058],[-.878,.075,length,.058]],10,.63,leather);
  g.loft(shoe,[[-.88,.073,length,.058],
    [-.857,.072,length-.002,.057,0,.01],
    [-.825,.069,.136,.045,0,-.03],
    [-.79,.059,.089,.009],[-.765,.056,.065,-.006]],10,.72,leather,(p,i,j,ca)=>{
      if(i===2&&ca>.5)p[1]-=.011;
      if(i===3&&ca<0)p[1]-=.01;
      return p;
    });
  if(thin){
    g.loft(shoe,[[-.809,.061,.084,0],[-.74,.06,.073],
      [-.562,.076,.085,-.004,0,.09],[-.519,.071,.085]],9,.79,leather);
    g.loft(brass,[[-.547,.075,.088,-.004],[-.541,.075,.088,-.004]],9,.79,metal);
  }else{
    for(let j=0;j<3;j++){
      const y=-.826+.007*j,z=.156-.014*j;
      g.panel(ebony,[[-.03,y,z],[.03,y,z],[.027,y+.003,z-.004],[-.027,y+.003,z-.004]],.003,leather);
    }
    if(f.v%3===0)g.panel(brass,[[-.036,-.84,.182],[.036,-.84,.182],[.036,-.834,.176],[-.036,-.834,.176]],.009,metal);
  }
  // Bind the trouser mesh continuously across the knee. The sole and welt
  // are rigid and the shaft of a tall boot travels with the shin.
  const mesh=g.mesh(),p=mesh.attributes.position;
  const ids=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4);
  for(let i=0;i<p.count;i++){
    const y=-p.getY(i);
    const bend=T.MathUtils.smoothstep(y,.34,.49);
    const toe=i>=soleIndex&&y>.765?1:T.MathUtils.smoothstep(y,.76,.83);
    ids[i*4+1]=1;ids[i*4+2]=2;
    weights[i*4]=1-bend;weights[i*4+1]=bend-toe;weights[i*4+2]=toe;
  }
  mesh.setAttribute('skinIndex',new T.BufferAttribute(ids,4));
  mesh.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  return mesh;
}
export function limbs(f){
  return {...sleeve(f),left:palm(f,1,false),right:palm(f,-1,true),leg:leg(f)};
}
