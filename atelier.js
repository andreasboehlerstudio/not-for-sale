// Stage key, soft floor bounce, high amber edge. The key stays in the room
// while the model moves. Fine material detail is evaluated in garment space.
const vertex=`
  varying vec3 vForm;
  #ifdef CUT_SURFACE
    attribute float finish;
    varying float vFinish;
  #endif
`;
const optics=`
  varying vec3 vForm;
  #ifdef CUT_SURFACE
    varying float vFinish;
  #endif
  float fabricWave(float x){
    float span=fwidth(x);
    return cos(6.2831853*x)*(1.-smoothstep(.20,.64,span));
  }
  float fleck(vec3 v){
    vec3 u=fract(v*vec3(.1031,.1021,.0973));
    u+=dot(u,u.yzx+33.33);
    return fract((u.x+u.y)*u.z)-.5;
  }
  vec3 tailor(vec3 pigment,vec3 worldN,vec3 eye){
    float textile=0.;
    #ifdef CUT_SURFACE
      textile=vFinish;
    #endif
    float luminance=dot(pigment,vec3(.22,.686,.094));
    float face=clamp(dot(worldN,eye),0.,1.);
    float facing=pow(1.-face,2.4);
    vec3 N=worldN;
    vec3 key=normalize(vec3(-.57,.79,.64));
    vec3 edge=normalize(vec3(1.,.28,-.43));
    float k=max(0.,dot(N,key));
    float side=max(0.,dot(N,edge));
    float up=N.y*.5+.5;
    float dim=1.-smoothstep(.026,.20,luminance);
    float back=pow(max(0.,dot(N,normalize(vec3(.71,.21,.23)))),2.);
    float cloth=1.-step(.5,textile);
    float silk=1.-step(.5,abs(textile-1.));
    float skin=1.-step(.5,abs(textile-2.));
    float leather=1.-step(.5,abs(textile-3.));
    float brass=step(3.5,textile);
    #ifdef CUT_HEAD
      skin=(1.-dim)*smoothstep(.014,.22,pigment.r-pigment.b);
      cloth=0.;
      leather=dim*.64;
    #endif
    #if !defined(CUT_SURFACE) && !defined(CUT_HEAD)
      leather=.42;
      cloth=.5;
    #endif

    vec3 fill=vec3(.181,.157,.148)+up*vec3(.224,.244,.269);
    vec3 sun=vec3(1.,.922,.83)*k*(1.17+.28*up);
    vec3 glow=vec3(1.,.65,.346)*(side*.57+.25*back);
    vec3 outColor=pigment*(fill+sun+glow);
    outColor+=skin*pigment*vec3(.24,.137,.092);
    // Folds catch a narrow window of reflected light on leather and silk.
    float NdotH=max(0.,dot(N,normalize(eye+key)));
    float broad=pow(NdotH,14.);
    float hard=pow(NdotH,68.);
    vec3 spec=vec3(1.,.955,.86)*(broad*(.014+.012*leather+.028*silk+.023*skin)+hard*(leather*.13+silk*.047+brass*.54));
    vec3 rim=vec3(1.,.533,.205)*(side*side)*(.023+.31*facing+.078*leather+.088*dim);
    float returnLight=pow(max(0.,dot(N,normalize(vec3(-.71,.56,-.41)))),4.);
    rim+=vec3(.57,.71,.88)*returnLight*.086;
    outColor+=spec+rim+vec3(.014,.017,.021)*k*k*dim*cloth;
    // Herringbone repeats at 6 mm. Fade weft and grain below one pixel.
    vec3 uv=vForm*157.;
    float across=uv.x+uv.z*.71;
    float rib=abs(fract(across*.23)-.5)*3.76;
    float twill=fabricWave(uv.y+rib);
    float thread=fabricWave(across*2.);
    float grain=fleck(floor(vForm*821.));
    float aa=1.-smoothstep(.001,.0035,length(fwidth(vForm)));
    outColor*=1.+(.05*twill+.036*thread)*cloth+.065*grain*aa*(1.+leather);
    return max(vec3(0.),outColor);
  }
`;
export function dressShader(m,hand,afterHours){
  // Physically distinct planar normals are retained at every hard crease.
  m.flatShading=true;
  const cut=m.userData.cut||m.userData.tailored&&m.vertexColors;
  m.defines={...m.defines,CUT_PASS:1,CUT_RIG:hand?1:0};
  if(cut)m.defines.CUT_SURFACE=1;
  if(m.userData.head)m.defines.CUT_HEAD=1;
  m.onBeforeCompile=shader=>{
    if(!hand)afterHours(shader);
    shader.vertexShader=vertex+shader.vertexShader.replace('#include <project_vertex>',`
      vForm=position;
      #ifdef CUT_SURFACE
        vFinish=finish;
      #endif
      #include <project_vertex>
    `);
    shader.fragmentShader=optics+shader.fragmentShader.replace('#include <opaque_fragment>',`
      #include <opaque_fragment>
      vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
      vec3 vWorld=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      gl_FragColor.rgb=tailor(diffuseColor.rgb,nWorld,vWorld);
    `);
  };
}
