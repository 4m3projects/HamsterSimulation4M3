const assert=require('node:assert/strict'),path=require('node:path');
const { chromium }=require('playwright');
const origin=process.env.GAME_URL||'http://127.0.0.1:8760/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
 try{
 for(const [w,h,key] of [[320,480,'robo'],[480,320,'dsungare'],[390,844,'gold'],[1280,800,'dsungare']]){
  const context=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<600,isMobile:w<600,deviceScaleFactor:1});
  const p=await context.newPage();p.setDefaultTimeout(7500);const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const click=locator=>w<600?locator.tap():locator.click();
  const tap=sel=>click(p.locator(sel));
  async function fill(id,value){await p.locator(id).fill(String(value));await p.locator(id).press('Tab');}
  const moveOn=()=>tap('#next');
  const dialog=()=>p.getByRole('dialog');
  async function put(i,name){
   await tap('[data-slot="'+i+'"]');await click(dialog().getByRole('button',{name,exact:true}));await dialog().waitFor({state:'hidden'});
  }
  async function support(i){
   await tap('[data-slot="'+i+'"]');await click(dialog().getByRole('button',{name:'Auf Stützen stellen',exact:true}));await dialog().waitFor({state:'hidden'});
  }
  await p.goto(origin);await tap('#hamster-'+key);await moveOn();
  assert.equal(await p.locator('#length').inputValue(),key==='gold'?'160':'120');
  await fill('#length',100);await fill('#width',50);await moveOn();await p.getByText('Noch offen: Zusammenhängende Grundfläche.').waitFor();
  await tap('#preset');await p.locator('#cover').selectOption('vented');await moveOn();
  await p.getByRole('heading',{name:'Richte das leere Gehege ein'}).waitFor();
  assert.equal(await p.locator('[data-slot]').count(),12);
  assert.equal(await p.locator('#depth').count(),0);
  assert.equal(await p.locator('#scene').getAttribute('data-bedding'),'false');
  await fill('#diameter',key==='gold'?30:key==='robo'?25:27);
  await p.locator('#sandSize').selectOption(key==='robo'?'zone':'large');
  const entries=key==='robo'?[[0,'Sandbad'],[4,'Mehrkammernhaus'],[5,'Laufrad'],[6,'Verstecke']]:[[1,'Sandbad'],[4,'Mehrkammernhaus'],[2,'Laufrad'],[3,'Verstecke']];
  for(const [i,n] of entries){await put(i,n);}
  await tap('[data-slot="4"]');await click(dialog().getByRole('button',{name:'Napf aufs Haus stellen',exact:true}));await dialog().waitFor({state:'hidden'});
  assert.equal(await p.locator('#board .roof-bowl').count(),1);
  await moveOn();await p.getByText('Noch offen: Schwere Einrichtung gesichert.').waitFor();
  for(const [i] of entries)await support(i);
  if(key==='robo'){
   await put(9,'Buddelbox am Glas');await support(9);
   await put(10,'Korkgang mit Höhle');await support(10);
   await put(7,'Keramikversteck 2');await support(7);
  }
  if(key==='gold'){
   await put(6,'Keramikplatte');await support(6);
   await put(7,'Schieferplatte');await support(7);
  }
  await tap('button[data-view="front"]');
  assert.match(await p.locator('#elevation svg').getAttribute('aria-label'),/Vorderansicht.*Stützen/);
  assert.ok(await p.locator('#elevation rect[fill="#8e5e3b"]').count()>=8);
  await tap('button[data-view="back"]');
  assert.match(await p.locator('#elevation svg').getAttribute('aria-label'),/Rückansicht/);
  await tap('button[data-view="3d"]');
  for(const btn of ['#rotate-right','#rotate-left','#rotate-left','#rotate-left']){
   await tap(btn);await p.waitForTimeout(300);
   const limits=await p.evaluate(()=>{
    const a=document.querySelector('#scene').getBoundingClientRect(),b=document.querySelector('#board').getBoundingClientRect();
    return [b.left-a.left,b.top-a.top,a.right-b.right,a.bottom-b.bottom];
   });
   assert.ok(limits.every(x=>x>=-1),String(limits));
  }
  if(w===1280&&process.env.PREVIEW)await p.screenshot({path:process.env.PREVIEW});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await p.reload();await p.getByRole('heading',{name:'Richte das leere Gehege ein'}).waitFor();
  assert.equal(await p.locator('#board .roof-bowl').count(),1);
  await moveOn();await p.getByRole('heading',{name:'Fülle die Einstreu ein'}).waitFor();
  await moveOn();await p.getByText('Noch offen: Einstreu ist verteilt.').waitFor();
  await fill('#depth',15);await tap('#spread');assert.equal(await p.locator('#scene').getAttribute('data-bedding'),'false');
  await fill('#depth',key==='gold'?30:25);await tap('#spread');assert.equal(await p.locator('#scene').getAttribute('data-bedding'),'true');
  await tap('button[data-view="front"]');assert.match(await p.locator('#elevation svg').getAttribute('aria-label'),/Einstreu eingefüllt/);
  if(w===390)await p.setViewportSize({width:844,height:390});
  await moveOn();await p.getByRole('heading',{name:'Willkommen zu Hause!'}).waitFor();
  if(key==='robo')assert.equal(await p.locator('#elevation .digging').count(),1);
  await p.waitForTimeout(160);await p.reload();await p.getByRole('heading',{name:'Willkommen zu Hause!'}).waitFor();
  await tap('#help');await dialog().waitFor();await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'help');
  assert.deepEqual(errors,[]);await context.close();console.log(w+'×'+h,key,'passed');
 }
 if(!process.env.GAME_URL){
  const c=await browser.newContext({offline:true});
  const p=await c.newPage();await p.goto('file://'+path.resolve(__dirname,'../download/hamsterheim-4m3.html'));
  await p.getByRole('heading',{name:'Wähle deinen Hamster'}).waitFor();
  await p.locator('#next').click();await p.getByRole('heading',{name:'Plane das Gehege'}).waitFor();
  assert.equal(await p.locator('#length').inputValue(),'120');
  assert.equal(await p.locator('.benny img').evaluate(img=>img.complete&&img.naturalWidth>0),true);
  assert.equal(await p.locator('#download').isVisible(),false);await c.close();console.log('offline HTML passed');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
