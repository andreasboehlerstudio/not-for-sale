import * as T from './vendor/three.module.min.js';

const cube=new T.BoxGeometry(1,1,1), quad=new T.PlaneGeometry(1,1);
export const solid=(color)=>new T.MeshBasicMaterial({color});
export const satin=(color,roughness=.52,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
export function add(g,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat);g.add(m);m.position.set(x,y,z);return m;
}
export function box(g,mat,x,y,z,w,h,d){
  const m=add(g,cube,mat,x,y,z);m.scale.set(w,h,d);return m;
}
export function plane(g,mat,x,y,z,w,h,ang=0){
  const m=add(g,quad,mat,x,y,z);m.scale.set(w,h,1);m.rotation.y=ang;return m;
}
export function tex(w,h,paint,grain=0){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d',{willReadFrequently:grain>0});
  paint(c,w,h);
  if(grain){
    const im=c.getImageData(0,0,w,h),a=im.data;
    let seed=737;
    for(let i=0;i<a.length;i+=4){
      seed=seed*16807%2147483647;
      const n=(seed/2147483647-.5)*grain;
      a[i]+=n;a[i+1]+=n;a[i+2]+=n;
    }
    c.putImageData(im,0,0);
  }
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
export const mapped=(map,props)=>new T.MeshBasicMaterial({map,...props});
export function wash(c,w,h,stops,vertical=true){
  const g=c.createLinearGradient(0,0,vertical?0:w,vertical?h:0);
  stops.forEach(([p,s])=>g.addColorStop(p,s));c.fillStyle=g;c.fillRect(0,0,w,h);
}
export function halo(c,x,y,w,h,colors){
  c.save();c.translate(x,y);c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  colors.forEach(([p,s])=>g.addColorStop(p,s));
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
const AO=tex(128,128,c=>halo(c,64,64,64,64,[[0,'#1b140fff'],[.44,'#1b140f65'],[1,'#1b140f00']]));
export function shadow(parent,x,z,w,d,opacity=.35,y=.008){
  const m=plane(parent,mapped(AO,{transparent:true,opacity,depthWrite:false}),x,y,z,w,d);
  m.rotation.x=-Math.PI/2;return m;
}
export function text(str,{width=2,height=.3,color='#111',background='transparent',weight=700,tracking=-.045}={}){
  const w=Math.min(3072,Math.max(384,Math.ceil(width*280))),h=Math.max(42,Math.round(w*height/width));
  const map=tex(w,h,(c,W,H)=>{
    c.fillStyle=background;c.fillRect(0,0,W,H);
    c.textAlign='center';c.textBaseline='middle';
    c.font=weight+' '+Math.round(H*.98)+'px Arial, Helvetica, sans-serif';
    c.letterSpacing=(tracking*H)+'px';
    c.fillStyle=color;c.fillText(str,W/2,H*.54,W*.983);
  });
  const m=new T.Mesh(new T.PlaneGeometry(width,height),mapped(map,{transparent:true,depthWrite:false}));
  m.renderOrder=4;return m;
}
export function caption(parent,str,x,y,z,width,height,ang=0,color='#111',weight=700){
  const m=text(str,{width,height,color,weight});
  m.position.set(x,y,z);m.rotation.y=ang;parent.add(m);return m;
}
export function dot(g,x,y,z,r,ang=0){
  const m=add(g,new T.CircleGeometry(r,40),solid(0xff3025),x,y,z);m.rotation.y=ang;return m;
}
export function lightScene(scene){
  scene.background=new T.Color(0xfaf9f7);
  const env=tex(1024,512,(c,w,h)=>{
    wash(c,w,h,[[0,'#e1e1e1'],[.27,'#f4f4f4'],[.47,'#777'],[.5,'#333'],[.53,'#c7c7c7'],[.75,'#eee'],[1,'#fafafa']]);
    for(const [x,y,a,b,s] of [[85,68,132,203,'white'],[355,75,92,198,'#161616'],[475,96,55,176,'white'],[710,135,80,150,'#111'],[840,126,150,129,'white'],[0,300,1024,28,'#444']]){
      c.fillStyle=s;c.fillRect(x,y,a,b);
    }
  });
  env.mapping=T.EquirectangularReflectionMapping;
  scene.environment=env;scene.environmentIntensity=.8;
  scene.add(new T.HemisphereLight(0xfffcf6,0xcac5be,1.56));
  const sun=new T.DirectionalLight(0xfffaf0,2.25);sun.position.set(-5,8,4);scene.add(sun);
  const bounce=new T.DirectionalLight(0xf5f8ff,.55);bounce.position.set(6,5,-4);scene.add(bounce);
}
