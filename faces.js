import * as T from './vendor/three.module.min.js';

// Each portrait is one untextured mesh. Landmarks are in millimetres from
// the neck pivot. Vertices are split at facet boundaries, including the
// hairline, so a moving light picks out the individual planes.
const women=new Set([1,3,7,8,11,12,14,15,19,21,25,26,29]);
const navy=0x171720,gold=0xd6a356,pearl=0xffebce;
const styles=[
  'part','bob','wave','bun','brim','curl','wave','brim','bob','recede',
  'part','curl','bun','wave','pixie','bob','recede','crop','part','brim',
  'wave','bun','crop','recede','quiff','bun','curl','part','wave','pixie'
];
const glasses=[
  'gold','cat',null,'cream','cat',null,'black','cat','cream','wire',
  null,null,'cat','wire','black',null,'black','wire','amber',null,
  null,'cream','black','wire','amber','cat','cream',null,'black',null
];
const pigments=[
  0x33231f,0x211c23,0xbfb8ab,0x54392e,0x98633b,0x271c19,0xe3dbcd,0x251d1c,
  0xc0894f,0x36211c,0x918075,0x281b1d,0x8e3724,0x312622,0x49332b,0x141521,
  0x372924,0x735136,0x483a35,0x1e1a20,0x281e1b,0x372423,0x291e1a,0x948275,
  0x352923,0xd3c2a6,0x261a21,0x6a3d2c,0xccc6bd,0x352128
];

