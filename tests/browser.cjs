const assert=require('node:assert/strict');
const { chromium }=require('playwright');
const {join}=require('node:path');
const origin=process.env.GAME_URL||'http://127.0.0.1:8760/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
 try{
 for(const [w,h,key] of [[320,480,'robo'],[480,320,'dsungare'],[390,844,'gold'],[1280,800,'dsungare']]){
  const context=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<600,isMobile:w<600,deviceScaleFactor:1});
  const p=await context.newPage();p.setDefaultTimeout(7500);const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const stickerRequests=[],landing='https://4m3projects.github.io/sticker4m3/';
  let blockWarning=w===480;
  // Optional gate: serve byte-verified public APNGs in a network-isolated test browser.
  await p.route(landing+'stickers/andy/animated/*.png',async route=>{
   const name=route.request().url().split('/').pop(),id=name.slice(5,7);
   stickerRequests.push(id);
   if(blockWarning&&id==='12'){await route.abort();return;}
   if(process.env.STICKER_FIXTURES){await route.fulfill({path:join(process.env.STICKER_FIXTURES,'live-'+id+'.png'),contentType:'image/png'});return;}
   await route.fulfill({path:join(__dirname,'..','assets','andy.webp'),contentType:'image/webp'});
  });
  async function pose(id){
   await p.waitForFunction(id=>{const img=document.querySelector('#andy-portrait');return !img.hidden&&img.naturalWidth>0&&img.getAttribute('src')?.endsWith('/andy-'+id+'.png');},id);
  }
  async function still(){
   await p.waitForFunction(()=>{const img=document.querySelector('#andy-portrait');return !img.hidden&&img.naturalWidth>0&&img.getAttribute('src')?.endsWith('/assets/andy.webp');});
  }
  if(w===320)await p.addInitScript(()=>{
   let latest=[];
   Object.defineProperty(window,'__testAndyVoice',{get:()=>latest});
   class Line{constructor(text){this.text=text;}}
   Object.defineProperty(window,'SpeechSynthesisUtterance',{value:Line,configurable:true});
   Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{lang:'de-DE',localService:true}],speak:line=>latest.push(line.text),cancel:()=>{}},configurable:true});
  });
  const click=locator=>w<600?locator.tap():locator.click();
  const tap=sel=>click(p.locator(sel));
  async function fill(id,value){await p.locator(id).fill(String(value));await p.locator(id).press('Tab');}
  const moveOn=()=>tap('#next');
  const dialog=()=>p.locator('#dialog');
  const story=()=>p.locator('#andy-dialog');
  async function put(i,name){
   await tap('[data-slot="'+i+'"]');await click(dialog().getByRole('button',{name,exact:true}));await dialog().waitFor({state:'hidden'});
  }
  async function support(i){
   await tap('[data-slot="'+i+'"]');await click(dialog().getByRole('button',{name:'Auf Stützen stellen',exact:true}));await dialog().waitFor({state:'hidden'});
  }
  await p.goto(origin);assert.equal(await p.locator('#download').count(),0);
  await story().getByRole('heading',{name:'Hallo, schön, dass du da bist!'}).waitFor();
  assert.equal(await story().getByRole('link',{name:/Andys Sticker/}).getAttribute('href'),landing);
  await pose('06');assert.deepEqual(stickerRequests,['06']);
  assert.equal(await p.locator('#andy-fallback').isVisible(),false);
  const motion=p.locator('#andy-motion'),hit=await motion.boundingBox();
  assert.ok(hit&&hit.width>=44&&hit.height>=44&&hit.x>=0&&hit.y+hit.height<=h);
  if(w===320){
   await tap('#andy-motion');await still();
   assert.equal(await motion.getAttribute('aria-label'),'Sticker-Animation abspielen');
   await tap('#andy-motion');await pose('06');
  }
  if(w===1280){
   const before=stickerRequests.length;
   await p.emulateMedia({reducedMotion:'reduce'});await still();
   assert.equal(await motion.isVisible(),false);assert.equal(stickerRequests.length,before);
   await p.emulateMedia({reducedMotion:'no-preference'});await pose('06');
  }
  const sceneFoot=await p.locator('#andy-next').boundingBox();
  assert.ok(sceneFoot&&sceneFoot.y+sceneFoot.height<=h+1);
  if(w===320){
   await tap('#andy-read');
   assert.match(await p.evaluate(()=>window.__testAndyVoice[0]),/Hallo, schön, dass du da bist/);
  }
  await tap('#andy-next');await story().getByRole('heading',{name:'Im Laden helfe ich dir.'}).waitFor();await pose('49');
  if(w===320)assert.match(await p.evaluate(()=>window.__testAndyVoice[1]),/Im Laden helfe ich dir/);
  await tap('#andy-next');await story().waitFor({state:'hidden'});
  await p.waitForFunction(()=>!document.querySelector('#andy-portrait').hasAttribute('src'));
  await tap('#hamster-'+key);await moveOn();
  assert.equal(await p.locator('#board').isVisible(),false);
  assert.equal(await p.locator('#waiting-plan').isVisible(),true);
  await moveOn();await dialog().getByRole('heading',{name:'Hamsterladen'}).waitFor();
  const add=async id=>await click(p.locator('[data-product="'+id+'"]'));
  const tab=async name=>await click(dialog().getByRole('button',{name,exact:true}));
  const basket=async()=>await tap('#show-cart');
  await add('cage-0');await story().getByRole('heading',{name:'Moment, das passt noch nicht!'}).waitFor();
  await story().getByText(/Da fehlt Platz/).waitFor();
  assert.equal(await story().locator('.andy-scene').getAttribute('data-pose'),'warning');
  if(blockWarning){await still();assert.equal(await motion.isVisible(),false);blockWarning=false;}
  else await pose('12');
  assert.equal(await dialog().locator('#show-cart').textContent(),'Warenkorb (0)');
  await tap('#andy-next');await story().waitFor({state:'hidden'});
  await dialog().getByText(/Andy: Nein.*Da fehlt Platz/).waitFor();
  await add(key==='gold'?'cage-3':'cage-1');
  assert.equal(await p.locator('#board').isVisible(),false);
  if(key==='robo'){
   await basket();assert.equal(await dialog().getByRole('button',{name:'Bestellen'}).isEnabled(),true);
   await tap('#close');await p.waitForTimeout(140);await p.reload();
   await p.getByRole('heading',{name:'Kaufe das Gehege ein'}).waitFor();await click(p.getByRole('button',{name:'Warenkorb (1)',exact:true}));
   await dialog().getByText('Zwergenheim',{exact:true}).waitFor();
   await click(dialog().getByRole('button',{name:'Zwergenheim aus dem Warenkorb entfernen'}));
   assert.equal(await dialog().getByRole('button',{name:'Bestellen'}).isDisabled(),true);
   await tab('Gehege');await add('cage-1');
  }
  await tab('Laufräder');
  await add('wheel-bars');await story().getByText(/Zwischen den Sprossen/).waitFor();await tap('#andy-next');await story().waitFor({state:'hidden'});
  await add(key==='gold'?'wheel-30':key==='robo'?'wheel-25':'wheel-27');
  await tab('Sandbäder');
  await dialog().getByRole('complementary',{name:'Andy erklärt: Warum Sand wichtig ist'}).getByText(/wälzen und sein Fell pflegen/).waitFor();
  if(key==='robo'){
   await dialog().getByText(/Sand ist für Roborowskis ein natürlicher Untergrund/).waitFor();
   const goal=dialog().getByRole('progressbar',{name:'Aufgestellte Sandfläche im Verhältnis zum Spielziel'});
   assert.equal(await goal.getAttribute('value'),'0');
   await click(dialog().getByRole('button',{name:'Als Sprechblase ansehen'}));
   await story().getByRole('heading',{name:'Warum braucht ein Robo mehr Sand?'}).waitFor();await pose('04');
   await tap('#andy-next');await story().waitFor({state:'hidden'});
  }else assert.equal(await dialog().getByRole('progressbar').count(),0);
  await add('sand-small');await story().getByRole('heading',{name:'Moment, das passt noch nicht!'}).waitFor();await tap('#andy-next');await story().waitFor({state:'hidden'});
  await add(key==='robo'?'sand-tray':key==='gold'?'sand-large':'sand-dwarf');
  if(key==='robo')await add('sand-tray-second');
  await tab('Zubehör');
  for(const key1 of ['item-house','item-hide','item-water',...(key==='robo'?['item-digbox','item-hide2']:key==='gold'?['item-ceramic','item-slate']:[])])await add(key1);
  await basket();await p.locator('#board').waitFor({state:'hidden'});
  await click(dialog().getByRole('button',{name:'Bestellen'}));await dialog().getByText(/Bestellung angekommen/).waitFor();
  assert.equal(await dialog().getByText('Fehlt',{exact:true}).count(),1);
  await tap('#close');await moveOn();await p.getByRole('heading',{name:'Richte das leere Gehege ein'}).waitFor();
  assert.equal(await p.locator('[data-slot]').count(),12);
  assert.equal(await p.locator('#depth').count(),0);
  assert.equal(await p.locator('#scene').getAttribute('data-bedding'),'false');
  if(key==='robo'){await click(p.getByRole('button',{name:'Laufrad ansehen'}));await dialog().getByText(/Vorhanden: Ø 25 cm/).waitFor();await tap('#close');}
  const entries=key==='robo'?[[0,'Sandbad'],[3,'Zweite Sandschale'],[1,'Mehrkammernhaus'],[2,'Laufrad'],[6,'Verstecke']]:key==='gold'?[[1,'Sandbad'],[4,'Mehrkammernhaus'],[2,'Laufrad'],[3,'Verstecke']]:[[1,'Sandbad'],[4,'Mehrkammernhaus'],[2,'Laufrad'],[3,'Verstecke']];
  const house=key==='robo'?1:4;
  for(const [i,n] of entries){await put(i,n);}
  if(key==='robo'){
   assert.match(await p.locator('#measure').textContent(),/Sand: 2[.]000 cm²/);
   await tap('[data-slot="0"]');await click(dialog().getByRole('button',{name:'Sandbäder im Laden'}));
   await dialog().getByText('Aufgestellt: 2.000 cm² · Spielziel: 2.000 cm²',{exact:true}).waitFor();
   await tap('#close');
  }
  await tap('[data-slot="'+house+'"]');await click(dialog().getByRole('button',{name:'Napf aufs Haus stellen',exact:true}));await dialog().waitFor({state:'hidden'});
  assert.equal(await p.locator('#board .roof-bowl').count(),1);
  await moveOn();await p.getByText('Noch offen: Schwere Einrichtung gesichert.').waitFor();
  for(const [i] of entries){
   if(i===house&&key==='robo'){
    await tap('[data-slot="'+house+'"]');await click(dialog().getByRole('button',{name:'Stütze selber bauen'}));
    await dialog().getByRole('heading',{name:'Werkstatt: Stützen selber bauen'}).waitFor();
    assert.equal(await dialog().getByRole('button',{name:'Selbstbau verwenden'}).isDisabled(),true);
    await click(dialog().getByRole('checkbox'));await click(dialog().getByRole('button',{name:'Selbstbau verwenden'}));await dialog().waitFor({state:'hidden'});
   }else await support(i);
  }
  if(key==='robo'){
   await put(10,'Buddelbox am Glas');await support(10);
   await put(9,'Keramikversteck 2');await support(9);
  }
  if(key==='gold'){
   await put(6,'Keramikplatte');await support(6);
   await put(7,'Schieferplatte');await support(7);
  }
  await p.locator('#side-view').selectOption('front');
  assert.match(await p.locator('#elevation svg').getAttribute('aria-label'),/Vorderansicht.*Stützen/);
  assert.ok(await p.locator('#elevation rect[fill="#8e5e3b"]').count()>=8);
  await p.locator('#side-view').selectOption('back');
  assert.match(await p.locator('#elevation svg').getAttribute('aria-label'),/Rückansicht/);
  await p.locator('#side-view').selectOption('left');assert.match(await p.locator('#elevation svg').getAttribute('aria-label'),/Ansicht von links/);
  await p.locator('#side-view').selectOption('right');assert.match(await p.locator('#elevation svg').getAttribute('aria-label'),/Ansicht von rechts/);
  await tap('#zoom-in');assert.equal(await p.locator('#scene').evaluate(e=>e.style.getPropertyValue('--magnify')),'1.2');
  await tap('#camera-reset');assert.equal(await p.locator('#scene').evaluate(e=>e.style.getPropertyValue('--magnify')),'1');
  await tap('button[data-view="3d"]');
  for(const btn of ['#rotate-right','#rotate-left','#rotate-left','#rotate-left']){
   await tap(btn);await p.waitForTimeout(300);
   const limits=await p.evaluate(()=>{
    const a=document.querySelector('#scene').getBoundingClientRect(),b=document.querySelector('#board').getBoundingClientRect();
    return [b.left-a.left,b.top-a.top,a.right-b.right,a.bottom-b.bottom];
   });
   assert.ok(limits.every(x=>x>=-1),String(limits));
  }
  if(w===320){
    const measured=await p.evaluate(()=>{window.scrollTo(0,0);const a=document.querySelector('.preview').getBoundingClientRect().top;window.scrollTo(0,160);return [a,document.querySelector('.preview').getBoundingClientRect().top];});
    assert.ok(measured[1]<measured[0]-80,String(measured));
    await tap('#zoom-in');
    await tap('#pan-toggle');
    const vp=await p.locator('#scene').boundingBox();
    if(vp&&vp.y>0&&vp.y+vp.height<h){
      const cdps=await context.newCDPSession(p);
      const x=Math.round(vp.x+50),y=Math.round(vp.y+35);
      await cdps.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await cdps.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+33,y:y+11}]});
      await cdps.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      assert.equal(await p.locator('#scene').evaluate(e=>e.style.getPropertyValue('--pan-x')),'33px');
    }
    await tap('#camera-reset');
  }
  if(w===1280&&process.env.PREVIEW)await p.screenshot({path:process.env.PREVIEW});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await p.reload();await p.getByRole('heading',{name:'Richte das leere Gehege ein'}).waitFor();
  assert.equal(await p.locator('#board .roof-bowl').count(),1);
  await moveOn();await p.getByRole('heading',{name:'Fülle die Einstreu ein'}).waitFor();
  await moveOn();await p.getByText('Noch offen: Einstreu bestellt.').waitFor();
  await click(p.getByRole('button',{name:'Einstreu im Laden ansehen'}));await add('bedding-scent');await story().getByText(/unparfümierte/).waitFor();await tap('#andy-next');await story().waitFor({state:'hidden'});
  await add('bedding-safe');await basket();await click(dialog().getByRole('button',{name:'Bestellen'}));await dialog().getByText(/Bestellung angekommen/).waitFor();
  await tap('#close');
  await moveOn();await p.getByText('Noch offen: Einstreu ist verteilt.').waitFor();
  await fill('#depth',15);await tap('#spread');assert.equal(await p.locator('#scene').getAttribute('data-bedding'),'false');
  await fill('#depth',key==='gold'?30:25);await tap('#spread');assert.equal(await p.locator('#scene').getAttribute('data-bedding'),'true');
  await p.locator('#side-view').selectOption('front');assert.match(await p.locator('#elevation svg').getAttribute('aria-label'),/Einstreu eingefüllt/);
  if(w===390)await p.setViewportSize({width:844,height:390});
  await moveOn();await p.getByRole('heading',{name:'Dein Gehege',exact:true}).waitFor();
  assert.equal(await p.locator('#main').isVisible(),false);
  assert.equal(await p.locator('#habitat-scene [data-furniture=house]').count(),1);
  if(key==='robo')assert.equal(await p.locator('#habitat-scene [data-furniture=digbox]').count(),1);
  const scene=p.locator('#habitat-scene'),box=await scene.boundingBox();
  assert.ok(box.width>250&&box.height>120);
  const before=await scene.getAttribute('viewBox');
  await tap('#habitat-turn');assert.notEqual(await scene.getAttribute('viewBox'),before);
  await tap('[data-habitat-view="2d"]');assert.equal(await p.locator('#habitat-turn').isVisible(),false);
  assert.equal(await p.locator('[data-habitat-view="2d"]').getAttribute('aria-pressed'),'true');
  await tap('#habitat-house');
  await p.waitForFunction(()=>document.querySelector('#habitat-scene')?.dataset.behavior==='hidden');
  assert.equal(await p.locator('#habitat-hamster').getAttribute('opacity'),'0');
  await tap('[data-habitat-view="3d"]');
  assert.equal(await p.locator('#habitat-hamster').getAttribute('opacity'),'0');
  await tap('#habitat-house');
  await p.waitForFunction(()=>document.querySelector('#habitat-hamster')?.getAttribute('opacity')==='1');
  if(process.env.HABITAT_SHOTS)await p.screenshot({path:join(process.env.HABITAT_SHOTS,'habitat-'+w+'.png')});
  await p.waitForTimeout(160);await p.reload();await p.getByRole('heading',{name:'Dein Gehege',exact:true}).waitFor();
  assert.equal(await p.locator('#main').isVisible(),false);
  await tap('#habitat-help');await dialog().waitFor();await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'habitat-help');
  if(key==='robo'){
   await tap('#settings');
   await click(p.getByRole('button',{name:'Gehege neu beginnen',exact:true}));
   await dialog().getByRole('heading',{name:'Wirklich neu anfangen?'}).waitFor();
   assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Abbrechen');
   await click(dialog().getByRole('button',{name:'Abbrechen'}));
   await p.getByRole('heading',{name:'Dein Gehege',exact:true}).waitFor();
   await tap('#settings');
   await click(p.getByRole('button',{name:'Gehege neu beginnen',exact:true}));
   await click(dialog().getByRole('button',{name:'Ja, neu anfangen'}));
   await p.getByRole('heading',{name:'Wähle deinen Hamster'}).waitFor();
   await p.waitForTimeout(170);await p.reload();await p.getByRole('heading',{name:'Wähle deinen Hamster'}).waitFor();
  }
  assert.deepEqual(errors,[]);await context.close();console.log(w+'×'+h,key,'passed');
 }

 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
