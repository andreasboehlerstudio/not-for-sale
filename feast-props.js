import * as T from './vendor/three.module.min.js'

const TAU=Math.PI*2

function canvasMap(size,paint) {
  const img=document.createElement('canvas')
  img.width=img.height=size
  paint(img.getContext('2d'),size)
  const texture=new T.CanvasTexture(img)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

export function reception(api) {
  const {room}=api
  const square=new T.BoxGeometry(),ball=new T.SphereGeometry(1,18,14)
  const disk=new T.CylinderGeometry(1,1,1,48),sheet=new T.PlaneGeometry()
  const lit=(color,shininess=14,specular=0x191919)=>new T.MeshPhongMaterial({color,specular,shininess})
  const white=lit(0xfaf8f1),red=lit(0xf7271b,68,0x939393),ink=lit(0x19191b),brass=lit(0xd0a047,95,0xffdb9c)
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group()
    if(parent)parent.add(g)
    g.position.set(x,y,z);return g
  }
  function shape(g,geo,mat,x=0,y=0,z=0,w=1,h=1,d=1){
    const m=new T.Mesh(geo,mat)
    m.position.set(x,y,z);m.scale.set(w,h,d)
    g.add(m);return m
  }
  const box=(g,mat,...args)=>shape(g,square,mat,...args)
  const oval=(g,mat,...args)=>shape(g,ball,mat,...args)
  const rod=(g,mat,x,y,z,r,h)=>shape(g,disk,mat,x,y,z,r,h,r)
  function turned(g,mat,profile,sides=48) {
    return shape(g,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),sides),mat)
  }
  function text(g,message,x,y,z,width,height,weight=600) {
    const m=api.text(message,{width,height,weight,color:'#141412',background:'transparent'})
    g.add(m);m.position.set(x,y,z);return m
  }
  const occlusion=canvasMap(128,c=>{
    const radial=c.createRadialGradient(64,64,0,64,64,64)
    radial.addColorStop(0,'#1b0904cc');radial.addColorStop(.55,'#1b090469');radial.addColorStop(1,'#1b090400')
    c.fillStyle=radial;c.fillRect(0,0,128,128)
  })
  const contact=new T.MeshBasicMaterial({map:occlusion,transparent:true,opacity:.8,depthWrite:false})
  function shadow(g,x,y,z,w,d) {
    const m=shape(g,sheet,contact,x,y,z,w,d)
    m.rotation.x=-Math.PI*.5;return m
  }

  // Thin studio reflections around the silver rim, with concentric brush
  // marks on the serving surface. Kept in texture space for mobile GPUs.
  const metal=lit(0xe9e9e9,84,0xffffff)
  metal.map=canvasMap(256,c=>{
    const grad=c.createLinearGradient(0,0,256,7)
    const stops=['#888','#fff','#59605f','#f4f4f0','#c8cede','#222','#595553','#fff','#444','#ccc','#eee','#333','#aaa','#fff','#888']
    stops.forEach((v,i)=>grad.addColorStop(i/(stops.length-1),v))
    c.fillStyle=grad;c.fillRect(0,0,256,256)
  })
  const steel=new T.MeshPhongMaterial({shininess:122,specular:0x9a9a9a,map:canvasMap(512,(c,n)=>{
    const data=c.createImageData(n,n)
    for(let i=0;i<n*n;i++){
      const x=i%n-n/2,y=Math.floor(i/n)-n/2
      const r=Math.hypot(x,y),a=Math.atan2(y,x)
      const brushed=Math.sin(r*2.15)*4+Math.sin(r*.53)*1.8
      const value=180+28*Math.cos(4*a-.7)+15*Math.sin(7*a)+10*Math.sin(3*a)+brushed
      data.data.set([value-2,value,value+2,255],i*4)
    }
    c.putImageData(data,0,0)
  })})
  const tray=group()
  const platter=turned(tray,metal,[[0,0],[.202,0],[.212,.004],[.229,.016],[.249,.022],[.25,.025],[.248,.028],[.236,.025],[.217,.011],[.206,.007],[0,.007]],96)
  platter.rotation.y=Math.PI
  const face=shape(tray,new T.CircleGeometry(.207,96),steel,0,.0074,0)
  face.rotation.x=-Math.PI/2
  const underside=shape(tray,face.geometry,steel,0,-.0003,0)
  underside.rotation.x=Math.PI/2
  shape(tray,new T.TorusGeometry(.181,.0014,6,96),metal,0,-.001,0).rotation.x=Math.PI/2
  for(const [r,y,t] of [[.244,.027,.0017],[.201,.008,.0012],[.195,.008,.0006]])
    shape(tray,new T.TorusGeometry(r,t,6,96),metal,0,y,0).rotation.x=-Math.PI/2

  // A single, unnecessarily elaborate smoked salmon canapé.
  const bread=lit(0xc27731),toast=lit(0xedbc72),cream=lit(0xfff1d0),fish=lit(0xf58452,24)
  const caper=lit(0x6a741d,56),roe=lit(0xdb3514,75,0x898171)
  const snack=group(tray,0,.009,0)
  shadow(snack,.003,.0001,.003,.165,.129)
  oval(snack,bread,0,.009,0,.055,.011,.043)
  oval(snack,toast,0,.013,0,.054,.009,.041)
  oval(snack,cream,0,.022,0,.051,.007,.038)
  const parsley=lit(0x39851c)
  for(let i=0;i<5;i++){
    const leaf=group(snack,0,.024,0)
    leaf.rotation.y=i*2.4
    oval(leaf,parsley,.037,.002,0,.023,.003,.011).rotation.z=.22
  }
  // Fold a ribbon into a rosette around an olive-topped cocktail stick.
  const positions=[],indices=[]
  for(let i=0;i<=72;i++){
    const t=i/72,a=t*TAU*2.6,r=.043*(1-t*.86)
    for(let edge=0;edge<=1;edge++){
      const radius=r+edge*(.004+.004*Math.sin(a*3.1))
      positions.push(radius*Math.cos(a),.024+.003*t+edge*(.018+.016*t+.005*Math.cos(a*2.8)),.78*radius*Math.sin(a))
    }
    if(i>0){const k=i*2;indices.push(k-2,k-1,k,k-1,k+1,k)}
  }
  const rose=new T.BufferGeometry()
  rose.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  rose.setIndex(indices);rose.computeVertexNormals()
  fish.side=T.DoubleSide;shape(snack,rose,fish)
  const stick=group(snack,0,.026,0)
  stick.rotation.z=-.135
  rod(stick,toast,0,.056,0,.0016,.112)
  oval(stick,caper,0,.051,0,.015,.013,.013).rotation.z=.43
  oval(stick,roe,0,.051,.012,.005,.005,.003)
  oval(stick,red,0,.114,0,.005,.005,.005)
  for(let i=0;i<5;i++)oval(snack,roe,.016+.008*Math.cos(i*2.4),.048+.006*Math.sin(i),.01+.007*Math.sin(i*2.4),.005,.005,.005)
  const crumbs=[]
  for(let i=0;i<16;i++){
    const r=.068+.004*i,s=.0016+.0011*(i%3)
    const m=box(tray,i%2?toast:bread,Math.sin(i*4.29)*r,.01,Math.cos(i*4.29)*r,s*2,s,s*1.35)
    m.rotation.set(i*.65,i*.82,i*.41)
    crumbs.push(m)
  }
  api.mountTray(tray)

  const rim=lit(0xe3e6e1,110,0xffffff)
  const glass=lit(0xd5d9d3,120,0xffffff)
  glass.transparent=true;glass.opacity=.26;glass.depthWrite=false;glass.side=T.DoubleSide
  const wine=lit(0xe8c878,60,0x7d6038)
  const flute=group()
  rod(flute,rim,0,.002,0,.032,.004)
  rod(flute,rim,0,.048,0,.003,.092)
  turned(flute,glass,[[.003,.094],[.021,.102],[.029,.13],[.026,.226]],18)
  turned(flute,wine,[[.002,.097],[.020,.105],[.027,.134],[.026,.174],[0,.174]],18)
  rod(flute,rim,0,.225,0,.026,.0019)
  const bottle=group()
  const green=lit(0x182719,68,0x989880)
  turned(bottle,green,[[.041,0],[.041,.187],[.034,.23],[.018,.25],[.013,.29],[.013,.328]],24)
  rod(bottle,white,0,.109,0,.0416,.096)
  rod(bottle,brass,0,.292,0,.0145,.08)
  rod(bottle,red,0,.123,0,.042,.014)

  const tables=[],service=group(room)
  for(const side of [-1,1]) for(const z of [-3.02,-6.73,-10.62]){
    const x=side*3.748
    const base=group(service,x,0,z)
    tables.push({x,z,side})
    api.block(x,z,.83,.83)
    api.shadow(x,z,1.56,1.38,.49)
    rod(base,ink,0,.025,0,.345,.046)
    rod(base,metal,0,.54,0,.045,1.04)
    rod(base,metal,0,1.038,0,.463,.032)
    rod(base,white,0,1.06,0,.465,.025)
    for(let i=0;i<3;i++){
      const m=flute.clone()
      m.position.set(.298*Math.sin(i*2+.8),1.073,.28*Math.cos(i*2+.8))
      base.add(m)
    }
    const b=bottle.clone()
    b.position.set(-.04,1.073,.032);base.add(b)
  }
  // The furniture and tableware repeat many times. One instanced draw
  // per shape keeps the budget for moving heads and reaching arms.
  const sets=new Map()
  service.updateWorldMatrix(true,true)
  const backToLocal=service.matrixWorld.clone().invert()
  service.traverse(m=>{
    if(!m.isMesh)return
    const key=m.geometry.id+'/'+m.material.id
    if(!sets.has(key))sets.set(key,[])
    sets.get(key).push(m)
  })
  service.clear()
  for(const set of sets.values()){
    const instances=new T.InstancedMesh(set[0].geometry,set[0].material,set.length)
    set.forEach((m,i)=>instances.setMatrixAt(i,new T.Matrix4().multiplyMatrices(backToLocal,m.matrixWorld)))
    service.add(instances)
  }

  // Two still lifes break the direct route but leave a clear sight line
  // between them, all the way from the doorway to the artist.
  const plinths=[]
  function pedestal(x,z,w,title,price){
    const g=group(room,x,0,z)
    api.block(x,z,w,w)
    plinths.push({x,z,w})
    api.shadow(x,z,w*2.2,w*2.2,.72)
    box(g,ink,0,.025,0,w-.09,.05,w-.09)
    box(g,lit(0xe5e4df),0,.533,0,w,1,w)
    text(g,title,0,.76,w*.5+.002,w*.59,.086)
    text(g,price,0,.673,w*.5+.002,w*.38,.055,400)
    return group(g,0,1.034,0)
  }
  const cherry=pedestal(-.78,-4.5,1.42,'THE STARTER, 2026','€1,800,000')
  shadow(cherry,.02,.004,0,1.1,.95)
  oval(cherry,red,0,.455,0,.501,.483,.507)
  const fork=group(cherry,0,.69,0)
  fork.rotation.z=.39
  turned(fork,metal,[[.085,0],[.108,.38],[.102,.425],[.065,.51],[.031,.61],[.031,.895],[.065,1.55],[.062,1.61],[0,1.65]]).scale.z=.54
  for(let i=-1;i<=1;i++)rod(fork,metal,i*.16,.165,0,.037,.46)
  box(fork,metal,0,.397,0,.39,.073,.068)
  const plates=pedestal(.83,-8.28,1.47,'THE MAIN COURSE, 2026','Price on request')
  shadow(plates,0,.002,0,1.38,1.28)
  const china=turned(group(),white,[[0,0],[.265,0],[.38,.023],[.52,.092],[.514,.116],[.474,.102],[.314,.045],[0,.041]],56)
  const porcelain=lit(0xe4e1db,36,0x444444)
  rod(plates,metal,0,.692,0,.03,1.38)
  for(let i=0;i<16;i++){
    const m=china.clone()
    m.material=i===11?red:porcelain
    m.position.set(.096*Math.sin(i*.68),i*.09,.074*Math.cos(i*.91))
    m.rotation.set(.052*Math.cos(i*.91),0,-.076*Math.cos(i*.68))
    rod(m,i===11?red:porcelain,0,.006,0,.232,.023)
    plates.add(m)
  }

  // Wall prints in a single edition. The catering is the only splash of
  // colour besides the artist's clothes and the corporate-red price dots.
  const prints=[
    ['CATERING','€48,000'],['ARTIST FEE','€0'],['EXPOSURE','Unlimited'],['ADMISSION','By invitation']
  ]
  for(let i=0;i<prints.length;i++){
    const sign=group(room,i%2?4.946:-4.946,2.38,i<2?-4.47:-9.19)
    sign.rotation.y=i%2?-Math.PI/2:Math.PI/2
    box(sign,ink,0,0,0,2.27,2.56,.078)
    box(sign,white,0,0,.041,2.226,2.515,.008)
    text(sign,prints[i][0],0,.705,.049,1.84,.305)
    text(sign,prints[i][1],0,-.54,.049,1.83,.41)
    box(sign,ink,0,.44,.049,1.84,.008,.003)
    oval(sign,red,.839,-.976,.054,.062,.062,.008)
  }
  const endWall=group(room,0,0,-13.94)
  text(endWall,'THE ARTIST',0,4.27,0,5.67,1.01,700)
  text(endWall,'Live performance, duration indefinite',0,3.55,0,3.92,.25,400)
  const painter=api.human({variant:22,suit:0xe32e20})
  painter.root.position.set(0,0,-12.5);room.add(painter.root)
  api.shadow(0,-12.5,1.24,.93,.6)
  api.block(0,-12.5,.42,.37)
  const beret=group(painter.head,.015,.313,.005)
  beret.rotation.z=-.175
  oval(beret,ink,0,0,0,.178,.063,.172)
  rod(beret,ink,0,.067,0,.012,.028)
  box(painter.body,white,0,1.128,.175,.332,.426,.012)
  for(const s of [-1,1])box(painter.body,white,s*.114,1.39,.17,.029,.175,.015).rotation.z=s*.15
  const paint=[red,lit(0x1e4b85),lit(0xe5b134),ink]
  for(let i=0;i<15;i++)oval(painter.body,paint[i%4],Math.sin(i*1.73)*.136,.962+.17*(1+Math.sin(i*1.16)),.182,.006+.003*(i%4),.004+.005*(i%6),.001).rotation.z=.62*Math.sin(i*11)
  const artistPlate=group(painter.body,0,1.165,.597)
  const dish=china.clone()
  dish.scale.setScalar(.409);artistPlate.add(dish)
  const bite=snack.clone()
  bite.position.set(0,.026,0);bite.visible=false;artistPlate.add(bite)
  // The cocktail stick stays with the waiter.
  bite.remove(bite.children[snack.children.indexOf(stick)])
  return {snack,crumbs,painter,bite,artistPlate,flute,tables,plinths}
}
