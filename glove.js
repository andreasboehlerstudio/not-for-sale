import * as T from './vendor/three.module.min.js'

// Cross-sections in millimetres. Each row gives the centre, two radii,
// and optional fabric values. Ring frames follow the bend of the digit
// rather than cutting a flat section across a curved finger.
const X=[1,0,0], Y=[0,1,0]
const V=(...a)=>new T.Vector3(...a)
const ivory=0xd8d0bf, linen=0xeae7df, flannel=0x323033
const plateGrip=new T.Quaternion().setFromEuler(new T.Euler(-.31,0,.3)).invert()
const gripOffset=V(187,-64,78)
const models=new Map()

function sculpt(pose) {
  const pos=[],rgb=[],finishes=[]
  let finish
  function facet(a,b,c,base,shade){
    const tint=base.clone().multiplyScalar(shade)
    for(const v of [a,b,c]){
      pos.push(v.x*.001,v.y*.001,v.z*.001)
      rgb.push(tint.r,tint.g,tint.b)
      finishes.push(finish)
    }
  }

  function loft(hex,rows,axis=X,sides=8,plate=false){
    // Same wool / silk / leather / metal codes as the gallery costumes.
    finish=hex===flannel ? 0 : hex===linen ? 1 : hex===ivory ? 3 : 4
    const color=new T.Color(hex)
    const centres=rows.map(([x,y,z])=>V(x,y,z))
    const project=p=>plate?p.sub(gripOffset).applyQuaternion(plateGrip):p
    let across=V(...axis), previous=[]
    const surface=[]
    for(let i=0;i<rows.length;i++){
      const centre=centres[i], [,,,w,h,amount=1,skew=0]=rows[i]
      const tangent=centres[Math.min(i+1,rows.length-1)].clone().sub(centres[Math.max(0,i-1)]).normalize()
      across.addScaledVector(tangent,-across.dot(tangent)).normalize()
      const up=tangent.clone().cross(across)
      const ring=[]
      for(let j=0;j<sides;j++){
        const a=(j+.5)*Math.PI*2/sides
        const x=Math.cos(a),y=Math.sin(a)
        const point=centre.clone().addScaledVector(across,x*w).addScaledVector(up,y*h)
        // The large, oblique planes in the folded jacket have deliberately
        // different lengths on the inside and outside of the arm.
        point.addScaledVector(tangent,skew*(x+.47*Math.sin(3*a)))
        ring.push(project(point))
      }
      const end=project(centre.clone())
      for(let j=0;j<sides;j++){
        const k=(j+1)%sides
        if(!i){facet(end,ring[k],ring[j],color,.75);continue}
        const value=amount*(1-.036*Math.cos(j*2.7+i*.83))
        if((i+j)%3===1){
          facet(previous[j],previous[k],ring[j],color,value)
          facet(previous[k],ring[k],ring[j],color,value*.966)
        }else{
          facet(previous[j],previous[k],ring[k],color,value)
          facet(previous[j],ring[k],ring[j],color,value*.974)
        }
        if(i===rows.length-1)facet(end,ring[j],ring[k],color,amount*.91)
      }
      previous=ring
      surface.push(ring)
    }
    return surface
  }

  // A cutaway black dinner jacket, turned-back shirt cuff, dark piping,
  // and a bevelled brass link. Keep these shared proportions at all grips.
  const sleeve=loft(flannel,[
    [146,-202,274,84,78],[89,-140,192,78,71,.94,-13],
    [54,-100,135,68,64,1.08,13],[48,-88,119,72,65,.91,12],
    [39,-81,104,64,59,.63,7],[30,-69,88,65,57,1.04,-6],
    [20,-53,67,59,53,.94,-2],[18,-51,65,58,51,.69,-2]
  ],X,10)
  const cuff=loft(linen,[
    [23,-54,70,51,43],[10,-35,46,49,42,.94],
    [4,-22.3,31.2,46.6,39.6],[3.6,-21.5,30.3,46.5,39.5,.51],
    [2.4,-19,28,46,39,1],[1,-18,27,45,38,.85]
  ],X,10)
  const stud=(surface,row,t,r,metal)=>{
    const point=surface[row][6].clone().lerp(surface[row+1][6],t)
    const centre=surface[row][1].clone().lerp(surface[row+1][1],t)
    const n=point.clone().sub(centre).normalize()
    const ring=(d,k)=>[...point.clone().addScaledVector(n,d).toArray(),r*k,r*k*.94]
    loft(metal,[ring(-2,.82),ring(1.7,1),ring(3.2,.83)],X,8)
    loft(0x29272b,[ring(3,.51),ring(3.55,.47)])
  }
  stud(cuff,1,.20,8.4,0xc09151)
  stud(sleeve,5,.54,5.7,0x514b44)
  stud(sleeve,4,.72,5.7,0x514b44)
  stud(sleeve,3,.82,5.7,0x514b44)

  const palm=(rows,plate=false)=>loft(ivory,rows,X,10,plate)
  const digit=(rows,axis=X,plate=false)=>loft(ivory,rows,axis,8,plate)

  if(pose==='tray'){
    // Plate-local anatomy: four finger pads support the underside. The
    // thumb wraps around the rolled bead without cutting through the dish.
    palm([
      [201,-100,135,37,29],[198,-83,111,36,26,.76],
      [193,-62,86,43,27],[186,-42,65,50,25],[178,-31,39,47,19],
      [171,-27,28,40,13,.87]
    ],true)
    for(let i=0;i<4;i++){
      const x=209-i*20, l=[73,82,75,60][i], r=[11.6,11.8,11.2,10.2][i]
      digit([
        [x, -32,49, r*1.12,r],[x-4,-23,27,r,r,1.06],
        [x-10,-15,11,r*.96,r*.91],[x-17,-12.5,33-l*.62,r,r*.92,.96],
        [x-20,-11,33-l*.84,r*.88,r*.82],[x-22,-10.5,33-l,r*.78,r*.78],
        [x-23,-11,29-l,r*.48,r*.52,.89]
      ],X,true)
    }
    digit([
      [202,-69,81,29,28],[219,-41,90,25,24],
      [234,-17,95,20,19],[242,10,95,16.7,15],
      [240,27,94,15,14.6],[231,36,90,14,13.1],
      [216,35.8,87,12.5,11.4],[210,34,85,7,8,.95]
    ],[0,0,1],true)
  }else if(pose==='roll'){
    // Tape sits between the heel of the palm and three curled fingers.
    palm([
      [5,-29,41,38,28],[5,-15,19,38,27,.71],
      [12,1,1,39,25],[20,19,-18,36,26],
      [23,36,-35,28,25],[23,42,-42,19,21,.94]
    ])
    digit([
      [-3,-5,9,24,20],[-17,10,24,20,19],[-31,27,26,17,17],
      [-43,41,22,16,15,.92],[-51,53,13,14,14],
      [-54,62,-4,13.7,13],[-54,68,-17,11,10.5],[-54,68,-21,6,6,.93]
    ],[1,1,0])
    for(let i=0;i<4;i++){
      const y=77-i*19,r=12-i*.68
      digit([
        [26-i*5,39-i*10,-27,r*1.3,r*1.25],
        [23-i*4,y-15,-43-i*6,r,r*1.1],
        [16-i*5,y,-67-i*6,r*1.03,r],
        [6-i*7,y+9,-85-i*4,r*.88,r*.95],
        [-13-i*7,y+15,-97-i*3,r*.84,r*.83],
        [-19-i*7,y+16,-98-i*3,r*.44,r*.45]
      ],Y)
    }
  }else{
    palm([
      [5,-29,40,37,28],[3,-16,21,36,27,.77],
      [-1,0,4,43,28],[1,17,-12,49,27],
      [1,32,-27,48,22,.95],[0,41,-37,43,16],
      [-2,45,-43,36,11,.88]
    ])
    if(pose==='pinch'){
      // Pin the sold dot between thumb and index finger. The thumb pad is
      // on the camera side of the sticker, the bent index on the reverse.
      digit([
        [-15,8,3,24,21],[-34,21,13,20,18],[-47,36,18,18,16,.91],
        [-60,53,18,15,15],[-68,68,15,14,14],
        [-75,81,14,13,13],[-78,85,13,8,7,.96]
      ],[.75,.65,0])
      digit([
        [-26,35,-31,14,13],[-34,57,-48,12.8,12.4],[-44,81,-55,12,12],
        [-52,98,-49,12,12],[-63,105,-35,10.9,11],
        [-74,106,-19,10.2,10.5],[-79,105,-15,6,6]
      ],[1,.42,0])
    }else{
      digit([
        [-11,8,6,22,21],[-26,19,10,19,17],[-41,35,7,17,16],
        [-50,48,-1,15,14],[-54,58,-14,14,13],
        [-54,63,-29,12,12],[-53,61,-34,7,7,.95]
      ],X)
    }
    for(let i=pose==='pinch'?1:0;i<4;i++){
      const x=-29+20.4*i,y=46-i*4,r=12.1-.6*i
      const curl=pose==='pinch'?0:13
      digit([
        [x,y-13,-29,r*1.2,r*1.18],[x,y,-43,r*1.06,r],
        [x-4,y+19,-56-curl,r,r*1.01,1.06],
        [x-10,y+30,-51-curl,r*.94,r*.98],
        [x-16,y+33,-36-curl,r*.91,r*.95,.94],
        [x-21,y+26,-22-curl,r*.85,r*.86],
        [x-23,y+16,-18-curl,r*.79,r*.78],
        [x-24,y+12,-19-curl,r*.47,r*.48,.86]
      ],X)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setAttribute('finish',new T.Float32BufferAttribute(finishes,1))
  geo.computeVertexNormals()
  return geo
}

export function tailoredHand(hand,side) {
  const material=new T.MeshPhongMaterial({vertexColors:true,shininess:17,specular:0x151210})
  material.userData.tailored=true
  function geometry(name) {
    if(name==='sale')name=side<0?'roll':'pinch'
    if(!models.has(name))models.set(name,sculpt(name))
    return models.get(name)
  }
  const mesh=new T.Mesh(geometry('walk'),material)
  hand.add(mesh)
  return name=>{mesh.geometry=geometry(name)}
}