export function makeFace(v,skin,artist=false){
  const i=v%30,female=women.has(i),hero=i===24,slick=v===30;
  const style=artist?'artist':slick?'slick':styles[i];
  const specs=artist?'wire':slick?'gold':glasses[i],gilt=specs==='gold';
  const beard=hero||[5,16,23].includes(i), moustache=beard||artist||[0,10,27].includes(i);
  const width=hero?1:female?.976+.017*(i%3):.985+.024*(i%4);
  const chin=female?.83:1+(i%3-1)*.05;
  const hair=slick?0x17141a:pigments[i],brow=[2,6,8,10,23,25,28].includes(i)?0x604536:hair;
  const xyz=[],rgb=[],colors=new Map();
  const lids=[],irises=[],mouth=[],brows=[];
  function color(hex){
    if(!colors.has(hex))colors.set(hex,new T.Color(hex));
    return colors.get(hex);
  }
  function tint(hex,r,g,b){
    const c=color(hex);
    return new T.Color(c.r*r,c.g*g,c.b*b).getHex();
  }
  const cheek=tint(skin,1.08,.88,.83),oxide=tint(skin,.64,.41,.38);
  const lip=female?0xb43535:tint(skin,.72,.44,.47);
  function tri(c,a,b,d,light=1,reverse=false){
    const col=color(c);
    for(const [x,y,z] of reverse?[a,d,b]:[a,b,d]){
      xyz.push(x*width*.001,y*.001,z*.001);
      rgb.push(col.r*light,col.g*light,col.b*light);
    }
  }
  function polygon(c,points,light=1,reverse=false){
    for(let k=1;k+1<points.length;k++)tri(c,points[0],points[k],points[k+1],light,reverse);
  }
  // The face and its shadow share the same landmarks, reflected in X.
  const mirror=([x,y,z],s)=>[x*s,y,z];
  function front(c,points,light=1){
    let area=0;
    for(let j=0;j<points.length;j++){
      const [x,y]=points[j],[a,b]=points[(j+1)%points.length];
      area+=x*b-y*a;
    }
    polygon(c,points,light,area<0);
  }
  function strip(c,bottom,top,s=1,values=[1],loop=false){
    const n=bottom.length;
    for(let k=0;k<(loop?n:n-1);k++){
      const j=(k+1)%n,shade=values[k%values.length];
      const a=mirror(bottom[k],s),b=mirror(bottom[j],s),d=mirror(top[j],s),e=mirror(top[k],s);
      if(k%2){
        tri(c,a,b,e,shade,s<0);tri(c,b,d,e,shade*.9,s<0);
      }else{
        tri(c,a,b,d,shade*.96,s<0);tri(c,d,e,a,shade*1.04,s<0);
      }
    }
  }
  function raised(c,points,s,depth=4){
    let area=0;
    for(let k=0;k<points.length;k++){
      const a=points[k],b=points[(k+1)%points.length];
      area+=a[0]*b[1]-b[0]*a[1];
    }
    const rim=area>0?points:points.slice().reverse();
    const base=rim.map(([x,y,z])=>[x,y,z-depth]);
    polygon(c,rim.map(p=>mirror(p,s)),1,s<0);
    polygon(c,base.map(p=>mirror(p,s)),.78,s>0);
    strip(c,base,rim,s,[.8,.87,.94],true);
  }
  function gem(c,x,y,z,w,h,d,n=7){
    const lower=[],upper=[];
    for(let k=0;k<n;k++){
      const a=k*Math.PI*2/n;
      lower.push([x+w*.91*Math.sin(a),y-h*.42,z+d*.91*Math.cos(a)]);
      upper.push([x+w*Math.sin(a+.32),y+h*.31,z+d*Math.cos(a+.32)]);
    }
    strip(c,lower,upper,1,[.93,1,.86],true);
    for(let k=0;k<n;k++){
      const j=(k+1)%n;
      tri(c,upper[k],upper[j],[x,y+h,z],1.09);
      tri(c,lower[j],lower[k],[x,y-h,z],.81);
    }
  }

  // Mandible, chin, upper lip, nasolabial fold, cheekbone, recessed orbit,
  // brow and frontal bone. The last columns wrap around the temporal bone.
  const skull=[
    [[0,18,53],[16,18,48],[29,22,32],[44,34,17],[52,50,0],[53,57,-14],[44,66,-34],[34,68,-52],[0,69,-55]],
    [[0,32,93],[17,32,89],[36*chin,36,73],[57*chin,45,56],[68*chin,54,30],[71*chin,62,4],[65,75,-31],[44,78,-59],[0,79,-68]],
    [[0,66,103],[18,66,99],[35*chin,65,90],[52*chin,70,72],[69*chin,77,47],[77,85,11],[74,94,-37],[51,98,-71],[0,98,-85]],
    [[0,96,106],[20,95,101],[34,95,90],[54,97,77],[73,103,54],[81,108,14],[79,118,-39],[56,122,-81],[0,123,-94]],
    [[0,124,104],[16,125,98],[39,125,96],[59,128,86],[78,125,60],[85,131,18],[84,143,-41],[61,148,-83],[0,149,-100]],
    [[0,146,102],[15,145,95],[38,144,90],[61,146,80],[77,149,58],[86,161,19],[85,173,-42],[61,177,-83],[0,177,-101]],
    [[0,167,105],[16,166,104],[39,169,100],[61,170,88],[77,171,56],[84,187,17],[84,197,-39],[59,201,-78],[0,203,-96]],
    [[0,204,101],[24,203,99],[43,203,92],[64,205,76],[78,209,50],[81,214,11],[80,220,-35],[57,225,-71],[0,227,-85]],
    [[0,239,83],[23,238,79],[41,237,73],[57,239,56],[68,241,35],[70,245,8],[66,246,-29],[46,248,-57],[0,248,-68]],
    [[0,264,48],[12,263,47],[25,263,40],[37,264,30],[42,264,17],[43,263,3],[40,264,-17],[29,263,-35],[0,262,-42]]
  ];
  const tones=[
    [.72,.74,.72,.82,.83,.76,.8,.82],[1,.94,.87,.96,.8,.87,.8,.75],
    [1,.99,.96,.88,.77,.88,.79,.8],[1.04,1.04,1.09,.97,.88,.96,.91,.85],
    [.98,.84,.88,.89,.84,.88,.88,.81],[.91,.78,.79,.9,.91,.95,.94,.91],
    [1.01,1.04,.99,.94,.92,.89,.89,.83],[1.08,1.04,1.07,.89,.91,.87,.85,.82],[1,.98,1,.94,.94,.94,.96,.9]
  ];
  // The head tapers beneath the hair, leaving the cut's own facets visible
  // all the way around the back of the skull.
  for(let k=3;k<skull.length;k++){
    for(let j=5;j<9;j++){
      const p=skull[k][j];
      const size=1-.12*Math.min(1,Math.max(0,(p[1]-105)/34),style==='recede'?Math.max(0,(211-p[1])/32):1);
      p[0]*=size;p[2]*=size;
    }
  }
  if(beard)for(let k=0;k<4;k++)for(let j=3;j<=5;j++){
    skull[k][j][0]*=.89;
    skull[k][j][2]*=.94;
  }
  for(const s of [-1,1]){
    const show=(c,pts,k=1)=>front(c,pts.map(p=>mirror(p,s)),k);
    for(let k=1;k<skull.length;k++)strip(skin,skull[k-1],skull[k],s,tones[k-1]);
    for(let k=0;k<8;k++){
      tri(skin,mirror(skull[9][k],s),mirror(skull[9][k+1],s),[0,274,1],.97,s<0);
      tri(skin,mirror(skull[0][k+1],s),mirror(skull[0][k],s),[0,36,-8],.74,s<0);
    }
    // Ear helix and a warm fold along the concha.
    const ear=[[78,106,13],[87,92,17],[95,100,14],[104,128,6],[103,145,4],[95,151,7],[82,143,17]];
    for(let k=0;k<ear.length;k++){
      const a=mirror(ear[k],s),b=mirror(ear[(k+1)%ear.length],s);
      tri(cheek,a,b,[s*91,121,16],k===4?1.27:.99,s<0);
      tri(skin,b,a,[s*89,122,-8],.9,s<0);
    }
    show(oxide,[[84,130,17],[95,144,12],[99,137,10],[89,113,18],[87,119,19]],.81);
    show(cheek,[[84,128,18],[94,132,17],[91,112,19],[86,109,18]],.96);
    if(female){
      gem(gold,s*90,99,17,6,6,6,5);
      if(i%3===0)gem(pearl,s*91,87,17,7,10,7,6);
      else if(i%3===1){
        const inner=[],outer=[];
        for(let k=0;k<10;k++){
          const a=k*Math.PI/5;
          outer.push([93+15*Math.sin(a),79+21*Math.cos(a),15-6*Math.sin(a)]);
          inner.push([93+11*Math.sin(a),79+17*Math.cos(a),15-6*Math.sin(a)]);
        }
        strip(gold,outer,inner,s,[1.2,.76,.94],true);
        strip(gold,inner,outer,s,[.95,.77,1.15],true);
      }
    }

    // Bridge, alar wing and nostril. Vary the projection without moving the
    // attachment of the glasses or the centre of the eyes.
    const tip=female?127:hero?134:131+i%5;
    const bridge=[[0,169,106],[0,142,114],[0,113,tip],[0,103,tip-3],[0,96,111]];
    const wing=[[12,167,105],[10,136,104],[11,111,tip-8],[13,102,117],[16,97,106]];
    for(let k=0;k<4;k++){
      strip(skin,[bridge[k+1],wing[k+1]],[bridge[k],wing[k]],s,[[1.04,.99,1.09,.7][k]]);
      show(skin,[wing[k],wing[k+1],[19,111+k*4,99]],.93);
    }
    show(cheek,[[10,112,tip-8],[17,113,111],[22,104,109],[14,100,116]],.99);
    show(oxide,[[7,101,121],[15,105,117],[19,103,113],[15,99,113]],.62);
    const grin=artist?-3:hero?-1:((i*3)%7-3)*1.5;
    const mouthStart=xyz.length;
    raised(lip,[[0,73,109],[6,76,108],[17,73,104],[27,68+grin,97],[0,68,109]],s,8);
    raised(tint(lip,1.14,1.11,1.1),[[0,67,109],[26,68+grin,97],[13,63,106],[0,62,108]],s,8);
    show(0x482623,[[0,69,110],[15,69,106],[28,68+grin,97],[15,67,106],[0,67,110]]);
    mouth.push([mouthStart,xyz.length]);
    if(artist)show(0x2a1817,[[0,70,111],[13,68,107],[16,64,106],[8,60,107],[0,59,109]]);

    const arch=artist?-6:hero?0:((i+s*2+4)%5-2)*1.94;
    const lift=female?3:0;
    const orbit=(x,y,d=0)=>[x,y,101-(x-15)*.324+d*.52];
    const eye=(c,pts,k=1)=>show(c,pts.map(p=>orbit(...p)),k);
    const corner=145+lift+s*(i%3-1);
    if(specs===null||specs==='wire'){
      const h=artist?9.5:female?7.4:6.5;
      // Socket side planes tuck under the outer canthus in profile.
      strip(skin,[[53,132,88],[64,137,80],[72,145,67]],
        [orbit(49,141),orbit(59,corner),[70,150,71]],s,[.94,.88]);
      strip(skin,[orbit(49,141),orbit(59,corner),[70,150,71]],
        [[49,158,92],[61,160,87],[70,159,74]],s,[.93,.89]);
      eye(oxide,[[14,144],[23,152],[39,155],[53,152],[62,corner],[39,144]],1.09);
      eye(0xfff0d7,[[16,144,1],[29,145+h,1],[42,145+h,1],[56,corner,1],[38,145-h,1],[25,145-.8*h,1]]);
      const x=35+(artist?0:(i%4-1.5)*1.8*s);
      const start=xyz.length;
      eye(i%3?0x412d1f:0x355756,[[x-6,146,1.45],[x-3,150,1.45],[x+5,150,1.45],[x+6,143,1.45],[x,140,1.45],[x-5,141,1.45]]);
      eye(navy,[[x-3,147,1.9],[x+3,148,1.9],[x+3,143,1.9],[x-1,142,1.9],[x-3,144,1.9]]);
      eye(pearl,[[x-1,148,2.25],[x+1,148,2.25],[x,146,2.25]]);
      irises.push({start,end:xyz.length,side:s});

      // The lids slide over a stationary eye. Each column holds its open
      // and closed heights, with a larger excursion for the upper lid.
      // The two corners are pinned so the eyelash forms a shallow arc.
      const lash=tint(brow,.65,.57,.53);
      const seams=[144,141,140.5,corner];
      const upper=[144,145+h,145+h,corner];
      const lower=[144,145-.78*h,145-h,corner];
      function edge(heights,closed,depth){
        return [14,28,41,59].map((x,k)=>({
          point:mirror(orbit(x,heights[k],depth),s),
          travel:closed?closed[k]-heights[k]:0
        }));
      }
      function ribbon(c,below,above){
        function facet(a,b,d){
          const offset=xyz.length;
          tri(c,a.point,b.point,d.point,1,s<0);
          const order=s<0?[a,d,b]:[a,b,d];
          for(let j=0;j<3;j++)if(order[j].travel)lids.push([offset+j*3+1,order[j].travel]);
        }
        for(let j=0;j<3;j++){
          facet(below[j],below[j+1],above[j]);
          facet(below[j+1],above[j+1],above[j]);
        }
      }
      const rim=[.7,2.5,2.8,female?2.3:1.1];
      const outline=a=>a.map((y,j)=>y+rim[j]);
      ribbon(tint(skin,.89,.82,.79),edge(lower.map(y=>y-2),null,2.7),edge(lower,seams.map(y=>y+.4),2.7));
      ribbon(tint(skin,.78,.68,.62),edge(upper,seams,3.2),edge(upper.map(y=>y+3.4),null,3.2));
      ribbon(lash,edge(upper,seams,3.65),edge(outline(upper),outline(seams),3.65));
      if(female)eye(lash,[[55,corner+.2,3.65],[64,corner+4.4,3.65],[57,corner+2.55,3.65]]);
      eye(cheek,[[22,137],[38,135],[54,138],[41,132]],.76);
    }
    const y=hero?169:gilt?176:166+lift;
    const browStart=xyz.length;
    raised(brow,[[9,y-4-arch*.4,109],[13,y+4-arch,109],[41,y+7+arch,105],
      [57,y+5+arch,97],[69,y-2+arch,82],[43,y+arch,104],[29,y-2,108]],s,8);

    brows.push([browStart,xyz.length]);
    if(beard){
      // The beard wraps the angle of the jaw. An inset below the lip
      // separates the moustache from the shorter hair on the chin.
      const cuts=[
        [[0,14,53],[17,14,48],[31,19,32],[44,30,17],[53,46,3],[57,53,-9],[59,63,-22]],
        [[0,28,97],[19,27,93],[37,32,80],[51,37,67],[62,43,54],[71,54,30],[75,66,-2]],
        [[0,49,105],[16,47,103],[28,49,100],[39,53,92],[56,60,78],[72,75,53],[80,91,9]],
        [[0,57,106],[12,55,105],[23,54,104],[32,75,98],[54,79,79],[75,97,54],[83,115,22]]
      ];
      strip(hair,cuts[0].map(([x,y,z])=>[x*.75,y+10,z-11]),cuts[0],s,[.48,.61,.56]);
      strip(hair,cuts[0],cuts[1],s,[.56,.74,.62,.48,.7,.52]);
      strip(hair,cuts[1],cuts[2],s,[.87,1.08,.81,1.16,.85,.7]);
      strip(hair,cuts[2],cuts[3],s,[.78,1.28,.77,.93,.87,1.18]);
      strip(hair,cuts[3],cuts[3].map(([x,y,z])=>[x*.94,y+1,z-12]),s,[.7]);
      const side=[[75,97,54],[83,115,22],[80,91,9]];
      strip(hair,side,[[81,131,54],[86,129,24],[79,112,5]],s,[.93,.71]);
      strip(hair,[[81,131,54],[86,129,24]],[[82,174,42],[86,181,24]],s,[.92]);
      show(hair,[[75,97,54],[66,85,70],[81,131,54]],1.24);
      show(hair,[[0,58,108],[12,59,107],[18,51,104],[0,46,106]],.86);
    }
    if(moustache){
      const whisker=hero?hair:brow;
      const top=[[0,88,111],[10,87,111],[24,82,106],[34,77,99],[42,72,93]];
      const bottom=[[0,78,112],[10,78,111],[21,76,108],[29,68,101],[39,62,93]];
      strip(whisker,bottom,top,s,[.81,1.12,.87,.66]);
      strip(whisker,bottom.map(([x,y,z])=>[x,y,z-8]),bottom,s,[.67]);
      strip(whisker,top,top.map(([x,y,z])=>[x,y,z-8]),s,[1.34]);
    }
    if(specs){
      const wire=specs==='wire'||gilt,cat=specs==='cat'||specs==='cream';
      const rim=gilt?gold:specs==='cream'?pearl:specs==='cat'?0x481d23:0x1c1514;
      const onLens=([x,h],lift=0)=>[x,h,119-.153*x+lift];
      if(wire){
        const inner=[],outer=[];
        for(let k=0;k<12;k++){
          const a=k*Math.PI/6;
          outer.push(onLens([40+31*Math.cos(a),143+(gilt?29:25)*Math.sin(a)]));
          inner.push(onLens([40+27*Math.cos(a),143+(gilt?25:21)*Math.sin(a)]));
        }
        strip(rim,outer,inner,s,[.78,.85,1.1],true);
        strip(rim,inner,outer,s,[.77],true);
        strip(rim,outer.map(([x,y,z])=>[x,y,z-3]),outer,s,[.77,.89],true);
        if(gilt){
          show(0x12141c,inner);
          show(0x2a2a34,inner.slice(6).map(([x,y,z])=>[x,y,z+.45]));
          show(0x696267,[[21,158],[39,163],[24,150]].map(p=>onLens(p,.7)));
        }
      }else{
        const frame=[[6,154],[9,159],[36,160],[cat?83:71,cat?167:158],
          [cat?78:74,151],[67,cat?127:124],[55,118],[26,118],[15,124],[10,137]];
        raised(rim,frame.map(p=>onLens(p)),s,7);
        const amber=specs==='amber';
        const mirrorGlass=(c,pts,lift=1)=>show(c,pts.map(p=>onLens(p,lift)));
        mirrorGlass(amber?0x4b2319:0x222431,[[15,151],[19,154],[43,155],[cat?73:64,cat?159:154],
          [67,148],[62,129],[53,123],[27,123],[20,128]]);
        mirrorGlass(amber?0x80472d:0x343542,[[17,143],[39,146],[65,141],[60,129],[52,124],[28,124],[21,129]],1.35);
        mirrorGlass(amber?0xad5d36:0x4e515d,[[23,130],[58,136],[51,125],[28,125]],1.7);
        show(amber?0xc38a61:0xafc3c6,[[19,151],[35,152],[22,148]].map(p=>onLens(p,1.9)));
        show(amber?0x94593b:0x78838b,[[34,152],[49,152],[36,146]].map(p=>onLens(p,1.9)));
      }
      const bar=[[67,144,107],[73,153,107],[86,152,42],[90,147,8],[91,135,-6]];
      const low=[[67,143,103],[73,142,103],[86,146,42],[90,141,7],[91,130,-6]];
      strip(rim,low,bar,s,[.96,1.08,.85]);
      strip(rim,bar,low,s,[.71]);
      show(gold,[[66,151,110],[70,151,110],[70,148,110],[66,148,110]],.85);
    }
  }
  if(specs)raised(gilt?gold:0x211817,[[-13,154,119],[13,154,119],[13,147,119],[-13,147,119]],1,6);

  // The cut is a stack of three irregular contours. The first six columns
  // define the parting, then the strips run past the ears and over the nape.
  const sweep=hero||style==='wave'||style==='part'||style==='pixie';
  const close=style==='crop'||artist||style==='brim';
  const bob=style==='bob';
  const fringe=[
    [-84,142,24],[-81,197,52],[-64,223,80],[-33,224,97],[-7,217,102],
    [19,230,97],[51,231,85],[73,218,63],[85,182,37],[86,145,22],
    [86,128,-24],[71,112,-64],[39,99,-84],[0,95,-88],[-41,99,-84],[-72,112,-64],[-86,128,-24]
  ];
  const ridge=[
    [-92,210,22],[-86,239,72],[-78,264,103],[-58,269,113],[-14,259,106],
    [18,261,99],[58,261,87],[80,245,68],[89,223,41],[92,211,14],
    [88,193,-37],[74,188,-72],[43,180,-98],[0,174,-106],[-42,182,-98],[-74,191,-74],[-88,196,-37]
  ];
  const crown=[
    [-81,266,16],[-77,274,56],[-70,286,73],[-43,308,76],[-15,296,62],
    [11,291,54],[41,289,46],[67,271,39],[78,257,22],[78,253,5],
    [74,248,-29],[60,247,-60],[30,245,-78],[0,245,-84],[-32,245,-78],[-61,249,-59],[-73,255,-27]
  ];
  if(style==='recede'){
    for(const s of [-1,1]){
      const low=[[79,141,37],[88,144,14],[90,118,-21],[76,102,-59],[45,97,-85],[0,93,-89]];
      const high=[[81,184,47],[89,194,17],[93,209,-37],[76,207,-72],[43,202,-98],[0,199,-104]];
      strip(hair,low,high,s,[.79,.94,.71,.88,.79]);
      strip(hair,high,high.map(([x,y,z])=>[x*.85,y+4,z*.86]),s,[1.26,.94,.84]);
    }
  }else{
    if(!sweep){
      for(let j=0;j<=8;j++){
        ridge[j][1]=.88*ridge[j][1]+23;
        if(j>=2&&j<=6)ridge[j][2]*=.93;
        crown[j][1]=.43*crown[j][1]+(close?149:166);
      }
    }
    if(slick){
      fringe[3]=[-44,213,94];fringe[4]=[-1,225,101];fringe[5]=[31,232,92];
      ridge[2]=[-78,247,90];ridge[3]=[-58,252,95];ridge[4]=[-21,261,98];
      crown[2]=[-71,267,59];crown[3]=[-41,279,55];crown[4]=[-14,289,54];
    }
    if(style==='brim'){
      for(const row of [fringe,ridge,crown])for(const point of row){
        if(point[1]>211){point[1]=Math.min(275,point[1]);point[0]*=.9;point[2]*=.84}
      }
    }
    if(style==='wave'||style==='pixie'){
      const f=style==='wave'?1:-1;
      fringe[3]=[-39,215-f*8,99];fringe[4]=[-21,207-f*8,109];
      ridge[1]=[-93,221,68];ridge[2]=[-86,248,99];ridge[3]=[-59,262,118];
      crown[3]=[-48,294,78];crown[5]=[12,302,59];
    }
    if(bob){
      fringe[2]=[-68,191,85];fringe[3]=[-33,189,102];fringe[4]=[-4,191,108];
      fringe[5]=[27,195,103];fringe[6]=[60,201,88];
      for(let j=1;j<=7;j++)ridge[j][2]+=8;
    }
    const inward=fringe.map(([x,y,z])=>[x*.8,y+7,z*.8]);
    strip(hair,inward,fringe,1,[.6,.69,.78,.85],true);
    strip(hair,fringe,ridge,1,[.72,.8,.69,.48,.65,1.3,1.15,.84,.68,.77,.63,.7,.87],true);
    strip(hair,ridge,crown,1,[.77,1.2,.89,1.66,1.16,.83,1.6,1.21,.88,.91,1.13,.77],true);
    for(let k=0;k<crown.length;k++){
      tri(hair,crown[k],crown[(k+1)%crown.length],[sweep?-10:0,close?280:291,4],.99+.22*Math.cos(k*3));
    }
    if(sweep){
      // Swept ridge and a single contrasting lock directly over the part.
      front(hair,[[-82,241,74],[-69,273,104],[-34,268,114],[-12,220,104]],1.25);
      front(hair,[[-84,248,78],[-69,273,104],[-53,270,111],[-22,235,109]],.72);
      front(hair,[[-53,270,111],[-34,268,114],[-12,220,104]],.5);
      front(hair,[[20,229,97],[19,260,99],[34,275,79],[53,244,93]],1.32);
    }
    if(bob){
      for(const s of [-1,1]){
        const drop=s>0?0:18;
        const ends=[[71,51+drop,76],[94,43+drop,58],[112,29+drop,12],
          [108,27+drop,-49],[77,27+drop,-86],[37,31+drop,-106],[0,38,-113]];
        const temple=[[70,179,73],[88,174,55],[103,145,11],[103,141,-44],
          [80,140,-77],[43,141,-104],[0,141,-111]];
        const line=[[69,229,76],[83,238,57],[95,225,12],[92,225,-42],
          [71,229,-72],[39,234,-87],[0,237,-93]];
        strip(hair,ends,temple,s,[.91,1.38,.86,.72,.68]);
        strip(hair,temple,line,s,[1.21,1.03,1.4,.74,.98]);
        strip(hair,line,line.map(([x,y,z])=>[x*.76,y+33,z*.87]),s,[1.16,1.3,.96]);
        strip(hair,temple,ends,s,[.61]);
        strip(hair,line,temple,s,[.74]);
      }
    }else if(style==='bun'){
      gem(gold,0,252,-78,57,38,43,9);
      gem(hair,-6,273,-103,68,65,56,10);
    }else if(style==='curl'){
      gem(hair,0,233,-39,117,99,105,10);
      for(let k=0;k<11;k++){
        const a=k*Math.PI*2/11;
        gem(hair,94*Math.sin(a),211+76*Math.cos(a),8+33*Math.cos(a),36,44,52,6);
      }
    }else if(style==='brim'){
      const brim=[],band=[],cap=[];
      for(let k=0;k<16;k++){
        const a=k*Math.PI/8,x=Math.sin(a),z=Math.cos(a);
        brim.push([158*x,224-22*x-7*z,136*z]);
        band.push([109*x,237-16*x,117*z]);
        cap.push([93*x,304-14*x,107*z]);
      }
      const felt=i===4?0xecce8e:navy;
      strip(felt,brim.map(([x,y,z])=>[x,y-8,z]),brim,1,[1.2,.8,.89],true);
      strip(felt,brim,band,1,[.94,.83,1.14],true);
      strip(felt,band,brim,1,[.66],true);
      strip(felt,band,cap,1,[1.1,.94],true);
      strip(i===4?navy:i===7?0x70464a:gold,band,band.map(([x,y,z])=>[x,y+17,z]),1,[.84,1.07],true);
      polygon(felt,cap,1.17);
    }
  }

  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  if(lids.length){
    // Both eyes share a pair of relative targets. Influences belong to the
    // individual mesh, so two guests can use the same geometry independently.
    const blink=new T.BufferAttribute(new Float32Array(xyz.length),3);
    const glance=new T.BufferAttribute(new Float32Array(xyz.length),3);
    blink.name='blink';glance.name='glance';
    for(const [offset,dy] of lids)blink.array[offset]=dy*.001;
    for(const {start,end,side} of irises){
      for(let j=start;j<end;j+=3){
        glance.array[j]=.0042*width;
        glance.array[j+2]=-.0042*.324*side;
      }
    }
    g.morphTargetsRelative=true;
    g.morphAttributes.position=[blink,glance];
  }
  g.userData.landmarks={mouth,brows};
  g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}

