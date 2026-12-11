const assert=require('node:assert/strict'),path=require('node:path');
const { chromium }=require('playwright');
const origin=process.env.GAME_URL||'http://127.0.0.1:8760/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
 try{
 for(const [w,h,key] of [[320,480,'robo'],[480,320,'dsungare'],[390,844,'gold'],[1280,800,'dsungare']]){
  const context=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<600,isMobile:w<600,deviceScaleFactor:1});
  const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const click=locator=>w<600?locator.tap():locator.click();
  const tap=sel=>click(p.locator(sel));
  async function fill(id,value){await p.locator(id).fill(String(value));await p.locator(id).press('Tab');}
  await p.goto(origin);await tap('#hamster-'+key);await tap('#next');
  await tap('#next');await p.getByText('Noch offen: Zusammenhängende Grundfläche.').waitFor();
  await fill('#length',key==='gold'?160:120);
  if(key==='gold'){await fill('#width',65);await fill('#height',60);}
  await p.locator('#cover').selectOption('vented');await tap('#next');
  await p.getByRole('heading',{name:'Richte das Gehege ein'}).waitFor();
  await tap('#next');await p.getByText('Noch offen: Grabfähige Einstreu.').waitFor();
  await fill('#depth',key==='gold'?30:25);await fill('#diameter',key==='gold'?30:key==='robo'?25:27);
  await p.locator('#sandSize').selectOption(key==='robo'?'zone':'large');
  await tap('#stands');
  for(const [item,i] of [['sand',0],['house',1],['wheel',2],['hide',4],['water',5]]){
   await tap('[data-item="'+item+'"]');
   if(w===480){await p.locator('#placement').selectOption(String(i));await click(p.getByRole('button',{name:'Platzieren',exact:true}));}
   else await tap('[data-slot="'+i+'"]');
  }
  await tap('button[data-view="3d"]');
  await p.waitForTimeout(360);
  if(w===1280&&process.env.PREVIEW)await p.screenshot({path:process.env.PREVIEW,fullPage:false});
  assert.equal(await p.locator('#scene').getAttribute('data-view'),'3d');
  assert.equal(await p.locator('#checks li:not(.ok)').count(),0);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await tap('#help');await p.getByRole('dialog',{name:'Hilfe'}).waitFor();await p.keyboard.press('Escape');
  assert.equal(await p.locator('dialog').evaluate(e=>e.open),false);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'help');
  await p.reload();await p.getByRole('heading',{name:'Richte das Gehege ein'}).waitFor();
  assert.equal(await p.locator('#scene').getAttribute('data-view'),'3d');
  assert.equal(await p.locator('#checks li:not(.ok)').count(),0);
  if(w===390){await p.setViewportSize({width:844,height:390});assert.equal(await p.locator('#checks li:not(.ok)').count(),0);}
  await tap('#next');await p.getByRole('heading',{name:'Willkommen zu Hause!'}).waitFor();
  assert.equal(await p.locator('#resident').count(),1);
  await p.waitForTimeout(150);await p.reload();await p.getByRole('heading',{name:'Willkommen zu Hause!'}).waitFor();
  await tap('#settings');await click(p.getByRole('button',{name:'Gehege neu beginnen'}));await click(p.getByRole('button',{name:'Neuen Plan beginnen'}));await p.getByRole('heading',{name:'Wähle deinen Hamster'}).waitFor();
  assert.deepEqual(errors,[]);await context.close();console.log(w+'×'+h,key,'passed');
 }
 if(!process.env.GAME_URL){
  const c=await browser.newContext({offline:true});
  const p=await c.newPage();await p.goto('file://'+path.resolve(__dirname,'../download/hamsterheim-4m3.html'));
  await p.getByRole('heading',{name:'Wähle deinen Hamster'}).waitFor();
  await p.locator('#next').click();await p.getByRole('heading',{name:'Plane das Gehege'}).waitFor();
  assert.equal(await p.locator('.benny img').evaluate(img=>img.complete&&img.naturalWidth>0),true);
  assert.equal(await p.locator('#download').isVisible(),false);await c.close();console.log('offline HTML passed');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
