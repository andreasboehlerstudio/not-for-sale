import * as T from './vendor/three.module.min.js';

// Small flat-shaded garment mesh builder. Each triangle has a separate normal.
// Fibres, nap and finish are local to the moving piece, in metres.
export const wool=0, silk=1, skin=2, leather=3, metal=4;
const palette=new Map();
export function tint(hex,brightness=1){
  if(!palette.has(hex))palette.set(hex,new T.Color(hex));
  return palette.get(hex).clone().multiplyScalar(brightness).getHex();
}
const signed=(a,b)=>Math.sign(a)*Math.pow(Math.abs(a),b);
const tau=2*Math.PI;
const v=new T.Vector3(),u=new T.Vector3(),cross=new T.Vector3();
export class Cut{
  constructor(seed=1){
    this.points=[];this.colors=[];this.finishes=[];this.seed=seed;this.flip=1;
  }
  tri(a,b,c,hex,weight=1,finish=wool,side=1){
    if(side*this.flip<0)[b,c]=[c,b];
    v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);u.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
    cross.crossVectors(v,u);
    if(cross.lengthSq()<1e-17)return;
    const i=this.points.length+this.seed*103;
    const variation=1+(.081*Math.sin(i*.27)*Math.cos(.73*i));
    if(!palette.has(hex))palette.set(hex,new T.Color(hex));
    const col=palette.get(hex);
    for(const p of [a,b,c]){
      const k=(p[3]??1)*weight*variation;
      this.points.push(p[0],p[1],p[2]);
      this.colors.push(k*col.r,k*col.g,k*col.b);
      this.finishes.push(finish);
    }
  }
  quad(a,b,c,d,hex,k=1,finish=wool,side=1,diag=false){
    if(diag){
      this.tri(a,b,d,hex,k,finish,side);this.tri(b,c,d,hex,k,finish,side);
    }else{
      this.tri(a,b,c,hex,k,finish,side);this.tri(a,c,d,hex,k,finish,side);
    }
  }
  // Profile order is height, width and depth radii, Z/X offsets, axial twist,
  // crease depth, vertex occlusion, and the tilt of the seam across the fold.
  loft(hex,rows,n=9,power=.91,finish=wool,change){
    const rings=rows.map(([y,w,d,z=0,x=0,r=0,fold=0,k=1,slant=0],i)=>
      Array.from({length:n},(_,j)=>{
        const a=tau*j/n+r,ca=Math.cos(a),sa=Math.sin(a);
        const t=fold*Math.sin(2.91*j+1.51*i);
        const p=[x+(w+t)*signed(sa,power),y+slant*sa+t*.5,z+(d+t)*signed(ca,power),k];
        return change?change(p,i,j,ca,sa):p;
      }));
    for(let i=1;i<rings.length;i++){
      const lo=rings[i-1],hi=rings[i];
      for(let j=0;j<n;j++){
        const l=(j+1)%n;
        this.quad(lo[j],lo[l],hi[l],hi[j],hex,1,finish,1,(j+i)%2===0);
      }
    }
    const a=rings[0],b=rings.at(-1);
    for(let j=1;j<n-1;j++){
      this.tri(a[0],a[j+1],a[j],hex,.82,finish);
      this.tri(b[0],b[j],b[j+1],hex,1.05,finish);
    }
  }
  // A shaped, lined front panel with narrow fabric edge returns.
  panel(hex,points,depth=.005,finish=wool,k=1){
    const n=points.length;
    let area=0;
    for(let i=0;i<n;i++){
      const a=points[i],b=points[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1];
    }
    const pts=area<0?points.slice().reverse():points;
    const lining=pts.map(([x,y,z,c])=>[x,y,z-depth,c]);
    for(let j=0;j<n;j++){
      const t=(j+1)%n;
      this.quad(pts[j],lining[j],lining[t],pts[t],hex,k*.55,finish);
      if(j>0&&j<n-1){
        this.tri(pts[0],pts[j],pts[t],hex,k,finish);
        this.tri(lining[0],lining[t],lining[j],hex,k*.52,finish);
      }
    }
  }
  // Broad flat discs read as hardware without a separate mesh per button.
  stud(hex,x,y,z,r,depth=.004,finish=metal){
    const n=8;
    for(let i=0;i<n;i++){
      const on=a=>[x+r*Math.cos(a),y+r*Math.sin(a),z];
      const p=on(i*tau/n),q=on((i+1)*tau/n);
      this.tri([x,y,z+depth],p,q,hex,1,finish);
    }
  }
  mesh(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.points,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.setAttribute('finish',new T.Float32BufferAttribute(this.finishes,1));
    g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
}
