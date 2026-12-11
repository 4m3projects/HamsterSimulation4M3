(()=>{'use strict';
const H=HamsterHome,S=FourM3Saves,$=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const project='hamster-simulation',game='hamsterheim',url='https://4m3projects.github.io/hamster-simulation/';
const q=new URLSearchParams(location.search),requested=q.get('save');
let id=/^[a-z0-9-]{1,96}$/.test(requested||'')?requested:'aktuelles-gehege';
let s=H.initial(),chosen='house',status='',saveBlocked=false,liveReady=false,queue=Promise.resolve(),dialogFrom=null;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function el(tag,txt,cls){
 const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;
}
function icon(name,color){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 const use=document.createElementNS(svg.namespaceURI,'use');use.setAttribute('href','#'+name);svg.setAttribute('aria-hidden','true');
 if(color)svg.style.color=color;svg.append(use);return svg;
}
function button(txt,action){const b=el('button',txt);b.type='button';b.onclick=action;return b;}
function format(n){return n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:3});}
function persist(){
 const data=H.safe(s);if(!data||!liveReady)return;
 const record={project,game,id,data,updated:Date.now(),finished:false};
 queue=queue.then(()=>S.write(record)).catch(()=>{saveBlocked=true;updateStorageText();});
}
function updateStorageText(){const e=$('#storage');if(e)e.textContent=saveBlocked?'Dieser Browser speichert gerade nicht. Der Entwurf bleibt in diesem Tab.':'Der Spielstand bleibt in diesem Browser, ohne Konto und ohne Übertragung an einen Spielserver.';}
function select(label,values,key){
 const w=el('label',label,'field'),input=el('select');input.id=key;
 for(const [value,name] of values){const o=el('option',name);o.value=value;input.append(o);}
 input.value=s[key];input.onchange=()=>{
  s[key]=typeof s[key]==='number'?Number(input.value):input.value;
  status='';persist();updatePlan();updateChecks();updateButton();
 };w.append(input);return w;
}
function number(label,key,lo,hi){
 const w=el('label',label,'field'),input=el('input');Object.assign(input,{type:'number',id:key,step:'1',min:lo,max:hi,value:s[key],inputMode:'numeric'});
 input.onchange=()=>{s[key]=Number.isFinite(input.valueAsNumber)?clamp(Math.round(input.valueAsNumber),lo,hi):s[key];input.value=s[key];persist();updatePlan();updateChecks();updateButton();};w.append(input);return w;
}
function checkbox(label,key){
 const w=el('label',undefined,'switch'),input=el('input');input.type='checkbox';input.id=key;input.checked=s[key];
 input.onchange=()=>{s[key]=input.checked;persist();updateChecks();updateButton();};w.append(input,el('span',label));return w;
}
function updatePlan(focusSlot){
 $('#scene').dataset.view=s.view;
 all('[data-view]').filter(e=>e.tagName==='BUTTON').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===s.view)));
 const board=$('#board');board.replaceChildren();let sand=s.slots.indexOf('sand');
 H.positions.forEach((name,i)=>{
  const item=s.slots[i],extended=s.sandSize==='zone'&&sand>=0&&i!==sand&&(sand+3)%6===i;
  const b=button('',()=>place(i,true));b.className='slot';b.dataset.slot=i;b.dataset.zone=String(extended||(item==='sand'&&s.sandSize==='zone'));b.dataset.ready=String(s.stage===2&&!s.moved);
  b.disabled=s.stage!==2||s.moved;
  const display=item?H.furniture[item].name:extended?'Sandzone':'';
  b.setAttribute('aria-label',name+(display?', '+display:', frei'));b.title=name+(display?' · '+display:'');
  if(item)b.append(icon(item));else if(!extended)b.append(el('span','+', 'empty'));
  b.append(el('span',display|| (s.stage===2?name:''),'slot-name'));board.append(b);
 });
 if(s.moved){const pet=icon('hamster',H.species[s.species].color);pet.id='resident';board.append(pet);}
 $('#measure').textContent=`${s.length} × ${s.width} × ${s.height} cm · ${format(s.length*s.width/10000)} m²`;
 $('#place-tip').textContent=status||(s.stage===2?`Ausgewählt: ${H.furniture[chosen].name}`:s.moved?'Dein Hamster erkundet sein neues Zuhause.':'Planansicht · Maße in Zentimetern');
 if(Number.isInteger(focusSlot))board.querySelector(`[data-slot="${focusSlot}"]`)?.focus({preventScroll:true});
}
function updateChecks(){
 const out=$('#checks');out.replaceChildren();
 if(s.stage!==1&&s.stage!==2)return;
 const ul=el('ul',undefined,'checklist');ul.setAttribute('aria-label','Prüfliste für den Einzug');
 for(const c of H.checks(s).filter(c=>c.step===s.stage)){
  const li=el('li',undefined,c.ok?'ok':'');const mark=el('span',c.ok?'✓':'○');mark.setAttribute('aria-label',c.ok?'Erfüllt':'Noch offen');
  const t=el('span');t.append(el('b',c.title));if(!c.ok)t.append(el('small',c.tip));li.append(mark,t);ul.append(li);
 }out.append(ul);
}
function updateButton(){
 const b=$('#next');b.textContent=['Weiter','Einrichten','Einziehen','Eingezogen'][s.stage];
 b.disabled=s.stage===3;b.hidden=s.stage===3;b.onclick=next;
}
function guide(){
 const a=H.species[s.species];
 $('#benny').textContent=[
 'Hi, ich bin Andy, der KI-Hamster von 4M3. Such dir eine Hamsterart aus. Dein Hamster bekommt später ein Gehege ganz für sich allein.',
 `Länge mal Breite ergibt die Grundfläche. Für deinen Hamster planen wir im Spiel mindestens ${format(a.area/10000)} m² am Stück. ${a.tip}`,
 H.furniture[chosen].tip,
 'Geschafft! Jetzt kann dein Hamster in Ruhe sein neues Zuhause erkunden. Wenn mal ein echter Hamster einziehen soll, besprich den Plan vorher mit seiner Pflegestelle.'
 ][s.stage];
}
function choose(item){chosen=item;status='';all('[data-item]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.item===item)));guide();updatePlan();}
function place(index,focus){
 if(H.place(s,chosen,index)){
  status=`${H.furniture[chosen].name}: ${H.positions[index].toLowerCase()} platziert.`;persist();
 }else status='Dieser Platz ist belegt. Wähle einen freien Platz oder versetze die Einrichtung zuerst.';
 updatePlan(focus?index:undefined);updateChecks();updateButton();
}
function render(focus=false){
 const work=$('#form'),a=H.species[s.species];work.replaceChildren();
 $('#work-title').textContent=['Wähle deinen Hamster','Plane das Gehege','Richte das Gehege ein','Willkommen zu Hause!'][s.stage];
 all('[data-step]').forEach(b=>{b.disabled=s.moved||Number(b.dataset.step)>s.stage;b.removeAttribute('aria-current');if(Number(b.dataset.step)===s.stage)b.setAttribute('aria-current','step');});
 if(s.stage===0){
  const grid=el('div',undefined,'species');
  for(const [key,value] of Object.entries(H.species)){
   const b=button('',()=>{s.species=key;persist();render();$('#hamster-'+key).focus({preventScroll:true});});
   b.id='hamster-'+key;b.append(icon('hamster',value.color),el('span',value.name));b.setAttribute('aria-pressed',String(s.species===key));grid.append(b);
  }work.append(grid);
 }else if(s.stage===1){
  const row=el('div',undefined,'dim-list');row.append(number('Länge (cm)','length',60,220),number('Breite (cm)','width',35,120),number('Höhe (cm)','height',40,100));
  work.append(row,select('Abdeckung',[['closed','Geschlossener Deckel'],['vented','Gesicherter Gitterdeckel']],'cover'));
  const cover=$('#cover');cover.value=s.vent?'vented':'closed';cover.onchange=()=>{s.vent=cover.value==='vented';persist();updateChecks();};
 }else if(s.stage===2){
  const inv=el('div',undefined,'inventory'),loc=el('div',undefined,'location'),label=el('label','Stellplatz','field');label.htmlFor='placement';
  for(const [key,v] of Object.entries(H.furniture)){const b=button(v.name,()=>choose(key));b.dataset.item=key;b.setAttribute('aria-pressed',String(chosen===key));inv.append(b);}
  const options=el('select');options.id='placement';H.positions.forEach((n,i)=>{const o=el('option',n);o.value=i;options.append(o);});
  label.append(options);loc.append(label,button('Platzieren',()=>place(Number(options.value),false)));
  const controls=el('div',undefined,'setup-options');controls.append(select('Sandbad',[['small','Kleine Schale'],['large','Große Schale (30 × 25 cm)'],['zone','Sandzone (⅓ der Fläche)']],'sandSize'),
  number('Einstreu (cm)','depth',5,55),number('Rad Ø (cm)','diameter',18,36));
  const clear=button('Ausgewähltes entfernen',()=>{const i=s.slots.indexOf(chosen);if(i<0){status='Dieses Zubehör steht noch nicht im Gehege.';}else{s.slots[i]=null;status=H.furniture[chosen].name+' entfernt.';persist();}updatePlan();updateChecks();});
  work.append(inv,loc,controls,checkbox('Schwere Teile auf sichere Stelzen stellen','stands'),clear);
 }else{
  const result=el('div',undefined,'result');result.append(el('p',a.name+' ist eingezogen.'),el('p','Kapitel 1 ist abgeschlossen. Füttern, Wasser wechseln und die tägliche Pflege folgen in einer späteren Version.'));work.append(result);
 }
 if(s.stage<3){
  const c=button(['Gehege planen','Zur Einrichtung','Hamster einziehen lassen'][s.stage],next);c.className='view-plan';work.append(c);
 }
 guide();updatePlan();updateChecks();updateButton();
 if(focus){const title=$('#work-title');title.focus({preventScroll:true});if(s.stage>0&&innerWidth<730)title.scrollIntoView({block:'nearest'});}
}
function go(n){s.stage=n;status='';persist();render(true);}
function next(){
 if(!liveReady||s.moved)return;
 if(s.stage===0)return go(1);
 const pending=H.checks(s).filter(c=>c.step<=s.stage&&!c.ok);
 if(pending.length){
  const first=pending[0];if(first.step<s.stage)go(first.step);
  status='Noch offen: '+first.title+'.';updatePlan();$('#checks').setAttribute('tabindex','-1');$('#checks').focus({preventScroll:true});$('#checks').scrollIntoView({block:'nearest'});return;
 }
 if(s.stage===1)go(2);else{s.moved=true;go(3);}
}
function openDialog(title,...parts){dialogFrom=document.activeElement;$('#dialog-title').textContent=title;$('#dialog-content').replaceChildren(...parts);$('#dialog').showModal();$('#close').focus();}
$('#close').onclick=()=>$('#dialog').close();
$('#dialog').addEventListener('close',()=>dialogFrom?.focus({preventScroll:true}));
$('#help').onclick=()=>{
 const description=[
 'Wähle einen Dsungaren, einen Roborowski oder einen Goldhamster. Tippe auf „Weiter“, dann legst du die Größe des Geheges fest.',
 'Trage Länge, Breite und Höhe innen in Zentimetern ein. Beispiel für einen Zwerghamster: 120 × 50 × 50 cm. Wähle den belüfteten Gitterdeckel und tippe „Einrichten“. Für einen Goldhamster passt zum Beispiel 160 × 65 × 60 cm.',
 'Wähle Zubehör und tippe auf einen Stellplatz im Plan, oder benutze „Stellplatz“ und „Platzieren“. Die Sandzone für Roborowskis belegt eine ganze Spalte. Stell die schweren Teile auf sichere Stelzen. Arbeite die Prüfliste ab und tippe auf „Einziehen“.',
 'Du hast das Gehege eingerichtet. Dein Hamster ist eingezogen. Die tägliche Pflege kommt später.'
 ][s.stage];openDialog('Hilfe',el('p',description),el('p','Mit „2D“ und „3D“ wechselst du die Sicht auf denselben Plan. Die Maße und Gegenstände bleiben erhalten.'));
};
$('#settings').onclick=()=>{
 const storage=el('p');storage.id='storage';
 const reset=button('Gehege neu beginnen',()=>{
  const question=el('p','Dein aktuelles Gehege wird durch einen leeren Plan ersetzt. Andere 4M3-Spielstände bleiben unberührt.');
  $('#dialog-content').replaceChildren(question,button('Neuen Plan beginnen',()=>{s=H.initial();chosen='house';status='';persist();$('#dialog').close();render(true);}),button('Abbrechen',()=>$('#dialog').close()));
 });
 const profile=el('a','Gemeinsames 4M3-Spielerprofil');profile.href='https://4m3projects.github.io/infos/projekte/spiele/#spielerprofil';profile.target='_blank';profile.rel='noopener';const p=el('p');p.append(profile);
 openDialog('Einstellungen',storage,p,reset);updateStorageText();
};
$('#share').onclick=async()=>{
 if(navigator.share){try{await navigator.share({title:'Hamsterheim 4M3',url});return;}catch(e){if(e.name==='AbortError')return;}}
 const input=el('input');input.readOnly=true;input.value=url;input.setAttribute('aria-label','Öffentliche Spieladresse');input.style.cssText='max-width:100%;width:100%;min-height:44px;';
 openDialog('Spiel teilen',el('p','Der Link enthält keinen Spielstand.'),input,button('Link kopieren',async()=>{try{await navigator.clipboard.writeText(url);input.select();}catch{input.focus();input.select();}}));
};
const full=$('#fullscreen');
if(!document.documentElement.requestFullscreen)full.hidden=true;
full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}};
document.addEventListener('fullscreenchange',()=>full.setAttribute('aria-label',document.fullscreenElement?'Vollbild beenden':'Vollbild'));
all('button[data-view]').forEach(b=>b.onclick=()=>{s.view=b.dataset.view;persist();updatePlan();});
all('[data-step]').forEach(b=>b.onclick=()=>go(Number(b.dataset.step)));
if(document.documentElement.hasAttribute('data-offline'))$('#download').hidden=true;
(async()=>{
 try{const row=await S.read(project,game,id);if(row){const data=H.safe(row.data);if(data)s=data;else {saveBlocked=true;id=S.randomId();}}else if(id!=='aktuelles-gehege'){id='aktuelles-gehege';const fallback=await S.read(project,game,id);if(fallback)s=H.safe(fallback.data)||s;}}catch{saveBlocked=true;}
 liveReady=true;render();if(q.has('hilfe'))$('#help').click();
})();
})();
