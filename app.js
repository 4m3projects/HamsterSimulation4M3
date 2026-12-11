(()=>{'use strict';
const H=HamsterHome,S=FourM3Saves,$=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const project='hamster-simulation',game='hamsterheim',url='https://4m3projects.github.io/hamster-simulation/';
const q=new URLSearchParams(location.search),requested=q.get('save');
let id=/^[a-z0-9-]{1,96}$/.test(requested||'')?requested:'aktuelles-gehege';
let angle=-9,pan=0,drag=null,restoreSlot=null;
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
  s[key]=typeof s[key]==='number'?Number(input.value):input.value;s.bedding=false;
  status='';persist();updatePlan();updateChecks();updateButton();
 };w.append(input);return w;
}
function number(label,key,lo,hi){
 const w=el('label',label,'field'),input=el('input');Object.assign(input,{type:'number',id:key,step:'1',min:lo,max:hi,value:s[key],inputMode:'numeric'});
 input.onchange=()=>{const value=Number.isFinite(input.valueAsNumber)?clamp(Math.round(input.valueAsNumber),lo,hi):s[key];if(value!==s[key])s.bedding=false;s[key]=value;input.value=s[key];persist();updatePlan();updateChecks();updateButton();};w.append(input);return w;
}
function camera(){
 const board=$('#board'),scene=$('#scene');board.style.setProperty('--yaw',angle+'deg');board.style.setProperty('--pan',pan+'px');
 if(s.view==='3d'){
  const rad=Math.abs(angle)*Math.PI/180,w=board.offsetWidth,h=board.offsetHeight;
  const rotatedW=Math.cos(rad)*w+Math.sin(rad)*h,rotatedH=Math.sin(rad)*w+Math.cos(rad)*h;
  const zoom=Math.min(.83,(scene.clientWidth-32)/(rotatedW*1.10||1),(scene.clientHeight-21)/(rotatedH*.83*1.10||1));
  board.style.setProperty('--zoom',Math.max(.26,zoom));
 }
}
function svgEl(tag,attrs={},txt){
 const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
 Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(txt)e.textContent=txt;return e;
}
function elevation(){
 const area=$('#elevation');area.replaceChildren();if(area.hidden)return;
 const back=s.view==='back',floor=164,scale=105/s.height,bed=s.bedding?Math.round(s.depth*scale):0;
 const svg=svgEl('svg',{viewBox:'0 0 480 193',role:'img','aria-label':(back?'Rückansicht':'Vorderansicht')+(bed?', Einstreu eingefüllt':', Stützen auf leerem Boden')});
 const rect=(x,y,w,h,fill,extra={})=>svgEl('rect',{x,y,width:w,height:h,fill,...extra});
 svg.append(rect(25,34,430,132,'#ecf8ed',{rx:7,stroke:'#6f9a81','stroke-width':3}),rect(24,164,432,8,'#875d42',{rx:3}),rect(30,36,420,9,s.vent?'#769f84':'#b18860',{opacity:.6}));
 if(bed)svg.append(rect(28,floor-bed,424,bed,'#d9b786',{opacity:.42}));
 const pins=s.slots.flatMap((item,i)=>item?[{item,i}]:[]).sort((a,b)=>back?a.i-b.i:b.i-a.i);
 for(const {item,i} of pins){
  const area=H.footprint(s,item,i)||[i],wide=new Set(area.map(k=>k%4)).size;
  const slotPos=(i%4+(wide-1)/2+0.5)/4, d=Math.floor(i/4);
  const x=27+426*(back?1-slotPos:slotPos)+(back?-1:1)*(d-1)*7;
  const supported=s.supports.includes(item);
  const under=['house','cork'].includes(item),height=supported?Math.round((item==='wheel'?9:under?20:25)*scale):0;
  const y=floor-height,groundBed=bed&&!['wheel','sand'].includes(item),surface=groundBed?floor-bed+2:floor;
  const width=item==='water'?28:item==='wheel'?56:item==='sand'?Math.min(103*wide,210):under?66:46;
  const zh=item==='wheel'?Math.max(41,s.diameter*scale):under?45:item==='water'?24:36;
  if(supported){
   const foot=bed&&groundBed?Math.min(y+7,surface+3):floor;
   if(foot>y)svg.append(rect(x-width*.28,y,5,foot-y,'#8e5e3b'),rect(x+width*.28-5,y,5,foot-y,'#8e5e3b'));
   if(!bed||!groundBed||y<surface)svg.append(rect(x-width*.4,y-2,width*.8,4,'#a77449',{rx:1}));
  }
  const buried=groundBed&&under;
  const use=svgEl('use',{href:'#'+H.furniture[item].icon,x:x-width/2,y:(buried?surface+8:y)-zh*.88,width,height:zh});
  svg.append(use);
  if(buried){svg.append(svgEl('path',{d:`M${x-width*.34} ${surface+2}q7 -10 14 0v7h-14z`,fill:'#573c2b'}));}
  if(item==='digbox'&&s.moved&&!back){
   const g=svgEl('g',{class:'digging',transform:`translate(${x} ${y-11})`});
   g.append(svgEl('ellipse',{cx:-5,cy:1,rx:11,ry:7,fill:H.species[s.species].color}),svgEl('circle',{cx:3,cy:-4,r:4,fill:H.species[s.species].color}),svgEl('circle',{cx:6,cy:-1,r:1.6,fill:'#2b2620'}));
   for(const [x1,y1] of [[10,-3],[13,-7],[16,-4]])g.append(svgEl('circle',{cx:x1,cy:y1,r:1.8,class:'corn-grain',fill:'#e8c373'}));
   svg.append(g);
  }
  if(item==='house'&&s.waterOnHouse)svg.append(svgEl('use',{href:'#water',x:x-15,y:(buried?surface:y)-41,width:30,height:23}));
 }
 svg.append(svgEl('text',{x:34,y:54,'font-size':11,fill:'#14452f','font-family':'system-ui','font-weight':700},back?'HINTEN':'VORNE'));
 if(bed)svg.append(svgEl('text',{x:34,y:156,'font-size':11,fill:'#423526','font-family':'system-ui','font-weight':700},s.depth+' cm Einstreu'));
 area.append(svg);
}
function updatePlan(focusSlot){
 const scene=$('#scene');scene.dataset.view=s.view;scene.dataset.bedding=String(s.bedding);scene.dataset.vent=String(s.vent);
 $('#camera').hidden=s.view!=='3d';
 all('button[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===s.view)));
 const board=$('#board');board.hidden=['front','back'].includes(s.view);$('#elevation').hidden=!board.hidden;
 board.dataset.bedding=String(s.bedding);board.style.setProperty('--fill',Math.min(100,s.depth*2)+'%');board.replaceChildren();camera();
 const {cells}=H.layout(s);
 H.positions.forEach((name,i)=>{
  const o=cells[i],item=o?.item,root=o?.i===i,zone=item==='sand'&&s.sandSize==='zone';
  const b=button('',()=>slotDialog(i));b.className='slot';b.dataset.slot=i;b.dataset.zone=String(zone);b.dataset.occupied=String(Boolean(item));b.dataset.itemKind=item||'';b.dataset.ready=String(s.stage===2&&!s.moved);b.dataset.supported=String(root&&s.supports.includes(item));
  b.disabled=s.stage!==2||s.moved;
  const mention=item?H.furniture[item].name:'frei';const display=item?(root?(zone?'Sandzone':H.furniture[item].name):''):'';
  b.setAttribute('aria-label',name+', '+mention+(root&&item==='house'&&s.waterOnHouse?', Wassernapf auf dem Dach':''));b.title=name+' · '+mention;
  if(root&&item){
   const group=el('span',undefined,'piece');group.append(icon(H.furniture[item].icon));
   if(item==='house'&&s.waterOnHouse){const bowl=icon('water');bowl.classList.add('roof-bowl');group.append(bowl);}
   if(s.supports.includes(item)&&!s.bedding)group.append(el('span',undefined,'stilts'));
   b.append(group);
  }else if(!item&&s.stage===2)b.append(el('span','+','empty'));
  if(display)b.append(el('span',display,'slot-name'));board.append(b);
 });
 if(s.moved){const pet=icon('hamster',H.species[s.species].color);pet.id='resident';board.append(pet);}
 $('#measure').textContent=`${s.length} × ${s.width} × ${s.height} cm · ${format(s.length*s.width/10000)} m²`;
 $('#place-tip').textContent=status||(s.bedding?s.depth+' cm Einstreu im Buddelbereich':s.stage===2?(board.hidden?'Zum Platzieren: 2D oder 3D wählen.':'Leerer Boden · Platz antippen und Zubehör wählen.'):'Innenmaße in Zentimetern');
 elevation();
 if(Number.isInteger(focusSlot))board.querySelector(`[data-slot="${focusSlot}"]`)?.focus({preventScroll:true});
}
function updateChecks(){
 const out=$('#checks');out.replaceChildren();
 if(s.stage<1||s.stage>3)return;
 const ul=el('ul',undefined,'checklist');ul.setAttribute('aria-label','Prüfliste für den Einzug');
 for(const c of H.checks(s).filter(c=>c.step===s.stage)){
  const li=el('li',undefined,c.ok?'ok':'');const mark=el('span',c.ok?'✓':'○');mark.setAttribute('aria-label',c.ok?'Erfüllt':'Noch offen');
  const t=el('span');t.append(el('b',c.title));if(!c.ok)t.append(el('small',c.tip));li.append(mark,t);ul.append(li);
 }out.append(ul);
}
function updateButton(){
 const b=$('#next');b.textContent=['Weiter','Einrichten','Einstreuen','Einziehen','Eingezogen'][s.stage];
 b.disabled=s.stage===4;b.hidden=s.stage===4;b.onclick=next;
}
function guide(){
 const a=H.species[s.species];
 $('#benny').textContent=[
 'Hi, ich bin Andy, der KI-Hamster von 4M3. Such dir eine Hamsterart aus. Dein Hamster bekommt später ein Gehege ganz für sich allein.',
 `Länge mal Breite ergibt die Grundfläche. Für deinen Hamster planen wir im Spiel mindestens ${format(a.area/10000)} m² am Stück. ${a.tip}`,
 'Noch keine Einstreu! Plane erst die Plätze. Haus, Rad, Sandbad und schwere Verstecke stehen auf sicheren Stützen. So sackt nichts ab, wenn dein Hamster darunter buddelt.',
 'Jetzt kommt die Einstreu um die Stützen herum. Das Mehrkammernhaus liegt darunter: Lass den Eingang frei und mach das Dach erreichbar. Die Rad- und Sandzone bleiben frei.',
 'Geschafft! Jetzt kann dein Hamster in Ruhe sein neues Zuhause erkunden. Wenn mal ein echter Hamster einziehen soll, besprich den Plan vorher mit seiner Pflegestelle.'
 ][s.stage];
}
function choose(item){chosen=item;status='';all('button[data-item]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.item===item)));$('#item-tip').textContent=H.furniture[item].tip;updatePlan();}
function refresh(){persist();updatePlan();updateChecks();updateButton();refreshTools();}
function refreshTools(){
 const b=$('#set-support');if(b){const placed=s.slots.includes(chosen);b.disabled=!placed||!H.heavy.includes(chosen)||s.supports.includes(chosen);b.textContent=s.supports.includes(chosen)?'Stützen stehen':'Auf Stützen stellen';}
 const roof=$('#set-roof');if(roof){roof.disabled=!s.slots.includes('house')||s.waterOnHouse;roof.textContent=s.waterOnHouse?'Napf steht auf dem Haus':'Napf aufs Haus stellen';}
}
function slotDialog(i){
 if(s.stage!==2||s.moved)return;
 const o=H.layout(s).cells[i],controls=el('div',undefined,'slot-menu');
 const act=(txt,fn)=>button(txt,()=>{
  fn();restoreSlot=i;$('#dialog').close();refresh();
 });
 if(o){
  const key=o.item;
  controls.append(el('p',H.furniture[key].tip));
  if(H.heavy.includes(key)&&!s.supports.includes(key))controls.append(act('Auf Stützen stellen',()=>{H.support(s,key);status='Stützen gesetzt: '+H.furniture[key].name+'.';}));
  if(key==='house'&&!s.waterOnHouse)controls.append(act('Napf aufs Haus stellen',()=>{H.onRoof(s);status='Der Napf steht jetzt auf dem Mehrkammernhaus.';}));
  if(key==='house'&&s.waterOnHouse)controls.append(act('Napf vom Dach nehmen',()=>{H.remove(s,'water');status='Wassernapf entfernt.';}));
  controls.append(act('Anderswo hinstellen',()=>{choose(key);status='Wähle einen neuen freien Platz für '+H.furniture[key].name+'.';}),act('Entfernen',()=>{H.remove(s,key);status=H.furniture[key].name+' entfernt.';}));
 }else{
  controls.append(el('p','Große Gegenstände brauchen mehrere freie Felder. Wähle, was hier stehen soll.'));
  for(const [key,f] of Object.entries(H.furniture).sort(([a],[b])=>Number(b===chosen)-Number(a===chosen))){
   const trial={...s,slots:[...s.slots]};
   const b=act(f.name,()=>{choose(key);place(i,false);});b.disabled=!H.place(trial,key,i);controls.append(b);
  }
 }
 openDialog(o?H.furniture[o.item].name:H.positions[i],controls);
}
function place(index,focus){
 if(H.place(s,chosen,index)){
  status=`${H.furniture[chosen].name}: ${H.positions[index].toLowerCase()} platziert.`;persist();
 }else status='Das passt hier nicht. Größere Dinge brauchen mehrere freie Felder.';
 updatePlan(focus?index:undefined);updateChecks();updateButton();refreshTools();
}
function render(focus=false){
 const work=$('#form'),a=H.species[s.species];work.replaceChildren();document.body.dataset.stage=s.stage;
 $('#work-title').textContent=['Wähle deinen Hamster','Plane das Gehege','Richte das leere Gehege ein','Fülle die Einstreu ein','Willkommen zu Hause!'][s.stage];
 all('[data-step]').forEach(b=>{b.disabled=s.moved||Number(b.dataset.step)>s.stage;b.removeAttribute('aria-current');if(Number(b.dataset.step)===s.stage)b.setAttribute('aria-current','step');});
 if(s.stage===0){
  const grid=el('div',undefined,'species');
  for(const [key,value] of Object.entries(H.species)){
   const b=button('',()=>{if(s.species!==key){s.species=key;H.applyPreset(s);s.depth=H.species[key].depth;s.bedding=false;}persist();render();$('#hamster-'+key).focus({preventScroll:true});});
   b.id='hamster-'+key;b.append(icon('hamster',value.color),el('span',value.name));b.setAttribute('aria-pressed',String(s.species===key));grid.append(b);
  }work.append(grid);
 }else if(s.stage===1){
  const row=el('div',undefined,'dim-list');row.append(number('Länge (cm)','length',60,220),number('Breite (cm)','width',35,120),number('Höhe (cm)','height',40,100));
  const preset=button('Vorschlag: '+a.preset.join(' × ')+' cm',()=>{H.applyPreset(s);s.bedding=false;persist();render();$('#preset').focus({preventScroll:true});});preset.id='preset';
  work.append(preset,row,select('Abdeckung',[['closed','Geschlossener Deckel'],['vented','Gesicherter Gitterdeckel']],'cover'));
  const cover=$('#cover');cover.value=s.vent?'vented':'closed';cover.onchange=()=>{s.vent=cover.value==='vented';persist();updatePlan();updateChecks();};
 }else if(s.stage===2){
  const inv=el('div',undefined,'inventory'),loc=el('div',undefined,'location'),label=el('label','Stellplatz','field');label.htmlFor='placement';
  for(const [key,v] of Object.entries(H.furniture)){const b=button(v.name,()=>{choose(key);refreshTools();});b.dataset.item=key;b.setAttribute('aria-pressed',String(chosen===key));inv.append(b);}
  const tip=el('p',H.furniture[chosen].tip,'compact');tip.id='item-tip';
  const cabinet=el('details',undefined,'catalog');cabinet.append(el('summary','Zubehörliste und Platzwahl'),inv,tip,loc);
  const options=el('select');options.id='placement';H.positions.forEach((n,i)=>{const o=el('option',n);o.value=i;options.append(o);});
  label.append(options);loc.append(label,button('Platzieren',()=>place(Number(options.value),false)));
  const controls=el('div',undefined,'setup-options');controls.append(select('Sandbad',[['small','Kleine Schale'],['large','Große Schale (30 × 25 cm)'],['zone','Sandzone (⅓ der Fläche)']],'sandSize'),
  number('Rad Ø (cm)','diameter',18,36));
  const actions=el('div',undefined,'tool-actions');
  const supports=button('Auf Stützen stellen',()=>{if(H.support(s,chosen)){status='Stützen gesetzt: '+H.furniture[chosen].name+'.';refresh();}});supports.id='set-support';
  const roof=button('Napf aufs Haus stellen',()=>{if(H.onRoof(s)){status='Der Napf steht jetzt auf dem Mehrkammernhaus.';refresh();}});roof.id='set-roof';
  const clear=button('Entfernen',()=>{status=H.remove(s,chosen)?H.furniture[chosen].name+' entfernt.':'Dieses Zubehör steht noch nicht im Gehege.';refresh();});
  actions.append(supports,roof,clear);cabinet.append(actions);
  work.append(el('p','Tippe auf einen Platz im Plan. Du kannst Gegenstände dort auch verschieben oder auf Stützen setzen.','compact'),controls,cabinet);
 }else if(s.stage===3){
  const depth=number('Einstreu im Buddelbereich (cm)','depth',5,55);
  const spread=button('Einstreu verteilen',()=>{
   status=H.spread(s)?'Einstreu verteilt. Der Hauseingang bleibt frei.':'Prüfe zuerst die Streutiefe und ob die Einrichtung sicher steht.';
   refresh();
  });spread.id='spread';
  work.append(depth,spread,el('p','Tiefe Einstreu hält Gänge stabil. Das eingegrabene Mehrkammernhaus bleibt über den Eingang erreichbar.','compact'));
 }else{
  const result=el('div',undefined,'result');result.append(el('p',a.name+' ist eingezogen.'),el('p','Kapitel 1 ist abgeschlossen. Füttern, Wasser wechseln und die tägliche Pflege folgen in einer späteren Version.'));work.append(result);
 }
 if(s.stage<4){
  const c=button(['Gehege planen','Zur Einrichtung','Weiter zur Einstreu','Hamster einziehen lassen'][s.stage],next);c.className='view-plan';work.append(c);
 }
 guide();updatePlan();updateChecks();updateButton();refreshTools();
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
 if(s.stage<3)go(s.stage+1);else{s.moved=true;go(4);}
}
function openDialog(title,...parts){dialogFrom=document.activeElement;$('#dialog-title').textContent=title;$('#dialog-content').replaceChildren(...parts);$('#dialog').showModal();$('#close').focus();}
$('#close').onclick=()=>$('#dialog').close();
$('#dialog').addEventListener('close',()=>{if(restoreSlot!==null){const i=restoreSlot;restoreSlot=null;$('#board').querySelector(`[data-slot="${i}"]`)?.focus({preventScroll:true});}else dialogFrom?.focus({preventScroll:true});});
$('#help').onclick=()=>{
 const description=[
 'Wähle einen Dsungaren, einen Roborowski oder einen Goldhamster. Tippe auf „Weiter“, dann legst du die Größe des Geheges fest.',
 'Übernimm Andys Vorschlag oder trage die Innenmaße in Zentimetern ein. 120 × 50 × 50 cm passen für den Zwerghamster, 160 × 65 × 60 cm zum großzügigen Lernziel für Goldhamster. Wähle einen belüfteten, gesicherten Deckel.',
 'Tippe auf ein freies Feld und wähle Zubehör. Größere Dinge belegen mehrere Felder. Tippe auf ein schweres Teil und wähle „Auf Stützen stellen“. In „Vorne“ oder „Hinten“ siehst du die Stützen auf dem Boden.',
 'Erst jetzt verteilst du die Einstreu. Stelle die Tiefe ein, tippe „Einstreu verteilen“ und schau in der Seitenansicht nach. Wenn alle Häkchen da sind, kann dein Hamster einziehen.',
 'Du hast das Gehege eingerichtet. Dein Hamster ist eingezogen. Die tägliche Pflege kommt später.'
 ][s.stage];const sources=document.querySelector('.info details').cloneNode(true);
 openDialog('Hilfe',el('p',description),el('p','Mit „2D“, „3D“, „Vorne“ und „Hinten“ wechselst du die Sicht. In 3D kannst du mit den Pfeilen drehen oder am Rand ziehen. „Mitte“ setzt die Kamera zurück.'),sources);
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
$('#rotate-left').onclick=()=>{angle=clamp(angle-9,-27,27);camera();};
$('#rotate-right').onclick=()=>{angle=clamp(angle+9,-27,27);camera();};
$('#camera-reset').onclick=()=>{angle=-9;pan=0;camera();};
if(typeof ResizeObserver==='function')new ResizeObserver(camera).observe($('#scene'));else window.addEventListener('resize',camera);
$('#scene').addEventListener('pointerdown',e=>{if(s.view!=='3d'||e.target.closest('button'))return;drag={id:e.pointerId,x:e.clientX,angle,pan};e.currentTarget.setPointerCapture(e.pointerId);});
$('#scene').addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const dx=e.clientX-drag.x;angle=clamp(drag.angle+dx*.17,-27,27);pan=clamp(drag.pan+dx*.045,-9,9);camera();});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('#scene').addEventListener(event,()=>drag=null);
all('[data-step]').forEach(b=>b.onclick=()=>go(Number(b.dataset.step)));
if(document.documentElement.hasAttribute('data-offline'))$('#download').hidden=true;
(async()=>{
 try{const row=await S.read(project,game,id);if(row){const data=H.safe(row.data);if(data)s=data;else {saveBlocked=true;id=S.randomId();}}else if(id!=='aktuelles-gehege'){id='aktuelles-gehege';const fallback=await S.read(project,game,id);if(fallback)s=H.safe(fallback.data)||s;}}catch{saveBlocked=true;}
 liveReady=true;render();if(q.has('hilfe'))$('#help').click();
})();
})();
