// Run from the project directory after building. Use Playwright with a Chromium browser.
// The test drives a temporary in-memory copy. No debug controls ship in the game.
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR||'playwright');
const desktop={width:1190,height:790};
const html=await fs.readFile('dist/NOT FOR SALE.html','utf8');
const map=/<script type="importmap">(.+?)<\/script>/;
const imports=JSON.parse(html.match(map)[1]);
const main='exhibit/main.js';
const source=Buffer.from(imports.imports[main].split(',')[1],'base64').toString('utf8');
const hooked=source.replaceAll('requestAnimationFrame(frame);','')+`
let clock=0;
function advance(n=1){
  for(let i=0;i<n;i++)frame(clock+=1000/60);
}
const draw=renderer.render.bind(renderer);
renderer.render=(s)=>s.updateMatrixWorld(true);
walk.lock=()=>{};
window.test={advance,walk,enter,start,atrium,get marker(){return marker},get stage(){return stage},
 draw(){renderer.render=draw;paintedPanel=false;advance();renderer.render=(s)=>s.updateMatrixWorld(true)}};
advance();
`;
imports.imports[main]='data:text/javascript;base64,'+Buffer.from(hooked).toString('base64');
const testHtml=html.replace(map,()=>'<script type="importmap">'+JSON.stringify(imports)+'</script>');
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:true,args:['--enable-unsafe-swiftshader']});
const errors=[];
try {
 const page=await browser.newPage({viewport:desktop,acceptDownloads:true});
 page.on('pageerror',err=>errors.push(err.message));
 page.on('console',m=>{if(m.type()==='log')console.log(m.text().slice(0,200))});
 await page.route('http://museum.test/',r=>r.fulfill({contentType:'text/html',body:testHtml}));
 await page.goto('http://museum.test/');
 const frame=async name=>{await page.evaluate(()=>test.draw());await page.screenshot({path:'review/'+name+'.png'})};
 await page.evaluate(()=>{
   const {advance,walk}=test;
   const p=walk.p;
   const key=(code,down)=>document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
   const press=code=>{key(code,true);key(code,false)};
   const check=(v,m)=>{if(!v)throw Error(m)};
   const text=id=>document.getElementById(id).innerText;
   const action=id=>document.getElementById(id).click();
   const tap=(k,t)=>{key(k,true);advance(t);key(k,false);advance()};
   Object.assign(window,{key,press,check,p,text,action,tap,advance});
   press('Space');advance(13);check(p.y>.5,'Jump');
   advance(55);check(p.grounded,'Landing');
   tap('KeyA',30);check(p.x< -1.6,'Strafe');
   tap('KeyD',30);key('ShiftLeft',true);tap('KeyW',140);
   check(test.stage==='briefing'&&text('heading')==='Estate Sale','Crossing doorway');
   action('secondary');press('Digit1');advance(101);action('primary');advance(6);
   console.log('Initial aim',text('hint'));
 });
 await frame('sold-view');
 await page.evaluate(()=>{
   const aim=(x,y,z)=>{
     const dx=x-(p.x+10),dz=z-p.z;
     p.yaw=Math.atan2(-dx,-dz);p.pitch=Math.atan2(y-1.635,Math.hypot(dx,dz));advance(2);
   };
   function sell(x,y,z){
     aim(x,y,z);console.log(text('hint'));press('KeyE');advance(3);
   }
   window.sell=sell;
   check(text('hint').includes('Self-Made Man'),'Initial aim missed the bronze');
   press('KeyE');check(text('value')==='€0','A sale from the doorway');
   tap('KeyW',69);advance(5);
   console.log('At the rope',text('hint'));
   check(p.z>-4.62&&p.z< -4.46,'Exhibition rope collision');
   sell(.94,.48,-5.81);advance(45);
   check(text('notice').includes('14,400,000'),'Dropping the bronze');
 });
 await frame('sold-drop');
 await page.evaluate(()=>{
   sell(.33,.56,-6.69);
   check(text('value')==='€14,473,000','Bronze revaluation, got '+text('value'));
   p.yaw=0;tap('KeyA',15);sell(-2.51,1.31,-5.8);
   sell(0,.68,-4.89);
   sell(0,0,-3.3);
   sell(0,5.4,-4.1);
   console.log(text('detail'));press('KeyE');advance();
   check(test.stage==='result','Accept buyout');
 });
 await frame('sold-buyout');
 await page.evaluate(()=>{
   action('primary');press('Digit2');advance(105);action('primary');
   press('KeyE');advance(59);tap('KeyD',5);advance(19);
   check(text('hint').includes('Drop dead')&&!test.marker,'Cancel a premature resurrection');
   tap('KeyA',5);
   for(let lot=0;lot<3;lot++){
     advance(4);check(text('hint').includes('Drop dead'),'Ready for burial');
     press('KeyE');advance(120);check(document.querySelector('.funeral'),'Funeral');
     press('KeyP');const price=text('value');advance(30);
     check(text('value')===price&&test.stage==='paused','Pause');
     action('primary');
     advance(124);check(!!test.marker,'No paddle');
     const {x,z}=test.marker;
     press('KeyE');advance(28);
     check(Math.cos(p.yaw-Math.atan2(p.x-x,p.z-z))>.998,'Face the buyer');
     key('ShiftLeft',true);key('KeyW',true);
     for(let i=0;i<100&&test.marker;i++)advance();
     key('KeyW',false);key('ShiftLeft',false);advance(6);
     console.log('Auction',text('hint'));
     check(!test.marker,'Could not reach bidder');
     advance(128);
   }
   check(text('heading')==='Rent paid.','Auction failed: '+text('heading'));
   action('primary');press('Digit3');advance(103);action('primary');
   tap('KeyW',110);advance(30);
   check(text('heading')==='Private collection.','Collector theft');
   action('primary');
   let prior=false;
   for(const [x,z] of [[.66,-3.1],[.66,-5.58],[-.65,-7.19],[-.65,-9.41],[0,-11.5]]){
     for(let i=0;i<70&&p.z>z;i++){
       const lift=p.z>=-3.5||p.z< -4.8&&p.z> -7.2||p.z< -8.9;
       if(prior!==lift){key('KeyE',lift);prior=lift}
       key('KeyW',true);key('KeyD',p.x-10<x-.025);key('KeyA',p.x-10>x+.025);advance();
     }
   }
   for(const code of ['KeyW','KeyD','KeyA','KeyE'])key(code,false);
   advance(91);console.log('Dinner',text('heading'),p.x,p.z);
   check(text('heading').includes('LEFTOVERS'),'Delivery failed');
 });
 await frame('leftovers');
 await page.locator('#tertiary').click();
 await page.locator('#collector').fill('Example Visitor');
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#primary').click()]);
 const pdf=await fs.readFile(await download.path());
 assert.ok(pdf.toString('latin1').includes(Buffer.from('Feed the Artist').toString('hex')));
 await page.reload();
 assert.ok((await page.locator('#count').textContent()).includes('Certificate'));
 assert.deepEqual(errors,[]);
 console.log('PASS — movement, three games, outcomes, replay, PDF and reload.');
}finally{await browser.close()}