// Share the original facets and blink targets. Only champagne guests need
// the two extra expressions, including visitors whose glasses hide their eyes.
const tasters=new WeakMap();
export function tastingFace(base){
  if(tasters.has(base))return tasters.get(base);
  const g=new T.BufferGeometry();
  for(const [name,attribute] of Object.entries(base.attributes))g.setAttribute(name,attribute);
  g.boundingSphere=base.boundingSphere;
  const {mouth,brows}=base.userData.landmarks;
  const xyz=base.attributes.position.array;
  const sip=new T.BufferAttribute(new Float32Array(xyz.length),3);
  const verdict=new T.BufferAttribute(new Float32Array(xyz.length),3);
  sip.name='sip';verdict.name='verdict';
  for(const [start,end] of mouth)for(let k=start;k<end;k+=3){
    const x=xyz[k],edge=Math.abs(x)/.028;
    sip.array[k]=-.30*x;
    sip.array[k+1]=.28*(xyz[k+1]-.068);
    sip.array[k+2]=.001+.005*edge;
    verdict.array[k+1]=(x<0?.007:.002)*edge;
  }
  for(const [start,end] of brows)for(let k=start;k<end;k+=3){
    const x=xyz[k];
    verdict.array[k+1]=x<0?.011-.092*Math.abs(x):-.002;
  }
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[...(base.morphAttributes.position||[]),sip,verdict];
  tasters.set(base,g);
  return g;
}
