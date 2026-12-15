import * as T from './vendor/three.module.min.js';

// Self-Made Man. All dimensions in metres. The casting is built from cross
// sections so the cut of the suit follows the same arc as the spine.
export function makeBronze(){
  const group=new T.Group();
  group.name='Self-Made Man';
  const {PI,sin,cos,sqrt,abs,pow,exp,max,min}=Math, tau=PI*2, V=T.Vector3;
  const pin=(x,a,b)=>min(b,max(a,x));
  const bell=(x,w)=>exp(-x*x/(w*w));
  const oval=(x,k)=>Math.sign(x)*pow(abs(x),k);
  const sides=[-1,1];

  // Batch all the sections of each finish into a single draw.
  const finishes=[];
  function bronze(name,roughness,metalness){
    const batch={name,roughness,metalness,xyz:[],rgb:[],faces:[]};
    finishes.push(batch);
    return batch;
  }
  const cast=bronze('Burnished bronze',.30,.84);
  const buffed=bronze('Polished high points',.25,.89);
  const dark=bronze('Oxidised recesses',.45,.75);
  const suit=[cast,0x805436], edge=[cast,0xaf7d4a], fold=[cast,0x5c3623],
    skin=[buffed,0xc1894f], sole=[dark,0x412b20], shoe=[buffed,0x744429],
    trim=[buffed,0xe3aa57], shadow=[dark,0x42281b], hair=[cast,0x674127];
  let transform=p=>p;

  // Shared seam vertices avoid a bright vertical line on reflective metal.
  function grid([batch,tint],rows,segments,point){
    const {xyz,rgb,faces}=batch, base=xyz.length/3,colour=new T.Color(tint);
    for(let i=0;i<=rows;i++){
      for(let j=0;j<segments;j++){
        const [x,y,z]=transform(point(i/rows,tau*j/segments));
        xyz.push(x,y,z);
        const mottling=.95+.043*sin(x*24+y*14)*cos(32*z-21*y)+.034*sin(x*56+z*48+y*66);
        rgb.push(colour.r*mottling,colour.g*mottling,colour.b*mottling);
        if(i===rows)continue;
        const a=base+i*segments+j,b=base+i*segments+(j+1)%segments;
        faces.push(a,a+segments,b,b,a+segments,b+segments);
      }
    }
  }
  // Cubic interpolation also carries radius, twist and tailoring parameters.
  function sample(keys,t){
    const x=pin(t,0,keys.length-1),i=min(keys.length-2,Math.floor(x)),f=x-i;
    const a=keys[max(i-1,0)],b=keys[i],c=keys[i+1],d=keys[min(i+2,keys.length-1)];
    return b.map((v,j)=>v+f*.5*(c[j]-a[j]+f*(2*a[j]-5*v+4*c[j]-d[j]+f*(3*(v-c[j])+d[j]-a[j]))));
  }
  function loft(material,keys,n=20,k=3,shape=section){
    grid(material,(keys.length-1)*k,n,(u,a)=>{
      const t=u*(keys.length-1);
      return shape(sample(keys,t),a,t);
    });
  }
  function section([x,y,z,r,w],a){
    return [x+r*cos(a),y,z+w*sin(a)];
  }
  function relief(material,x,y,z,rx,ry,rz,tilt=0,n=14){
    grid(material,Math.ceil(n*.625),n,(u,a)=>{
      const b=PI*(u-.5),h=ry*sin(b),s=rx*cos(a)*cos(b);
      return [x+s*cos(tilt)-h*sin(tilt),y+s*sin(tilt)+h*cos(tilt),z+rz*sin(a)*cos(b)];
    });
  }
  // Sweep a tapered profile. Transport the previous normal across each joint
  // so an elbow or a tight curl never turns the section inside out.
  function curve(material,path,n=8,k=3,normal=[0,0,1],shape=null){
    const frames=[],axis=new V(...normal),rows=(path.length-1)*k;
    const at=t=>new V(...sample(path,t));
    for(let i=0;i<=rows;i++){
      const t=i/k,v=sample(path,t);
      const tangent=at(t+.01).sub(at(t-.01)).normalize();
      if(abs(axis.dot(tangent))>.999)axis.set(abs(tangent.x)>.9?0:1,1,0).normalize();
      const lateral=axis.clone().cross(tangent).normalize();
      axis.crossVectors(tangent,lateral).normalize();
      frames.push([v,axis.clone(),lateral]);
    }
    grid(material,rows,n,(u,a)=>{
      const [p,r,s]=frames[Math.round(u*rows)];
      const [c,d]=shape?shape(p,a,u):[p[3]*cos(a),(p[4]??p[3])*sin(a)];
      return [p[0]+r.x*c+s.x*d,p[1]+r.y*c+s.y*d,p[2]+r.z*c+s.z*d];
    });
  }

  // Staggered stance. The two trouser panels continue up over the seat.
  const seat=[];
  for(const s of sides){
    const f=s===1?.06:.49, knee=s===1?.22:.50, z=s*.252;
    // Oxfords. Longitudinal sections run heel to toe, around a raised arch.
    const foot=(x,y,d)=>[f+x,y,z+d+s*.23*x];
    const upper=[
      [-.16,.06,.073,0],[-.156,.057,.128,.045],[-.131,.056,.17,.079],
      [-.075,.055,.209,.097],[.01,.053,.212,.098],[.103,.04,.181,.092],
      [.155,.036,.151,.101],[.218,.031,.12,.112],[.26,.033,.108,.107],
      [.317,.036,.096,.088],[.355,.041,.087,.054],[.367,.05,.074,0]
    ];
    function shoeAt([x,low,high,w],a){
      const c=oval(cos(a),.78);
      return foot(x,low+(high-low)*(.5+.5*c),-w*(1-.18*c)*oval(sin(a),.86));
    }
    loft(shoe,upper,24,3,shoeAt);
    const outsole=upper.map(([x,low,,w])=>[x,low-.031,low+.014,w*1.1]);
    loft(sole,outsole,18,3,([x,low,high,w],a)=>
      foot(x,max(0,low+(high-low)*(.5+.5*oval(cos(a),.39))),-w*oval(sin(a),.43)));
    loft(sole,[[-.072,0,.082,.084],[-.072,.009,.087,.088],[-.072,.032,.085,.089],
      [-.072,.04,.081,.08]],18,2,([x,y,r,w],a)=>foot(x+r*oval(cos(a),.6),y,w*oval(sin(a),.79)));
    for(const side of sides){
      const welt=outsole.map(([x,low,high,w])=>[...foot(x,high-.009,side*w*1.002),.004]);
      curve(fold,welt,6,2,[0,1,0]);
    }
    // Cap toe seam and laces.
    curve(fold,Array.from({length:13},(_,i)=>[...shoeAt(sample(upper,7.44+.12*cos(i*PI/6)),(i-6)*.3),.004]),7,2,[1,0,0]);
    for(let i=0;i<4;i++){
      const t=5.52+i*.36;
      curve(sole,[-.54,-.27,0,.27,.54].map(a=>[...shoeAt(sample(upper,t+a*.15),a),.006]),7,2,[1,0,0]);
    }

    const leg=[
      [f,.15,z,.061,.061],[f,.136,z,.138,.117],[f,.164,z,.147,.122],
      [f+.018,.196,z,.141,.119],[f+.011,.232,z,.133,.105],
      [f+.016,.27,z,.14,.114],[f+.018,.392,z,.127,.106],
      [f*.69+knee*.31,.555,s*.236,.141,.116],[knee*.82+.18*f,.723,s*.227,.141,.124],
      [knee,.807,s*.22,.148,.127],[knee-.009,.87,s*.211,.15,.13],
      [knee*.64+.047,1,s*.199,.174,.144],[knee*.38+.060,1.116,s*.17,.204,.156],
      [.111,1.211,s*.148,.253,.162],[.072,1.306,s*.145,.288,.174],
      [.067,1.379,s*.145,.285,.181],[.086,1.454,s*.133,.278,.169],
      [.147,1.542,s*.119,.221,.145],[.178,1.607,s*.105,.19,.132],
      [.183,1.663,s*.106,0,0]
    ];
    function trouser([x,y,z,r,w],a){
      const c=cos(a),d=sin(a),crease=bell(d,.11)*bell(y-.65,.49)*.013;
      const wrinkle=.011*bell(y-.205,.088)*sin(69*y+2*c+1.6*s*d)
        +.013*bell(y-.83,.092)*sin(56*y-3*c+s*d);
      return [x+(r+crease+wrinkle)*oval(c,.88),y+.022*c*bell(y-.19,.06),z+(w+wrinkle)*d];
    }
    loft(suit,leg,32,4,trouser);
    function detail(t,a,r){
      return [...trouser(sample(leg,t),a*s),r];
    }
    const seam=Array.from({length:48},(_,i)=>detail(1+i*.304,PI/2-.063,.0034));
    curve(fold,seam,6,1,[1,0,0]);
    const pocket=Array.from({length:13},(_,i)=>detail(15.91+.012*i,2.38+.079*i,i===0||i===12?.003:.013));
    curve(fold,pocket,8,2,[0,1,0]);
    const [x,y,p]=detail(15.58,2.86,0);
    relief(edge,x-.006,y,p,.011,.017,.017,-.2,12);
    curve(fold,Array.from({length:11},(_,i)=>detail(12.37+.349*i,1.12+.05*i,.006)),7,2,[1,0,0]);
    seat.push(leg);
  }
  loft(suit,[[.196,1.182,0,0,0],[.209,1.226,0,.124,.169],[.181,1.352,0,.18,.246],
    [.164,1.482,0,.212,.253],[.174,1.596,0,.196,.231],[.18,1.645,0,0,0]],28);
  curve(fold,[[.307,1.204,.008,0],[.345,1.255,.047,.005],[.358,1.352,.058,.005],
    [.372,1.482,.059,.005],[.372,1.51,.059,.002]],7,3,[1,0,0]);
  loft(shoe,[[.135,1.492,0,.251,.30],[.136,1.498,0,.261,.306],
    [.164,1.562,0,.254,.304],[.17,1.57,0,.214,.263]],32);

  const spine=[
    [.169,1.54,0,.211,.27,0,0],[.174,1.548,0,.262,.312,0,0],
    [.192,1.637,0,.245,.301,.12,.02],[.2,1.756,0,.225,.291,.29,.08],
    [.138,1.939,0,.219,.292,.54,.15],[.006,2.1,0,.231,.307,1,.20],
    [-.194,2.178,0,.244,.335,1.45,.26],[-.388,2.156,0,.247,.361,1.90,.32],
    [-.541,2.056,0,.235,.379,2.4,.34],[-.634,1.90,0,.204,.366,2.89,.34],
    [-.637,1.774,.013,.165,.266,3.10,.28],[-.624,1.727,.019,.101,.142,3.2,.23],
    [-.595,1.715,.016,0,0,3.25,.25]
  ];
  function jacket([x,y,z,r,w,b,t],a,u,lift=0){
    const wrinkle=.01*sin(4*u-2.6*sin(a))*bell(u-3.4,1.85);
    const h=(r+lift+wrinkle)*oval(cos(a),.92),j=(w+lift+wrinkle)*sin(a);
    const p=h*cos(t)-j*sin(t);
    return [x+cos(b)*p,y+sin(b)*p,z+h*sin(t)+j*cos(t)];
  }
  loft(suit,spine,36,4,jacket);
  curve(skin,[[-.647,1.79,.029,.105],[-.638,1.68,.041,.132],[-.627,1.568,.066,.12],
    [-.599,1.496,.094,.133],[-.556,1.372,.121,.092]],24,4);
  for(const s of sides)curve(skin,[[-.658,1.695,.043+s*.115,0],[-.631,1.62,.057+s*.111,.016],
    [-.586,1.545,.075+s*.113,.016],[-.542,1.47,.095+s*.095,0]],9);
  const onSuit=(u,a,d)=>jacket(sample(spine,u),a,u,d);
  // Rows specify distance along the spine, the two edges of the panel
  // (angles around the body), and distance above the underlying fabric.
  function panel(mat,sections,side){
    loft(mat,sections,16,2,([u,a,b,lift],t)=>{
      const v=side*(a+b)/2+oval(cos(t),.4)*(b-a)/2;
      return onSuit(u,v,lift-.015*oval(sin(t),.44));
    });
  }
  const linen=[cast,0xc19561];
  panel(linen,[[5.91,-.01,.01,.004],[7,-.14,.14,.004],[8,-.25,.25,.004],
    [9,-.38,.38,.004],[10,-.58,.58,.004],[10.78,-.72,.72,.004]],1);
  for(const s of sides){
    panel(edge,[[5.65,0,.03,.008],[6.2,.027,.154,.014],[7,.117,.354,.022],
      [8,.235,.539,.026],[9,.33,.717,.021],[9.36,.389,.842,.022],
      [9.44,.419,.791,.023],[9.55,.427,.598,.023],[9.6,.434,.441,.015]],s);
    panel(suit,[[9.41,.4,.401,.022],[9.54,.414,.62,.027],[9.65,.443,.8,.03],
      [10.26,.55,.98,.014],[10.78,.65,.73,.01]],s);
    panel(linen,[[9.27,.293,.311,.019],[9.7,.215,.436,.034],[10.49,.18,.72,.03],
      [10.97,.145,1.22,.011]],s);
    panel(fold,[[1.55,.608,.614,.01],[1.61,.585,1.274,.012],[1.88,.586,1.261,.013],
      [2,.642,1.254,.01],[2.05,.679,.716,.008]],s);
  }
  for(const u of [2.26,3.54,4.76]){
    const [x,y,z]=onSuit(u,0,.004);
    relief(trim,x,y,z,.014,.028,.027,sample(spine,u)[5],14);
  }
  curve(fold,Array.from({length:18},(_,i)=>[...onSuit(1+i*.302,-.074,.002),.004]),7,2);
  curve(linen,[[-.64,1.767,.025,.154],[-.637,1.73,.038,.158],[-.633,1.65,.047,.142],
    [-.632,1.643,.048,.118]],28,3);
  // A Windsor knot and a gravity-defying little flutter at the tip.
  loft(shoe,[[-.81,1.6,.077,0,0],[-.808,1.63,.081,.047,.048],[-.809,1.733,.077,.055,.079],
    [-.807,1.761,.072,.043,.066],[-.801,1.777,.068,0,0]],18,3);
  const blade=[[-.836,1.675,.077,.033,.062,.28],[-.887,1.575,.076,.018,.062,.47],
    [-.935,1.367,.055,.013,.064,.91],[-.94,1.128,.054,.012,.076,1.27],
    [-.939,.952,.069,.012,.091,1.34],[-.992,.859,.094,.011,.094,1.18],
    [-1.025,.761,.104,.007,0,1.13]];
  function tie([x,y,z,r,w,b],a){
    const m=r*oval(cos(a),.44),j=w*oval(sin(a),.8);
    return [x+m*cos(b)+j*sin(b),y,z+m*sin(b)-j*cos(b)];
  }
  loft(edge,blade,16,5,tie);
  for(const t of [1.71,2.25,2.75,3.28,3.92,4.76]){
    const stripe=Array.from({length:13},(_,i)=>{
      const a=i/12*PI-PI*.5;
      return [...tie(sample(blade,t+.22*sin(a)),a),i===0||i===12?.001:.0055];
    });
    curve(trim,stripe,6,2,[0,1,0]);
  }
  for(const s of sides){
    const sleeve=[[-.544,1.914,s*.136,0],[-.567,1.927,s*.298,.143],
      [-.505,2.029,s*.367,.15],[-.363,2.159,s*.436,.137],[-.228,2.187,s*.476,.118],
      [-.132,2.135,s*.491,.122],[.007,1.96,s*.466,.116],[.103,1.806,s*.419,.102],
      [.132,1.666,s*.382,.097],[.136,1.648,s*.378,.094],[.137,1.644,s*.377,.048]];
    curve(suit,sleeve,26,6,[0,0,1],([,,,r],a,u)=>{
      const crease=bell(u-.431,.101)*sin(103*u+3*sin(a)+1.2*cos(a))*.008
        +bell(u-.768,.134)*sin(69*u+2.7*sin(a))*.006;
      return [(r+crease)*cos(a),(r*1.04+crease)*sin(a)];
    });
    curve(linen,[[.131,1.681,s*.385,.074],[.136,1.656,s*.376,.081],
      [.141,1.598,s*.358,.08],[.142,1.588,s*.354,.072],[.142,1.584,s*.352,.018]],20,2);
    for(let i=0;i<3;i++)relief(trim,.168-i*.011,1.691+i*.041,s*(.476+.008*i),.014,.016,.017,0,10);
    relief(trim,.21,1.62,s*.409,.015,.017,.014,0,10);

    // Both hands are gripping the side seams. The fingers curl over the
    // fabric at different heights while the thumbs brace against the belt.
    curve(skin,[[.141,1.635,s*.363,.052,.059],[.137,1.581,s*.346,.05,.058],
      [.114,1.525,s*.33,.054,.084],[.08,1.46,s*.318,.045,.097],
      [.05,1.425,s*.313,.036,.088],[.029,1.396,s*.302,0,0]],18,3);
    curve(skin,[[.143,1.545,s*.328,.039],[.183,1.517,s*.317,.037],
      [.224,1.482,s*.291,.029],[.251,1.433,s*.275,.026],
      [.262,1.403,s*.26,.018],[.263,1.394,s*.251,0]],12);
    for(let i=0;i<4;i++){
      const x=.002+i*.043,h=1.453-.013*i;
      const length=[.096,.142,.154,.133][i],d=[-.123,-.117,-.098,-.065][i];
      const digit=[[x+.047,h+.055,s*.342,.014],[x+.01,h,s*.334,.026]];
      for(const [u,r] of [[.27,.022],[.47,.024],[.71,.02],[.81,.021],[.943,.018],[1,0]]){
        const px=x+d*u-.011*sin(PI*u), py=h-length*u;
        const leg=seat[s===1?1:0];
        let t=12;
        while(leg[t+1][1]<py)t++;
        const [cx,,cz,rx,rz]=sample(leg,t+(py-leg[t][1])/(leg[t+1][1]-leg[t][1]));
        const pz=abs(cz)+rz*sqrt(max(0,1-pow(abs((px-cx)/rx),2/.88)));
        digit.push([px,py,(pz+.011+bell(u-.47,.16)*.004-.017*u**3)*s,r]);
      }
      curve(skin,digit,10,3);
      if(i===1&&s===1){
        const [x,y,z]=digit[2];
        curve(trim,[[x+.014,y+.013,z+.002,.022],[x+.01,y+.01,z+.002,.029],
          [x-.01,y-.01,z-.004,.029],[x-.013,y-.013,z-.005,.022]],14,2);
        relief(trim,x,y,z+.03,.02,.018,.009,.74,12);
      }
    }
  }

  // Inverted portrait, posed around the point where his lips meet the cloth.
  const tilt=-.27;
  transform=([x,y,z])=>[-.201+(x-.316)*cos(tilt)+(y+.1)*sin(tilt),
    1.362+(x-.316)*sin(tilt)-(y+.1)*cos(tilt),.136-z];
  const head=[
    [-.235,.134,.069,0],[-.222,.19,-.012,.075],[-.189,.216,-.067,.12],
    [-.153,.209,-.124,.143],[-.107,.239,-.166,.164],[-.058,.222,-.207,.182],
    [-.004,.209,-.227,.186],[.035,.188,-.235,.18],[.087,.207,-.238,.182],
    [.147,.19,-.219,.179],[.2,.162,-.18,.158],[.253,.101,-.114,.105],[.272,0,0,0]
  ];
  function portrait([y,front,back,w],a){
    const c=cos(a),d=sin(a);
    const cheeks=.027*bell(abs(d)-.55,.29)*bell(y+.032,.051)
      -.026*bell(abs(d)-.45,.25)*bell(y-.03,.031)-.021*bell(abs(d)-.68,.22)*bell(y+.1,.036);
    return [(front+back)*.5+(front-back)*.5*oval(c,c>0?.76:1)+(c>0?cheeks:0),y,w*d];
  }
  loft(skin,head,36,4,portrait);
  loft(skin,[[.217,-.058,0,0,0],[.236,-.046,0,.033,.036],[.246,-.029,0,.052,.04],
    [.246,-.014,0,.051,.035],[.217,.026,0,.042,.027],[.188,.084,0,.031,.038],[.178,.097,0,0,0]],18);

  // Pursed lips. Both are lofted out from the muzzle to a rolled edge.
  for(const s of sides){
    curve(skin,[[.194,-.102+s*.012,0,.042,.07],[.237,-.103+s*.012,0,.035,.067],
      [.267,-.103+s*.012,0,.023,.058],[.295,-.102+s*.016,0,.022,.053],
      [.31,-.103+s*.013,0,.012,.038],[.315,-.103+s*.013,0,0,0]],16,3,[0,1,0]);
    relief(skin,.234,-.034,s*.04,.027,.02,.021,.16,12);
    relief(shadow,.253,-.047,s*.041,.012,.005,.009,.21,10);
    curve(hair,[[.252,-.068,s*.001,.004],[.265,-.068,s*.027,.012],
      [.244,-.073,s*.058,.014],[.222,-.083,s*.084,.011],[.195,-.095,s*.115,0]],9);
    // Closed eye, eyebrow and lower lid.
    relief(skin,.148,.026,s*.08,.034,.027,.047,.12,14);
    curve(shadow,[[.192,.019,s*.036,0],[.182,.018,s*.069,.004],
      [.166,.019,s*.109,.004],[.133,.024,s*.136,0]],7);
    curve(hair,[[.199,.068,s*.024,0],[.199,.073,s*.048,.013],
      [.189,.083,s*.085,.011],[.157,.081,s*.127,.008],[.124,.062,s*.152,0]],9);
    relief(skin,-.041,-.005,s*.176,.046,.078,.032,-.24,16);
    relief(fold,-.049,.004,s*.201,.029,.052,.009,-.21,12);
    curve(skin,[[-.03,-.051,s*.197,.004],[-.062,-.026,s*.201,.013],
      [-.075,.029,s*.202,.011],[-.043,.061,s*.198,.012],
      [-.014,.042,s*.199,.009],[-.022,.02,s*.205,.006]],9);
    curve(edge,[[-.029,-.033,s*.199,0],[-.05,.007,s*.212,.007],
      [-.034,.029,s*.209,.005],[-.023,.022,s*.204,0]],7);

    // Fine rolled wire spectacles, perched at the end of his nose.
    const lens=[];
    for(let i=0;i<25;i++){
      const a=i/24*tau;
      lens.push([.224-.023*cos(a)-.006*sin(a),.013+.059*sin(a),s*(.097+.064*cos(a)),.0052]);
    }
    curve(trim,lens,7,1,[1,0,0]);
    curve(shoe,[[.204,.024,s*.158,.005],[.174,.033,s*.181,.006],
      [.055,.048,s*.191,.005],[-.034,.065,s*.196,.005],[-.08,.041,s*.186,0]],7);
  }
  curve(trim,[[.245,.027,-.035,.005],[.258,.04,0,.006],[.245,.027,.035,.005]],8,4,[0,1,0]);

  // A swept-back side part with sculpted ridges tapering into the nape.
  loft(hair,[[-.11,-.16,-.176,0],[-.068,-.121,-.218,.085],[.002,-.081,-.25,.146],
    [.061,.076,-.26,.19],[.094,.157,-.246,.192],[.145,.201,-.232,.196],
    [.221,.191,-.20,.174],[.282,.146,-.113,.113],[.298,.07,-.007,.065],
    [.298,.03,.03,0]],28,3,([y,f,b,w],a)=>{
      const c=cos(a);
      return [(f+b)/2+(f-b)/2*c,y+(c>=0?.064*c*bell(y-.091,.085):0),w*sin(a)];
    });
  for(let i=-5;i<=5;i++){
    const v=i/5, d=sqrt(max(.06,1-.86*v*v)), part=i< -2?-.009:.018;
    curve(hair,[[.137*d+.045,.119,v*.153,.003],
      [.188*d+.022,.183,v*.161,.023],[.151*d+.02,.14+.142*d,v*.162+part,.034],
      [.023,.154+.139*d,v*.169+part,.030],[-.132*d,.129+.14*d,v*.158,.024],
      [-.201*d,.078+.111*d,v*.138,.017],[-.23*d,.037,.13*v,0]],8,3);
  }
  for(const s of sides){
    curve(hair,[[.098,.131,.163*s,.013],[.057,.074,.178*s,.028],
      [.018,.037,.177*s,.021],[.005,-.011,.169*s,0]],9);
    for(let i=0;i<3;i++){
      const h=i*.029;
      curve(hair,[[.123,.111+h,.139*s,0],[.044,.074+h,.182*s,.013],
        [-.084,.055+h,.178*s,.016],[-.168,.032+h,.139*s,.014],
        [-.202,-.047+h,.066*s,0]],7,3);
    }
  }

  for(const {name,roughness,metalness,xyz,rgb,faces} of finishes){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geometry.setIndex(faces);
    geometry.translate(.109,0,0);
    geometry.computeVertexNormals();
    const material=new T.MeshStandardMaterial({roughness,metalness,vertexColors:true});
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  patinate(group);
  return group;
}

// Bake a little verdigris into the recesses. Twelve opposite pairs of
// orthographic views give a per-vertex estimate of exposure. This stays
// attached to the casting when the handlers carry it through the room.
function patinate(group){
  const parts=group.children.map(({geometry:g})=>({
    p:g.attributes.position.array,n:g.attributes.normal.array,
    tint:g.attributes.color.array,faces:g.index.array,
    shade:new Float32Array(g.attributes.position.count)
  }));
  const size=128,lo=new Float32Array(size*size),hi=new Float32Array(size*size);
  const samples=12;
  for(let view=0;view<samples;view++){
    const theta=view*2.39996323,y=(view+.5)/samples,r=Math.sqrt(1-y*y);
    const c=Math.cos(theta),s=Math.sin(theta);
    lo.fill(2);hi.fill(-2);
    for(let pass=0;pass<2;pass++){
      for(const {p,n,shade} of parts){
        for(let i=0,k=0;i<p.length;i+=3,k++){
          const x=p[i],h=p[i+1]-1.23,z=p[i+2];
          const side=x*c-z*s,forward=x*s+z*c;
          const depth=forward*r+h*y;
          const cell=((side*36+64)|0)+size*(((h*r-forward*y)*36+64)|0);
          if(!pass){
            lo[cell]=Math.min(lo[cell],depth);
            hi[cell]=Math.max(hi[cell],depth);
          }else{
            const dot=(n[i]*s+n[i+2]*c)*r+n[i+1]*y;
            const d=dot>0?hi[cell]-depth:depth-lo[cell];
            if(d*Math.abs(dot)>.017)shade[k]+=Math.abs(dot)/(1+1.6*d);
          }
        }
      }
    }
  }
  for(const {tint,shade,faces} of parts){
    const smooth=new Float32Array(shade.length), count=new Uint8Array(shade.length);
    for(let i=0;i<faces.length;i+=3){
      const a=faces[i],b=faces[i+1],c=faces[i+2];
      smooth[a]+=shade[b]+shade[c];smooth[b]+=shade[c]+shade[a];smooth[c]+=shade[a]+shade[b];
      count[a]+=2;count[b]+=2;count[c]+=2;
    }
    for(let i=0;i<shade.length;i++){
      const occlusion=Math.min(.91,(shade[i]+smooth[i]/count[i])/samples*1.51);
      tint[i*3]*=1-.93*occlusion;
      tint[i*3+1]*=1-.78*occlusion;
      tint[i*3+2]*=1-.43*occlusion;
    }
  }
}
