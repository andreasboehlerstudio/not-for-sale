import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:true,args:['--enable-unsafe-swiftshader']});
const url=process.argv.slice(2).find(arg=>arg!=='mobile')||pathToFileURL(resolve('dist/NOT FOR SALE.html')).href;
const mobile=process.argv.includes('mobile');
const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
const errors=[];
const prefix='review/'+(mobile?'touch-':'desktop-');
page.on('pageerror',err=>errors.push(err.message.slice(0,200)));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))});
page.setDefaultTimeout(26000);
const snap=async name=>{await page.waitForTimeout(330);await page.screenshot({path:prefix+name+'.png'})};
const click=s=>page.locator(s).first()[mobile?'tap':'click']();
const txt=s=>page.locator(s).innerText();
try {
 await page.goto(url);
 await page.waitForSelector('#loading',{state:'hidden'});
 await page.waitForSelector('#welcome');
 assert.ok(await page.locator('#welcome div.'+(mobile?'finger':'mouse')).isVisible());
 assert.ok(await page.locator('#menu').isVisible());
 await snap('entry');
 if(!mobile){
   await click('#dismiss');
   assert.ok(await page.locator('#welcome').isHidden());
   assert.equal(await page.evaluate(()=>!!document.pointerLockElement),false);
 }
 await click('#menu');
 assert.equal(await txt('#heading'),'Controls');
 assert.ok(await page.locator('#instructions').isVisible());
 assert.match(await txt('#instructions'),mobile?/Swipe across/:/left mouse button/);
 await snap('controls');
 await click('#primary');
 assert.ok(await page.locator('#welcome').isHidden());
 assert.ok(await page.locator('#card').isHidden());
 await click('#sound');
 assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
 for(let i=1;i<=3;i++){
   if(mobile)await click('#shortcuts button:nth-child('+i+')');
   else if(i===1)await page.mouse.click(viewport.width*.2,viewport.height*.48);
   else await page.keyboard.press(String(i));
   await page.waitForSelector('dialog[open]');
   assert.equal(await txt('#heading'),['Sold.','Estate Sale','Feed the Artist'][i-1]);
   await click('#primary');
   await page.waitForSelector('#hud');
   await snap('room-'+i);
   if(i===1){
     let stop;
     if(mobile){
       const session=await page.context().newCDPSession(page);
       const b=await page.locator('#stick').boundingBox();
       const point=(type,dy)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:dy===undefined?[]:[{x:b.x+b.width/2,y:b.y+b.height/2+dy}]});
       await point('touchStart',0);await point('touchMove',-40);stop=()=>point('touchEnd');
     }else{
       await page.keyboard.down('w');stop=()=>page.keyboard.up('w');
     }
     await page.waitForFunction(()=>document.querySelector('#hint').textContent.includes('4,800,000'));
     await stop();
     if(mobile)await click('#use');else await page.keyboard.press('e');
     await page.waitForFunction(()=>document.querySelector('#value').textContent==='€4,800,000');
     await snap('sale');
   }else if(i===2){
     if(mobile)await click('#use');else await page.keyboard.press('e');
     await page.waitForSelector('.funeral');
     await page.waitForFunction(()=>document.querySelector('#label').textContent.includes('Deceased'));
     await snap('funeral');
     await page.waitForSelector('#marker');
     await snap('paddle');
     if(mobile)await click('#use');else await page.keyboard.press('e');
     await page.waitForFunction(()=>Math.abs(document.querySelector('#marker').getBoundingClientRect().x-innerWidth*.5)<64);
     if(!mobile){
       await page.keyboard.down('Shift');await page.keyboard.down('w');
       await page.waitForFunction(()=>document.querySelector('#label').textContent.includes('Sold'));
       await page.keyboard.up('w');await page.keyboard.up('Shift');
       await snap('resurrection');
     }
   }else if(!mobile){
     await page.keyboard.down('e');await snap('lift');await page.keyboard.up('e');
   }
   if(mobile)await click('#menu');else await page.keyboard.press('p');
   await page.waitForSelector('dialog[open]');
   await click('#tertiary');
 }
 await snap('return');
 assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'touch':'desktop','— all rooms, locomotion, sticker sale, paddle, pause and exit.');
}finally{await browser.close()}
