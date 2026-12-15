import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR||'playwright');
const html=await readFile('dist/NOT FOR SALE.html','utf8');
const map=html.match(/<script type="importmap">(.+?)<\/script>/)[0];
const code=`
import * as T from 'exhibit/vendor/three.module.min.js';
import {human} from 'exhibit/people.js';
import {reach} from 'exhibit/gesture.js';
const results=[];
for(const fps of [30,60,90])for(const variant of [1,5,30]){
  const actor=human({variant});
  const dt=1/fps;
  let min=100,max=-100,slip=0,stops=0,blink=0,high=0;
  let last=[null,null];
  for(let i=0;i<fps*11;i++){
    const t=i/fps;
    const turn=t>4.33&&t<5.6?1.5:t>5.6&&t<6.87?-1.5:0;
    const speed=t<.6||t>=7?0:1.04;
    const p=actor.root;
    p.rotation.y+=turn*dt;
    p.position.x+=speed*dt*Math.sin(p.rotation.y);
    p.position.z+=speed*dt*Math.cos(p.rotation.y);
    actor.animate(t,speed);actor.pose(dt,t);
    p.updateMatrixWorld(true);
    const m=actor.head.children[0].morphTargetInfluences;
    if(m)blink=Math.max(blink,m[0]);
    for(let n=0;n<2;n++){
      const leg=actor.feet[n];
      const sole=leg.ankle.localToWorld(new T.Vector3(0,-.101,0));
      high=Math.max(sole.y,high);
      if(!Number.isFinite(sole.y))throw Error('Non-finite joint');
      if(leg.heel<1e-6&&t>1.3&&t<6.8){
        if(last[n]){
          slip=Math.max(slip,last[n].distanceTo(sole));
          stops++;
        }
        min=Math.min(min,sole.y);
        max=Math.max(max,sole.y);
        last[n]=sole;
      }else last[n]=null;
    }
  }
  reach(actor,-1,1,-.145,1.58,.22,-3.3,0,0);
  const target=actor.body.worldToLocal(actor.rightHand.getWorldPosition(new T.Vector3()));
  const error=target.distanceTo(new T.Vector3(-.145,1.58,.22));
  results.push({fps,variant,min,max,high,slip,stops,blink,error});
}
window.results=results;
`;
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:true,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage();
  page.on('pageerror',err=>console.error(err.message));
  await page.route('http://museum.test/',r=>r.fulfill({contentType:'text/html',
    body:map+'<script type="module">'+code+'</script>'}));
  await page.goto('http://museum.test/');
  const data=await page.evaluate(()=>window.results);
  console.table(data.map(({fps,variant,slip,high,blink,stops})=>({fps,variant,stops,
      driftMM:(slip*1000).toFixed(2),liftMM:(high*1000).toFixed(1),blink:blink.toFixed(2)})));
  for(const sample of data){
    assert(sample.stops>100&&sample.high>.04);
    assert(sample.min>-.001&&sample.max<.004);
    assert(sample.error<.0005,'Reach contact');
    assert(sample.slip<.001,'Sliding sole');
    if(sample.variant===5)assert(sample.blink>.96,'Eyelids did not close');
  }
  console.log('PASS — contact, alternating steps, turns and wrist placement');
}finally{
  await browser.close();
}
