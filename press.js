import {dressShader} from './atelier.js';
import {afterHours} from './after-hours.js';
// Screen printing in object space. Local metres hold the same pattern while a
// guest turns, a tray tips, a sculpture falls or the camera looks in a mirror.
// The source lighting, vertex pigments and specular maps supply separate plates.
const coordinates = `
  mat3 basis = mat3(modelMatrix);
  #ifdef USE_INSTANCING
    basis = basis * mat3(instanceMatrix);
  #endif
  vPlate = position * vec3(length(basis[0]), length(basis[1]), length(basis[2]));
  vPlateNormal = objectNormal;
`;
const process = `
varying vec3 vPlate;
varying vec3 vPlateNormal;
float luma(vec3 x){return dot(x,vec3(.245,.68,.075));}

// A screened shadow and a second, angled plate of parallel engraving cuts.
// The area-average fallback removes sparkling dots on distant or steep faces.
vec2 stipple(vec2 st,float density) {
  vec2 q=mat2(.866,-.5,.5,.866)*st;
  float px=max(length(dFdx(q)),length(dFdy(q)));
  float blur=clamp(px*.65,.014,.28);
  float aa=1.-smoothstep(.19,.62,px);
  float r=sqrt(density*.3183);
  float dist=length(fract(q)-.5);
  float ink=1.-smoothstep(r-blur,r+blur,dist);
  float stripe=abs(fract(st.x*.51+st.y*.85)-.5);
  float hatch=1.-smoothstep(.087-blur,.087+blur,stripe);
  return vec2(mix(density,ink,aa),mix(.174,hatch,aa));
}
vec3 pressPrint(vec3 lit,vec3 base,vec3 n,vec3 localNormal,vec3 viewDir) {
  vec3 pigment=sqrt(max(base,vec3(0.)));
  vec3 N=normalize(localNormal);
  vec3 P=vPlate*PRESS_FREQ;
  vec3 weights=N*N;
  weights*=weights;
  weights/=max(dot(weights,vec3(1.)),.001);
  float key=clamp(dot(n,normalize(vec3(-.54,.76,.41)))*.5+.5,0.,1.);
  float face=abs(dot(n,viewDir));
  float tone=luma(pigment);
  float lum=luma(lit);
  float black=1.-smoothstep(.16,.42,tone);
  float scarlet=smoothstep(.15,.55,pigment.r-pigment.g)*smoothstep(.37,.95,pigment.r);
  float ivory=smoothstep(.71,.95,tone);
  float m=clamp(.24*lum+.76*key,0.,1.);
  float density=.012+.42*(1.-smoothstep(.23,.89,m));
  vec2 pattern=stipple(P.yz,density)*weights.x+stipple(P.xz,density)*weights.y+stipple(P.xy,density)*weights.z;
  vec3 carbon=vec3(.055,.058,.099);
  vec3 cobalt=vec3(.13,.25,.43);
  vec3 paper=vec3(1.,.976,.896);
  vec3 vermilion=vec3(.996,.161,.094);
  vec3 turquoise=vec3(.16,.69,.74);
  vec3 color=mix(pigment,lit,.25);
  color=mix(vec3(luma(color)),color,1.26);
  color=mix(color,vermilion,.72*scarlet);
  color=mix(color,paper,.48*ivory);
  vec3 mid=mix(color*.66,vec3(.30,.39,.56),.22)+.04;
  mid=mix(mid,vec3(.74,.055,.094),scarlet*.65);
  vec3 shade=mix(carbon,color*.48,.62);
  vec3 sun=min(vec3(1.),color*1.10+vec3(.047,.036,.014));
  #if PRESS_BRONZE == 1
    // Black, oxidised copper, ochre, gold and warm paper.
    float metal=clamp(.56*lum+.44*tone,0.,1.);
    m=clamp(.56*metal+.40*key+.11*lum,0.,1.);
    shade=mix(carbon,vec3(.14,.37,.38),smoothstep(.08,.31,metal));
    mid=mix(vec3(.39,.17,.135),vec3(.86,.43,.115),smoothstep(.07,.53,metal));
    sun=mix(vec3(.7,.335,.097),vec3(1.,.827,.377),smoothstep(.06,.68,metal));
    black=0.;ivory=0.;
  #endif
  mid=mix(mid,mix(cobalt,pigment,.57),black);
  sun=mix(sun,pigment*1.49+vec3(.054,.074,.119),black);
  shade=mix(shade,carbon,black);
  float stepA=smoothstep(.29,.335,m);
  float stepB=smoothstep(.55,.588,m);
  float stepC=smoothstep(.82,.88,m);
  vec3 proof=mix(shade,mid,stepA);
  proof=mix(proof,sun,stepB);
  proof=mix(proof,mix(sun,paper,.31),stepC*(1.-black));
  // Ink and the highlight plate are deliberately a fraction out of register.
  float seam=1.-smoothstep(.008,.045,abs(m-.532));
  proof=mix(proof,mix(turquoise,vermilion,scarlet),.45*seam*(1.-black));
  float p=pattern.x*(.67-.46*stepC);
  vec3 dotInk=mix(carbon,shade,.36);
  proof=mix(proof,dotInk,p*(1.-black)*(.94-ivory*.59-.25*scarlet));
  proof=mix(proof,mix(carbon,cobalt,.43),pattern.y*(.30+.46*black)*(1.-.7*stepB));
  proof=mix(proof,vec3(.55,.74,.85),pattern.x*black*(.036+.28*stepB));
  // Preserve hard specular marks on lacquer, glass and polished metal.
  float spec=smoothstep(.19,.44,lum-tone);
  #if PRESS_BRONZE == 1
    spec=max(spec,smoothstep(.63,.77,lum));
  #endif
  proof=mix(proof,paper,spec*.90);
  float band=fwidth(face);
  float curved=smoothstep(.0005,.007,length(fwidth(N)));
  float outline=(1.-smoothstep(.12,.22+min(band*.48,.14),face))*(.15+.85*curved);
  float register=(1.-smoothstep(.22,.37,face))*curved;
  proof=mix(proof,mix(turquoise,vermilion,step(0.,n.x)),register*.51);
  proof=mix(proof,carbon,outline*.96);
  // Fine, stationary paper grain. Coarse motifs stay locked to the model.
  float fibre=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  return clamp(mix(lit,proof,PRESS_WEIGHT)+fibre*.044,0.,1.);
}
`;
const marker='varying vec3 vPlate;\nvarying vec3 vPlateNormal;\n';
function printMaterial(m,hand){
  if(m.userData.printed || m.transparent || !m.isMaterial)return;
  m.userData.printed=true;
  if(m.userData.tailored||m.userData.head){dressShader(m,hand,afterHours);return}
  const print=m.isMeshPhongMaterial||m.isMeshStandardMaterial;
  const bronze=m.vertexColors&&m.isMeshStandardMaterial;
  const silver=m.metalness>.7||m.map;
  const frequency=hand?155:bronze?44:38;
  const weight=bronze?.52:silver?.34:.52;
  m.defines={...m.defines,PRESS_FREQ:frequency.toFixed(1),PRESS_BRONZE:bronze?1:0,PRESS_WEIGHT:weight.toFixed(2),PRESS_RIG:hand?1:0};
  m.onBeforeCompile=shader=>{
    if(!hand)afterHours(shader);
    if(!print)return;
    shader.vertexShader=marker+shader.vertexShader.replace('#include <project_vertex>', coordinates+'\n#include <project_vertex>');
    shader.fragmentShader=process+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 linearCapture=outgoingLight;
      #include <opaque_fragment>
      vec3 printN=inverseTransformDirection(normal,viewMatrix);
      vec3 printEye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec3 colorProof=pressPrint(sqrt(max(linearCapture,vec3(0.))),diffuseColor.rgb,printN,vPlateNormal,printEye);
      gl_FragColor.rgb=colorProof*colorProof;
    `);
  };
}
export function printModels(root,hand=false){
  root.traverse(obj=>{
    if(!obj.isMesh)return;
    const m=obj.material;
    if(Array.isArray(m))m.forEach(mat=>printMaterial(mat,hand));
    else printMaterial(m,hand);
  });
}
