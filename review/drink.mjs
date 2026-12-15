import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR||'playwright');
const html=await readFile('dist/NOT FOR SALE.html','utf8');
const map=html.match(/<script type="importmap">(.+?)<\/script>/)[0];
const code=`
import * as T from 'exhibit/vendor/three.module.min.js';
import {human} from 'exhibit/people.js';
import {serveDrink} from 'exhibit/drinks.js';

const results=[];
const position=node=>node.getWorldPosition(new T.Vector3());
const up=new T.Vector3(0,1,0);
for(const fps of [30,60])for(const variant of [1,2,3,6]){
  const dt=1/fps;
  const sample={fps,variant,error:0,lift:0,speed:0,spin:0,stretch:0,tilt:0,settled:0};
  for(const mode of ['sip','interrupt','detach']){
    const actor=human({variant});
    serveDrink(actor,variant-1);
    const {drink,root,rightArm,rightElbow,rightHand}=actor;
    const {glass}=drink;
    const portrait=actor.head.children[0],shape=portrait.morphTargetDictionary;
    let pursed=false,smiled=false;
    const upper=position(rightArm).distanceTo(position(rightElbow));
    const lower=position(rightElbow).distanceTo(position(rightHand));
    let last,previous,rest,detached;
    for(let i=0;i<=fps*4;i++){
      const age=i/fps;
      if(mode==='detach' && age>=1.7 && !detached){
        root.attach(glass);
        glass.position.y-=.12;
        glass.rotateZ(.43);
        glass.updateMatrix();
        detached=glass.matrix.clone();
      }
      drink.cue(age,dt,mode!=='interrupt'||age<1.7);
      actor.pose(dt);
      root.updateMatrixWorld(true);
      pursed ||= portrait.morphTargetInfluences[shape.sip]>.9;
      smiled ||= portrait.morphTargetInfluences[shape.verdict]>.65;
      if(detached){
        if(glass.parent!==root||!glass.matrix.equals(detached))throw Error('Detached glass moved');
        continue;
      }
      const rim=glass.localToWorld(new T.Vector3(0,.166,-.022));
      const lips=actor.head.localToWorld(new T.Vector3(0,.033,.168));
      const q=glass.getWorldQuaternion(new T.Quaternion());
      const tilt=up.clone().applyQuaternion(q).angleTo(up);
      const elbow=position(rightElbow);
      sample.stretch=Math.max(sample.stretch,Math.abs(elbow.distanceTo(position(rightArm))-upper),
        Math.abs(elbow.distanceTo(position(rightHand))-lower));
      if(last && age>.1){
        sample.speed=Math.max(sample.speed,rim.distanceTo(last)/dt);
        sample.spin=Math.max(sample.spin,q.angleTo(previous)/dt);
      }
      if(i===Math.round(.1*fps)){
        rest=rim;
        sample.tilt=Math.max(sample.tilt,tilt);
      }
      if(mode==='sip' && age>=1.5 && age<=2){
        sample.error=Math.max(sample.error,rim.distanceTo(lips));
        sample.lift=Math.max(sample.lift,rim.y-rest.y);
      }
      if(mode==='interrupt' && age>=3.5){
        sample.settled=Math.max(sample.settled,rim.distanceTo(rest));
        sample.tilt=Math.max(sample.tilt,tilt);
      }
      last=rim;previous=q;
    }
    if(mode==='sip'&&!(pursed&&smiled))throw Error('Missing expression');
    if(mode==='interrupt'&&smiled)throw Error('Late reaction after interruption');
  }
  results.push(sample);
}
window.results=results;
`;
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:true});
try{
  const page=await browser.newPage();
  page.on('pageerror',err=>console.error(err.message));
  await page.route('http://museum.test/',r=>r.fulfill({contentType:'text/html',
    body:map+'<script type="module">'+code+'</script>'}));
  await page.goto('http://museum.test/');
  const data=await page.evaluate(()=>window.results);
  assert.equal(data?.length,8,'Drink simulation did not finish');
  console.table(data);
  for(const s of data){
    const id='Variant '+s.variant+' at '+s.fps+' fps';
    assert(s.error<=.008 && s.lift>.12,id+' — rim contact and lift');
    assert(s.speed<4 && s.spin<14,id+' — discontinuous motion');
    assert(s.stretch<.003,id+' — arm length changed');
    assert(s.tilt<.22 && s.settled<.115,id+' — glass did not return to rest');
  }
  console.log('PASS — contact, motion, reach, interruption and release');
}finally{await browser.close()}
