// The same drawing supplies the wall, the collection catalogue and the PNG.
// Keep a small matrix on screen. Only allocate the full print on request.
export const commissions=[
  {name:'Refusal',task:'Sell six things, then walk out without taking the €8.4m offer.',
   line:'The only thing you kept was the exit.'},
  {name:'Afterlife',task:'Earn €400 or more from a single sprint to a bidder.',
   line:'The estate regrets your recovery.'},
  {name:'Still Life',task:'Deliver the canapé in under ten seconds.',
   line:'An entire career, paid in crumbs.'}
];
const paper='#f8f6ec',ink='#141412',red='#ff3521',blue='#193cdb',tau=2*Math.PI;
function circle(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
}
function polygon(c,color,...points){
  c.beginPath();
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();c.fillStyle=color;c.fill();
}
function draw(c,i,v){
  c.save();
  c.translate(300,342);
  c.beginPath();c.rect(-272,-272,544,544);c.clip();
  c.fillStyle=[red,blue,'#ffe690'][i];c.fillRect(-272,-272,544,544);
  if(i===0){
    // Each smaller doorway recedes towards the vanishing point.
    c.rotate(-.27+v*.19);
    for(let n=0;n<45;n++){
      const s=.951**n;
      const x=-39+70*(1-s),y=55-95*(1-s),r=245*s;
      c.beginPath();c.arc(x,y,r,Math.PI,0);
      c.lineTo(x+r,470*s);c.lineTo(x-r,470*s);c.closePath();
      c.fillStyle=n%2?red:ink;c.fill();
    }
    c.fillStyle=paper;c.fillRect(-11,-111,69,166);
    polygon(c,ink,58,-111,101,-86,101,86,58,55);
    polygon(c,paper,-11,54,58,54,284,390,98,390);
    circle(c,15,-42,10,red);
  }else if(i===1){
    // Long folding auction steps go past the edge of the paper.
    circle(c,47+42*v,-101,108,'#fff075');
    for(let j=0;j<20;j++){
      const x=-262+j*25,y=210-j*18;
      polygon(c,ink,x,y,x+25,y-12,x+25,y+270,x,y+282);
      polygon(c,paper,x,y,x+25,y-12,x-50,y-49,x-75,y-37);
      polygon(c,'#7596ff',x,y,x-75,y-37,x-75,y-26,x,y+11);
    }
    for(let j=0;j<20;j++){
      const x=-262+j*25,y=210-j*18;
      polygon(c,blue,x,y+18,x+25,y+8,x+25,y+13,x,y+23);
    }
    circle(c,-158+38*v,-8,27,red);
  }else{
    // A tower of off-centre plates balancing the last bite.
    c.fillStyle=ink;c.beginPath();c.ellipse(43,204,205,20,-.06,0,tau);c.fill();
    for(let n=0;n<16;n++){
      c.save();
      const f=n/15,a=Math.sin(n*.65+v*3);
      c.translate(a*(23+f*20),178-n*17);
      c.rotate(a*.087+.04*f);
      const r=157+21*Math.cos(n*.74);
      c.beginPath();c.ellipse(0,0,r,33,0,0,tau);c.fillStyle=ink;c.fill();
      c.beginPath();c.ellipse(0,-8,r,30,0,0,tau);c.fillStyle=paper;c.fill();
      c.beginPath();c.ellipse(0,-8,r*.81,23,0,0,tau);c.fillStyle=n===15?blue:'#c9b689';c.fill();
      c.restore();
    }
    const bx=25+v*35;
    c.lineWidth=7;c.strokeStyle=ink;c.beginPath();c.moveTo(bx,-167);c.quadraticCurveTo(bx+4,-228,bx+66,-248);c.stroke();
    circle(c,bx,-151,67,red);
    circle(c,bx-28,-178,10,paper);
  }
  c.restore();
}
export function printCanvas(i,serial,width=600){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=width*4/3;
  const c=canvas.getContext('2d',{alpha:false});
  c.scale(width/600,width/600);
  c.fillStyle=paper;c.fillRect(0,0,600,800);
  function type(copy,x,y,size,weight=600,tracking=-.045,right=false){
    c.fillStyle=ink;c.textAlign=right?'right':'left';
    c.font=weight+' '+size+'px Arial, Helvetica, sans-serif';
    c.letterSpacing=(tracking*size)+'px';c.fillText(copy,x,y);
  }
  c.save();c.translate(41,36);c.fillStyle=ink;
  for(let k=0;k<4;k++){c.fillRect(-2.2,-13,4.4,26);c.rotate(Math.PI/4)}
  c.restore();
  type('Museum of Market Value',65,42,18,700);
  type('MMV   /   0'+(i+1)+'     —     03',572,41,14,700,0,true);
  draw(c,i,serial?parseInt(serial,16)/4294967296:.45);
  type(commissions[i].name,25,686,72,700,-.071);
  type(commissions[i].line,29,720,20,400,-.029);
  c.fillStyle=ink;c.fillRect(28,746,544,1.3);
  type('NOT FOR SALE',28,778,17,700,-.045);
  circle(c,151,775,3.8,red);
  type(serial?'A/P     '+serial:'EXHIBITION COPY',572,778,14,600,.012,true);
  return canvas;
}

export function printDownload(i,serial){
  if(!serial)return;
  printCanvas(i,serial,2400).toBlob(blob=>{
    if(!blob)return;
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download='MMV - '+commissions[i].name+' - '+serial+'.png';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  });
}
