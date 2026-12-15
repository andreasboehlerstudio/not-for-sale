import {Cut,tint,wool,silk,skin,leather,metal} from './cut.js';
const ink=0x1b191a,gold=0xd4a667,ivory=0xf2e5d0,red=0xe7261d;
const sides=[-1,1];
const women=new Set([1,3,7,8,11,12,14,15,19,21,25,26,29]);
const fabric=[0x242336,0x191a25,0xdbbc8a,0x15605f,0x773b49,0x4f565e,
  0x1e1e2b,0x322c40,0xe1cfac,0x174c55,0x1e293d,0x1f3146,
  0x4b565f,0x1c1e29,0xe7d9bb,0x135063,0xa97332,0x232336,
  0x143948,0x382a2a,0xc9a471,0x165555,0x313949,0x45323a,
  0x1e1f29,0x563451,0x1b2b3c,0xe9d9b4,0x1a4858,0x342940];
const complexion=[0xd59467,0x975236,0xeeb797,0xbd7247,0x764434,0xe7a675,0xe3aa84];
export function costume(v,custom){
  const female=women.has(v),artist=v===22&&custom===0xe32e20,crew=custom===0x2d3e50;
  const hero=v===30;
  const jacket=custom??(hero?0xb7a28b:fabric[v%fabric.length]);
  const face=hero?0xd6956e:complexion[(3*v)%7];
  const cut=hero?'open':artist?'artist':crew?'crew':[
    'dinner','belt','overcoat','wrap','scarf','knit','curator','scarf','wrap','overcoat',
    'dinner','stripes','knit','dinner','scarf','belt','overcoat','press','suit','wrap',
    'suit','belt','stripes','suit','overcoat','scarf','stripes','overcoat','dinner','suit'
  ][v%30];
  const formal=cut==='dinner'||cut==='suit';
  const skirt=cut==='belt'||cut==='wrap';
  const pants=crew?tint(jacket,.8):artist||hero||cut==='overcoat'?0x201e1e:
    formal||skirt||v%3===0?tint(jacket,.69):0x2a2929;
  const shirt=formal||cut==='wrap'||v===27?ivory:hero?0x423d38:0x282629;
  const accent=cut==='scarf'?(v===7?0x5c4d62:v===4?0xf9dda3:0xe6a43e):[red,ivory,0x166765,gold,0xe5bd73,ivory][v%6];
  const width=female?.192:crew?.22:hero?.204:.215;
  return {v,jacket,pants,shirt,accent,face,cut,female,artist,crew,hero,skirt,formal,width};
}

function lapels(g,s,f){
  const {cut,jacket,hero,female}=f;
  const dark=cut==='dinner',deep=hero||cut==='open'||cut==='overcoat';
  const edge=dark?0x1a191a:tint(jacket,hero?1.38:1.16);
  const plane=(x,y,z,k=1)=>[s*x*(female?.90:1),y,z,k];
  const low=plane(deep?.051:.008,deep?1.142:1.211,.154,.83);
  const notch=plane(.142,1.467,.125);
  const fold=plane(.098,1.475,.147,.96);
  const end=plane(.069,1.535,.06,1.1);
  // A separate roll, undercollar, gorge and notch give the jacket real depth.
  g.panel(tint(edge,.54),[plane(.103,1.451,.13),plane(.19,1.427,.093),low],.017);
  g.panel(edge,[low,plane(.186,1.45,.124),notch,fold],.012,dark?silk:wool);
  g.panel(edge,[fold,notch,plane(.169,1.48,.085),end],.012,wool,1.11);
  g.panel(tint(edge,.86),[low,fold,end,plane(.076,1.496,.104)],.009,silk);
  if(!hero&&cut!=='dinner')g.panel(tint(jacket,.82),[
    plane(.081,1.044,.133),plane(.177,1.079,.089),plane(.178,1.091,.089),plane(.08,1.056,.134)
  ],.014);
}

