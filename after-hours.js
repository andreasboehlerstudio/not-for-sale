// The memorial is a second lighting state of the same room. The pools of
// light are tied to the floor plan, so a moving visitor can pass through them.
export const houseLights={value:0};
const stageFragment=`
varying vec3 vHouse;
uniform float burial;
float footlight(vec2 p,float width) {
  return 1.-smoothstep(width*.62,width,length(p));
}
vec3 commemorate(vec3 c,vec3 p) {
  vec2 xz=vec2(abs(p.x),p.z);
  float lit=footlight(vec2(p.x*.62,p.y-3.1),2.82)*smoothstep(10.,12.66,-p.z);
  float aisle=footlight(vec2(p.x,p.z+11.7),2.66);
  float pool=max(footlight(xz-vec2(3.2,-4.16),1.53),
                 max(footlight(xz-vec2(2.94,-7.16),1.42),footlight(xz-vec2(2.12,-9.6),1.38)));
  float floorLight=max(aisle,pool)*(1.-smoothstep(2.35,4.0,p.y));
  float lamp=clamp(max(lit,floorLight),0.,1.);
  vec3 ink=vec3(.033,.044,.08);
  float paper=dot(c,vec3(.28,.61,.11));
  vec3 silver=mix(ink,vec3(.85,.89,.93),paper);
  vec3 night=mix(ink,silver,.14+.55*lamp);
  night+=vec3(.016,.038,.073)*(1.-lamp)*paper;
  night=mix(night,c,clamp(.05+.35*lamp+.12*lit,0.,1.));
  // Preserve the vermilion bidding paddle and a trace of the gilt frame.
  float red=smoothstep(.18,.50,c.r-c.g)*smoothstep(.42,.91,c.r);
  return mix(night,c,red);
}
`;
export function afterHours(shader) {
  if(!shader.vertexShader.includes('#include <project_vertex>'))return;
  shader.uniforms.burial=houseLights;
  shader.vertexShader='varying vec3 vHouse;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vHouse=cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;`);
  shader.fragmentShader=stageFragment+shader.fragmentShader.replace('#include <colorspace_fragment>',`
    #include <colorspace_fragment>
    if(burial>.001)gl_FragColor.rgb=mix(gl_FragColor.rgb,commemorate(gl_FragColor.rgb,vHouse),burial);`);
}
