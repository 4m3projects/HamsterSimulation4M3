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
  if(key==='robo'){
   await click(p.getByRole('button',{name:'Gehege im Laden ansehen'}));await dialog().getByRole('heading',{name:'Hamsterladen'}).waitFor();
   await click(dialog().getByRole('button',{name:'Kompakt im Spiel kaufen'}));
   await dialog().getByText(/Andy: Nein, das ist/).waitFor();assert.equal(await p.locator('#length').inputValue(),'100');
   await click(dialog().getByRole('button',{name:'Zwergenheim im Spiel kaufen'}));
   await dialog().getByText(/120 × 50 × 50 cm passen/).waitFor();
   await tap('#close');assert.equal(await p.locator('#length').inputValue(),'120');assert.equal(await p.locator('#cover').inputValue(),'vented');
  }else{await tap('#preset');await p.locator('#cover').selectOption('vented');}
  await moveOn();
  await p.getByRole('heading',{name:'Richte das leere Gehege ein'}).waitFor();
  assert.equal(await p.locator('[data-slot]').count(),12);
  assert.equal(await p.locator('#depth').count(),0);
  assert.equal(await p.locator('#scene').getAttribute('data-bedding'),'false');
  const expected=key==='gold'?30:key==='robo'?25:27;
  if(key==='robo'){
   await click(p.getByRole('button',{name:'Laufrad einstellen'}));await dialog().getByText(/mindestens 25 cm/).waitFor();
   await click(dialog().getByRole('button',{name:'Passende Größe: 25 cm wählen'}));
   assert.equal(await dialog().locator('#item-diameter').inputValue(),'25');await tap('#close');
   assert.equal(await p.locator('#diameter').inputValue(),'25');
   await click(p.getByRole('button',{name:'Zubehörladen'}));
   await click(dialog().getByRole('button',{name:'Haselnusszweig in den Vorrat'}));
   assert.equal(await dialog().getByRole('button',{name:'Haselnusszweig in den Vorrat'}).isDisabled(),true);
   await tap('#close');await p.getByText('1 im Vorrat',{exact:true}).waitFor();
  }else await fill('#diameter',expected);
  await p.locator('#sandSize').selectOption(key==='robo'?'zone':'large');
  const entries=key==='robo'?[[0,'Sandbad'],[4,'Mehrkammernhaus'],[5,'Laufrad'],[6,'Verstecke']]:[[1,'Sandbad'],[4,'Mehrkammernhaus'],[2,'Laufrad'],[3,'Verstecke']];
  for(const [i,n] of entries){await put(i,n);}
  await tap('[data-slot="4"]');await click(dialog().getByRole('button',{name:'Napf aufs Haus stellen',exact:true}));await dialog().waitFor({state:'hidden'});
  assert.equal(await p.locator('#board .roof-bowl').count(),1);
  await moveOn();await p.getByText('Noch offen: Schwere Einrichtung gesichert.').waitFor();
  for(const [i] of entries){
   if(i===4&&key==='robo'){
    await tap('[data-slot="4"]');await click(dialog().getByRole('button',{name:'Stütze selber bauen'}));
    await dialog().getByRole('heading',{name:'Werkstatt: Stützen selber bauen'}).waitFor();
    assert.equal(await dialog().getByRole('button',{name:'Selbstbau verwenden'}).isDisabled(),true);
    await click(dialog().getByRole('checkbox'));await click(dialog().getByRole('button',{name:'Selbstbau verwenden'}));await dialog().waitFor({state:'hidden'});
   }else await support(i);
  }
  if(key==='robo'){
   await put(9,'Buddelbox am Glas');await support(9);
   await put(10,'Korkgang mit Höhle');await support(10);
   await put(7,'Keramikversteck 2');await support(7);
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
  await moveOn();await p.getByText('Noch offen: Einstreu ist verteilt.').waitFor();
  await fill('#depth',15);await tap('#spread');assert.equal(await p.locator('#scene').getAttribute('data-bedding'),'false');
  await fill('#depth',key==='gold'?30:25);await tap('#spread');assert.equal(await p.locator('#scene').getAttribute('data-bedding'),'true');
  await p.locator('#side-view').selectOption('front');assert.match(await p.locator('#elevation svg').getAttribute('aria-label'),/Einstreu eingefüllt/);
  if(w===390)await p.setViewportSize({width:844,height:390});
  await moveOn();await p.getByRole('heading',{name:'Willkommen zu Hause!'}).waitFor();
  if(key==='robo')assert.equal(await p.locator('#elevation .digging').count(),1);
  await p.waitForTimeout(160);await p.reload();await p.getByRole('heading',{name:'Willkommen zu Hause!'}).waitFor();
  await tap('#help');await dialog().waitFor();await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'help');
  if(key==='robo'){
   await click(p.getByRole('button',{name:'Neu anfangen',exact:true}));
   await dialog().getByRole('heading',{name:'Wirklich neu anfangen?'}).waitFor();
   assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Abbrechen');
   await click(dialog().getByRole('button',{name:'Abbrechen'}));
   await p.getByRole('heading',{name:'Willkommen zu Hause!'}).waitFor();
   await click(p.getByRole('button',{name:'Neu anfangen',exact:true}));
   await click(dialog().getByRole('button',{name:'Ja, neu anfangen'}));
   await p.getByRole('heading',{name:'Wähle deinen Hamster'}).waitFor();
   await p.waitForTimeout(170);await p.reload();await p.getByRole('heading',{name:'Wähle deinen Hamster'}).waitFor();
  }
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