function shell(g,f){
  const {jacket,female,cut,width,hero}=f;
  const coat=cut==='overcoat',deep=hero||cut==='open'||coat;
  const hem=coat?.707:cut==='wrap'?.975:.92;
  const w=female?.139:coat?.176:.161;
  const open=deep?.049:.004;
  // Front opening, side seam and centre back of one half pattern.
  const sections=[
    [hem,deep?.063:.028,.126,w+.046,.131,.118,.008,.78],
    [1.029,deep?.038:.001,.135,w+.022,.134,.116,-.024,.91],
    [1.165,open,.136,w,.122,.106,.017,1],
    [1.338,deep?.062:.046,.144,width-.011,.144,.123,-.019,1],
    [1.446,.084,.132,width+.014,.119,.113,.013,1.08],
    [1.506,.065,.066,width-.024,.077,.083,0,1.12]
  ];
  for(const s of sides){
    const panels=sections.map(([y,o,d,a,b,z,crease,k],i)=>{
      const high=i===sections.length-1, last=i===0;
      const corner=high?1.457:y;
      return [
        [s*o,high?1.523:last?y+.028:y,d,k],
        [s*(o*.29+.49*a),y+(high?-.018:crease*.46),b*.965,k*.98],
        [s*a*.873,corner+crease,b*.638,k*1.04],
        [s*a,corner+(high?-.014:-crease*.21),-.008,k*.91],
        [s*a*.84,corner+crease*.82,-z*.72,k],
        [s*a*.53,y+crease,-z*.947,k*.96],
        [0,y+(high?.022:.004),-z,k]
      ];
    });
    for(let i=1;i<panels.length;i++){
      const lo=panels[i-1],hi=panels[i];
      for(let j=0;j<6;j++){
        g.quad(lo[j],lo[j+1],hi[j+1],hi[j],jacket,j===0?1.04:.99,wool,s,(i+j+(s>0?1:0))%2);
      }
      const fold=p=>[p[0],p[1],p[2]-.028];
      g.quad(lo[0],hi[0],fold(hi[0]),fold(lo[0]),jacket,.43,wool,s);
    }
    const crown=panels.at(-1),bottom=panels[0];
    for(let j=0;j<6;j++){
      g.tri([s*.055,1.495,-.01],crown[j],crown[j+1],jacket,.96,wool,s);
      g.tri([s*.065,hem,.008],bottom[j+1],bottom[j],jacket,.54,wool,s);
    }
    lapels(g,s,f);
  }
  if(!deep&&cut!=='belt')for(let j=0;j<2;j++)g.stud(0x392c22,0,1.134-j*.081,.137,.009);
  if(cut==='curator')g.stud(red,-.139,1.352,.135,.023,.005,silk);
  if(cut==='belt'||cut==='overcoat'){
    g.loft(ink,[[1.103,coat?.203:.17,.143],[1.154,coat?.19:.161,.142]],14,.7,leather);
    g.panel(gold,[[-.032,1.106,.149],[.032,1.106,.149],[.032,1.15,.149],[-.032,1.15,.149]],.009,metal);
    g.panel(ink,[[-.025,1.114,.151],[.024,1.114,.151],[.024,1.142,.151],[-.025,1.142,.151]],.008,leather);
  }
  if(cut==='dinner'||cut==='suit'){
    g.panel(ivory,[[.12,1.333,.129],[.157,1.365,.098],[.169,1.349,.088],[.16,1.332,.096]],.013,silk);
    g.panel(tint(jacket,.86),[[.114,1.325,.132],[.169,1.328,.09],[.169,1.34,.09],[.114,1.337,.132]],.012);
  }
}

// Separate the garment below the waist so a bow or turn never drags the
// skirt away from the hips. Bias the hem forward as a knee passes underneath.
export function waist(f){
  const {v,jacket,pants,cut}=f;
  const g=new Cut(v+1);
  if(!f.skirt)g.loft(pants,[[.844,.164,.099,-.017,0,.031,0,.58],[.946,.176,.111,-.013],
    [1.014,.149,.106,-.006]],12,.77);
  if(!f.skirt)g.loft(ink,[[.971,.158,.114,-.004],[1.009,.155,.112,-.004]],14,.76,leather);
  if(f.skirt){
    const check=cut==='belt',hb=check?.279:.222;
    const skirtRadius=y=>.171+(hb-.171)*Math.min(1,(.94-y)/.38);
    const dress=(y,r=0)=>[y,skirtRadius(y)+r,.127+.054*(.94-y)/.38+r,.003];
    g.loft(jacket,[dress(.552),dress(.658),dress(.85),[1.034,.169,.132]],16,1);
    g.loft(ink,[dress(.551,.002),dress(.582,.002)],16,1);
    if(check)for(let i=0;i<16;i++){
      const corner=(y,v)=>{
        const angle=(i+v)*Math.PI/8,sec=dress(y,.003);
        return [sec[1]*Math.sin(angle),y,sec[2]*Math.cos(angle)+.003];
      };
      g.quad(corner(.61,0),corner(.661,.5),corner(.71,0),corner(.661,-.5),i%2?0xa9b8b4:ivory,1,silk);
    }
  }
  const mesh=g.mesh();
  if(f.skirt){
    const p=mesh.attributes.position, delta=p.clone();
    for(let i=0;i<p.count;i++){
      const k=Math.pow(Math.max(0,1-p.getY(i)),1.6);
      delta.setXYZ(i,p.getX(i)*k*.26,0,k*(.19+p.getZ(i)*2.65));
    }
    mesh.morphAttributes.position=[delta];
    mesh.morphTargetsRelative=true;
  }
  return mesh;
}

