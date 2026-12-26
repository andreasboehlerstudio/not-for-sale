// Drive a fresh visitor through all three commissions using the offline game.
// The fixed-step clock and read-only print snapshot stay in this test page.
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR||'playwright');
const html=await fs.readFile('dist/NOT FOR SALE.html','utf8');
const map=/<script type="importmap">(.+?)<\/script>/;
const imports=JSON.parse(html.match(map)[1]);
const main='exhibit/main.js';
const source=Buffer.from(imports.imports[main].split(',')[1],'base64').toString('utf8');
const hooked=source.replaceAll('requestAnimationFrame(frame);','')+`
let clock=0;
function advance(n=1){for(let i=0;i<n;i++)frame(clock+=1000/60)}
renderer.render=s=>s.updateMatrixWorld(true);
walk.lock=()=>{};
window.test={advance,walk,camera,view,atrium,get marker(){return marker},get prints(){return prints.slice()}};
advance();
`;
imports.imports[main]='data:text/javascript;base64,'+Buffer.from(hooked).toString('base64');
const testHtml=html.replace(map,()=>'<script type="importmap">'+JSON.stringify(imports)+'</script>');
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:true,args:['--enable-unsafe-swiftshader']});
const errors=[];
try{
  const context=await browser.newContext({viewport:{width:1190,height:790},acceptDownloads:true});
  const page=await context.newPage();
  page.on('pageerror',err=>errors.push(err.message));
  await context.route('http://museum.test/',r=>r.fulfill({contentType:'text/html',body:testHtml}));
  await page.goto('http://museum.test/');
  assert.deepEqual(await page.evaluate(()=>test.prints),[null,null,null]);
  const other=await context.newPage();
  await other.goto('http://museum.test/');
  await page.bringToFront();
  const point=await page.evaluate(()=>{
    const {advance,walk,camera,view}=test,p=walk.p;
    const key=(code,down)=>document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
    const tap=(code,n=0)=>{key(code,true);advance(n);key(code,false);advance()};
    const check=(v,m)=>{if(!v)throw Error(m)};
    const text=id=>document.getElementById(id).textContent;
    const startRoom=i=>{
      tap('Digit'+i);advance(103);document.getElementById('primary').click();advance(5);
    };
    Object.assign(window,{advance,p,key,tap,check,text,startRoom});
    startRoom(1);
    tap('KeyW',69);advance(5);
    check(text('hint').includes('Self-Made Man'),'Centre should target bronze');
    const hit=camera.position.clone().set(-10+.94,.95,-5.81).project(camera);
    const rect=view.getBoundingClientRect();
    return [rect.left+(hit.x+1)*rect.width/2,rect.top+(1-hit.y)*rect.height/2];
  });
  await page.mouse.move(...point);
  await page.evaluate(()=>{advance();check(text('hint').includes('Plinth'),'Free cursor missed plinth')});
  await page.mouse.click(...point);
  await page.evaluate(()=>{
    advance(48);
    check(text('value')==='€73,000','Free click sold the wrong lot');
    function sell(x,y,z){
      const dx=x-(p.x+10),dz=z-p.z;
      p.yaw=Math.atan2(-dx,-dz);p.pitch=Math.atan2(y-1.635,Math.hypot(dx,dz));
      advance(2);tap('KeyE');advance(2);
    }
    sell(.33,.56,-6.69);
    check(text('value')==='€14,473,000','Revaluation failed');
    p.yaw=0;tap('KeyA',15);sell(-2.51,1.31,-5.8);
    sell(0,.68,-4.89);sell(0,0,-3.3);sell(0,5.4,-4.1);
    check(text('hint').includes('€8,400,000')&&!test.prints[0],'Offer missing or early unlock');
    check(test.marker?.label==='EXIT','Missing exit sign');
  });
  await page.mouse.click(...point);
  assert.equal(await page.locator('dialog[open]').count(),0,'Accidental buyout');
  const unlocked=await page.evaluate(()=>{
    Object.assign(p,{x:-10,z:-.49,yaw:0,pitch:0});
    tap('KeyS',18);
    check(text('heading')==='Not for sale.'&&test.prints[0],'Exit did not refuse the offer');

    test.atrium();startRoom(2);
    let best=0;
    for(let i=0;i<3;i++){
      tap('KeyE');advance(243);check(test.marker,'No red paddle');
      tap('KeyE');advance(27);
      key('ShiftLeft',true);key('KeyW',true);
      for(let j=0;j<100&&test.marker;j++)advance();
      key('KeyW',false);key('ShiftLeft',false);advance(6);
      check(!test.marker,'Did not reach bidder');
      best=Math.max(best,Number(text('hint').match(/You\s*\+€(\d+)/)?.[1]||0));
      advance(132);
    }
    check(best>=400&&test.prints[1],'Auction commission failed with best cut €'+best);

    test.atrium();startRoom(3);
    let prior=false,frames=0;
    for(const [x,z] of [[.66,-3.1],[.66,-5.58],[-.65,-7.19],[-.65,-9.41],[0,-11.5]]){
      for(let j=0;j<70&&p.z>z;j++){
        const lift=p.z>=-3.5||p.z< -4.8&&p.z> -7.2||p.z< -8.9;
        if(prior!==lift){key('KeyE',lift);prior=lift}
        key('KeyW',true);key('KeyD',p.x-10<x-.025);key('KeyA',p.x-10>x+.025);advance();frames++;
      }
    }
    for(const code of ['KeyW','KeyD','KeyA','KeyE'])key(code,false);
    advance(91);
    check(frames+96<600&&text('heading').includes('LEFTOVERS')&&test.prints[2],'Delivery commission failed');
    test.atrium();advance();
    return test.prints;
  });
  assert.ok(unlocked.every(id=>typeof id==='string'&&id.length>0));
  await other.waitForFunction(()=>test.prints.every(Boolean));
  await other.locator('#sound').click();
  assert.deepEqual(await other.evaluate(()=>test.prints),unlocked);
  await other.close();
  await page.locator('#collection').click();
  await page.locator('#editions').waitFor({state:'visible'});
  const buttons=page.locator('#editions .savePrint');
  assert.equal(await buttons.count(),3);
  const [download]=await Promise.all([page.waitForEvent('download'),buttons.first().click()]);
  const png=await fs.readFile(await download.path());
  assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[2400,3200]);
  await page.reload();
  assert.deepEqual(await page.evaluate(()=>test.prints),unlocked);
  assert.deepEqual(errors,[]);
  console.log('PASS — free cursor, refusal, three commissions, PNG dimensions and reload.');
}finally{await browser.close()}