export function torso(f){
  const {v,shirt,cut,jacket,face,female,pants,artist,crew,width,accent}=f;
  const g=new Cut(v+1);
  const minimalist=artist||crew||cut==='knit'||cut==='stripes';
  const depth=artist?.168:.117;
  // Neck continues through the jaw. Occlusion is baked into the upper ring.
  g.loft(face,[[1.432,.079,.075,.016,0,0,0,.7],[1.496,.061,.063,.008],
    [1.558,.054,.057,.003,0,0,0,.65],[1.615,.065,.057,-.009,0,0,0,.32]],10,.91,skin);
  if(minimalist){
    g.loft(jacket,[[.919,.177,depth,0,0,0,.004,.75],[1.033,.16,depth*.96,0,0,.03,.008],
      [1.152,.152,depth*.935,0,0,-.07,.004],[1.314,.177,depth,0,0,.034,.003],
      [1.436,width,.117],[1.488,.092,.084]],12,.77);
    g.loft(artist?ivory:tint(jacket,.77),[[1.458,.082,.08],[1.518,.075,.071]],10,.81);
    if(cut==='stripes'){
      for(let j=0;j<5;j++){
        const y=1.122+j*.051;
        const stripe=z=>[z,.163+(z-1.10)*.121,.122,0,0,0,0,1];
        g.loft(ivory,[stripe(y),stripe(y+.021)],12,.78);
      }
    }
    if(artist)for(let i=0;i<3;i++)g.panel(ink,[[-.096,1.368+i*.02,.175],[.096,1.368+i*.02,.175],[.096,1.377+i*.02,.175],[-.096,1.377+i*.02,.175]]);
    if(crew){
      g.panel(ink,[[-.005,.94,.13],[.005,.94,.13],[.005,1.46,.13],[-.005,1.46,.13]],.035);
      for(const s of sides)g.panel(tint(jacket,.65),[[s*.069,1.223,.122],[s*.157,1.237,.082],[s*.157,1.27,.082],[s*.069,1.257,.122]],.017);
    }
  }else{
    // Full shirt with an unbuttoned V under the lapel roll.
    g.loft(shirt,[[1.004,.102,.069,.038,0,0,0,.51],[1.138,.106,.075,.039,0,.031,0,.73],
      [1.326,.137,.085,.037],[1.435,.115,.08,.032],[1.478,.065,.060,.012]],12,.8,silk);
    g.panel(tint(shirt,.73),[[-.009,1.013,.115],[.008,1.013,.115],[.008,1.445,.129],[-.009,1.445,.129]],.013);
    if(!f.formal)g.panel(face,[[0,1.439,.133],[-.061,1.505,.057],[.061,1.505,.057]],.012,skin,.69);
    for(const s of sides){
      g.panel(tint(shirt,1.12),[[s*.006,1.446,.134],[s*.059,1.512,.062],[s*.092,1.437,.121],[s*.064,1.46,.132]],.015,silk);
    }
    if(f.formal){
      if(cut==='dinner'){
        for(const s of sides)g.panel(ink,[[0,1.45,.143],[s*.061,1.467,.135],[s*.054,1.406,.136],[0,1.426,.143]],.016,silk);
        g.stud(ink,0,1.435,.15,.016,.006,silk);
      }else{
        g.panel(accent,[[0,1.172,.142],[-.024,1.204,.141],[-.009,1.427,.137],[.009,1.427,.137],[.024,1.204,.141]],.01,silk);
        g.panel(tint(accent,.81),[[-.02,1.455,.132],[.02,1.455,.132],[.011,1.421,.149],[-.011,1.421,.149]],.011,silk);
      }
    }
    shell(g,f);
    if(cut==='scarf'){
      // The bias fold stands clear of both lapels and drapes over the right hip.
      g.loft(accent,[[1.418,.102,.107,.041],[1.458,.13,.129,.033,0,.12,0,1.07,-.023],
        [1.50,.114,.117,.014],[1.518,.08,.096]],10,.81,silk);
      const braid=[
        [[-.123,1.467,.118],[-.056,1.466,.166],[.009,1.437,.151]],
        [[-.102,1.379,.157],[-.039,1.375,.189],[.018,1.373,.164]],
        [[-.035,1.257,.174],[.012,1.283,.19],[.058,1.3,.166]],
        [[.102,1.057,.144],[.139,1.08,.154],[.174,1.114,.117]]
      ];
      const mix=(p,q,u)=>p.map((x,i)=>x+(q[i]-x)*u);
      const fold=u=>braid[2].map((p,j)=>mix(p,braid[3][j],u));
      const rows=[braid[0],braid[1],braid[2],fold(.7),fold(.74),fold(.8),fold(.84),braid[3]];
      for(let i=1;i<rows.length;i++){
        const a=rows[i-1],b=rows[i],c=i===4||i===6?tint(accent,.3):accent;
        for(let j=0;j<2;j++)g.panel(c,[b[j],b[j+1],a[j+1],a[j]],.012,silk,j?.81:1);
      }
    }
    if(female&&(cut==='wrap'||cut==='belt')){
      for(let j=0;j<15;j++){
        const a=(j-7)*.14,x=.083*Math.sin(a),z=.146-.015*Math.abs(x)*10;
        g.stud(j%4?ivory:gold,x,1.4+.064*(1-Math.cos(a)),z,.008);
      }
    }
  }
  return g.mesh();
}
