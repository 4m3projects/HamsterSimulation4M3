(()=>{'use strict';
const H=HamsterHome,S=FourM3Saves,$=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const project='hamster-simulation',game='hamsterheim',url='https://4m3projects.github.io/hamster-simulation/';
const q=new URLSearchParams(location.search),requested=q.get('save');
let id=/^[a-z0-9-]{1,96}$/.test(requested||'')?requested:'aktuelles-gehege';
let angle=-9,panX=0,panY=0,magnify=1,panning=false,drag=null,restoreSlot=null,aim=null;
const sideNames={front:'Vorne',back:'Hinten',left:'Links',right:'Rechts'};
let s=H.initial(),chosen='house',status='',saveBlocked=false,liveReady=false,queue=Promise.resolve(),dialogFrom=null;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const stickerHome='https://4m3projects.github.io/sticker4m3/stickers/andy/animated/';
const stillAndy=new URL('assets/andy.webp',location.href).href;
// Sticker4M3-Katalog: Winken (06), Einkaufen (49), Ablehnung (12), Nachdenken (04).
// Nur die gerade sichtbare Pose laden; Sticker4M3 bleibt die einzige Quelle der Animationen.
const andyPoses={welcome:'06',shop:'49',warning:'12',explain:'04'};
const reducedAndy=matchMedia('(prefers-reduced-motion: reduce)');
let andyLines=[],andyStep=0,andyFrom=null,andyAfter=null,andyReading=false,andySpeech=null,andyMotion=true;
function introSeen(){
 try{return localStorage.getItem('4m3-hamsterheim-andy-intro-v1')==='1';}catch{return false;}
}
function stopAndyVoice(){
 if(andySpeech){andySpeech=null;window.speechSynthesis?.cancel();}
}
function readAndy(){
 const speak=window.speechSynthesis,Voice=window.SpeechSynthesisUtterance;
 const voice=speak?.getVoices?.().find(v=>v.localService&&/^de(?:[-_]|$)/i.test(v.lang));
 const note=$('#andy-voice-status');
 if(!voice||!Voice){
  note.textContent='Auf diesem Gerät ist keine lokale deutsche Vorlesestimme verfügbar.';
  return false;
 }
 stopAndyVoice();
 const line=andyLines[andyStep],phrase=new Voice(line.title+'. '+line.text);phrase.voice=voice;phrase.lang=voice.lang;phrase.rate=.93;
 andySpeech=phrase;
 phrase.onend=()=>{if(andySpeech===phrase)andySpeech=null;};
 phrase.onerror=()=>{if(andySpeech===phrase){andySpeech=null;andyReading=false;$('#andy-read').setAttribute('aria-pressed','false');note.textContent='Das Vorlesen hat auf diesem Gerät nicht geklappt.';}};
 try{speak.speak(phrase);}catch{andySpeech=null;note.textContent='Das Vorlesen ist in diesem Browser nicht verfügbar.';return false;}
 note.textContent='';return true;
}
function drawAndy(){
 const line=andyLines[andyStep];
 $('.andy-scene').dataset.pose=line.pose;
 $('#andy-scene-title').textContent=line.title;$('#andy-scene-text').textContent=line.text;
 $('#andy-scene-count').textContent=andyLines.length>1?`${andyStep+1} von ${andyLines.length}`:'';
 $('#andy-pose-mark').textContent=line.pose==='warning'?'!':line.pose==='explain'?'i':'';
 $('#andy-next').textContent='Weiter';
 $('#andy-stickers').hidden=!['welcome','shop'].includes(line.pose);
 showAndyPortrait();
 if(andyReading&&!readAndy()){andyReading=false;$('#andy-read').setAttribute('aria-pressed','false');}
}
function showAndyPortrait(){
 const pose=andyPoses[andyLines[andyStep]?.pose],p=$('#andy-portrait'),fallback=$('#andy-fallback'),motion=$('#andy-motion');
 const animated=pose&&andyMotion&&!reducedAndy.matches;
 const src=animated?stickerHome+'andy-'+pose+'.png':stillAndy;
 const label=animated?'Sticker-Animation pausieren':'Sticker-Animation abspielen';
 motion.dataset.mode=animated?'pause':'play';motion.title=label;motion.setAttribute('aria-label',label);
 if(p.dataset.src===src)return;
 p.dataset.src=src;p.hidden=true;fallback.removeAttribute('hidden');
 // Do not invite a pause until we actually have an animation, but keep the resume button focused and tappable.
 motion.hidden=!(pose&&!reducedAndy.matches&&(!animated||document.activeElement===motion));
 p.onload=()=>{
  if(p.dataset.src!==src||!p.naturalWidth)return;
  p.hidden=false;p.toggleAttribute('data-animated',p.src===src&&!!animated);fallback.setAttribute('hidden','');
  motion.hidden=!pose||reducedAndy.matches||(!!animated&&p.src!==src);
 };
 p.onerror=()=>{
  if(p.dataset.src!==src)return;
  if(p.src!==stillAndy){motion.hidden=true;p.src=stillAndy;return;}
  p.hidden=true;fallback.removeAttribute('hidden');
 };
 p.src=src;
 if(p.complete&&p.naturalWidth)p.onload();
}
$('#andy-motion').onclick=()=>{andyMotion=!andyMotion;showAndyPortrait();};
reducedAndy.addEventListener('change',()=>{if($('#andy-dialog').open)showAndyPortrait();});
function playAndy(lines,after=null){
 const d=$('#andy-dialog');if(d.open)return;
 andyLines=lines;andyStep=0;andyFrom=document.activeElement;andyAfter=after;andyReading=false;
 $('#andy-read').setAttribute('aria-pressed','false');$('#andy-voice-status').textContent='';
 drawAndy();d.showModal();$('#andy-next').focus();
}
function welcomeAndy(){
 playAndy([
  {pose:'welcome',title:'Hallo, schön, dass du da bist!',text:'Ich bin Andy. Gemeinsam richten wir ein Zuhause für deinen Hamster ein.'},
  {pose:'shop',title:'Im Laden helfe ich dir.',text:'Wähle zuerst deinen Hamster. Dann zeige ich dir, welches Gehege und welches Zubehör passen. Dein Hamster zieht erst ein, wenn alles bereit ist.'}
 ],()=>{try{localStorage.setItem('4m3-hamsterheim-andy-intro-v1','1');}catch{}});
}
function explainAndy(reason){
 playAndy([{pose:'warning',title:'Moment, das passt noch nicht!',text:reason}]);
}
$('#andy-next').onclick=()=>{
 if(andyStep+1>=andyLines.length){$('#andy-dialog').close();return;}
 stopAndyVoice();andyStep++;drawAndy();$('#andy-next').focus();
};
$('#andy-skip').onclick=()=>$('#andy-dialog').close();
$('#andy-read').onclick=()=>{
 if(andyReading){andyReading=false;stopAndyVoice();$('#andy-voice-status').textContent='';}
 else andyReading=readAndy();
 $('#andy-read').setAttribute('aria-pressed',String(andyReading));
};
$('#andy-dialog').addEventListener('close',()=>{
 stopAndyVoice();andyReading=false;const after=andyAfter,from=andyFrom;andyAfter=null;andyFrom=null;
 const p=$('#andy-portrait');
 p.onload=p.onerror=null;delete p.dataset.src;p.hidden=true;p.removeAttribute('src');$('#andy-fallback').removeAttribute('hidden');$('#andy-motion').hidden=true;
 after?.();if(from?.isConnected&&from!==document.body)from.focus({preventScroll:true});else $('#work-title').focus({preventScroll:true});
});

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
 const w=el('label',label,'field'),input=el('select');input.id=key;input.dataset.setting=key;
 for(const [value,name] of values){const o=el('option',name);o.value=value;input.append(o);}
 input.value=s[key];input.onchange=()=>{
  s[key]=typeof s[key]==='number'?Number(input.value):input.value;s.bedding=false;syncSetting(key,input);
  status='';persist();updatePlan();updateChecks();updateButton();
 };w.append(input);return w;
}
function syncSetting(key,changed){
 all('[data-setting="'+key+'"]').forEach(x=>{if(x!==changed)x.value=s[key];});
}
function number(label,key,lo,hi){
 const w=el('label',label,'field'),input=el('input');Object.assign(input,{type:'number',id:key,step:'1',min:lo,max:hi,value:s[key],inputMode:'numeric'});input.dataset.setting=key;
 input.onchange=()=>{const value=Number.isFinite(input.valueAsNumber)?clamp(Math.round(input.valueAsNumber),lo,hi):s[key];if(value!==s[key])s.bedding=false;s[key]=value;input.value=s[key];syncSetting(key,input);persist();updatePlan();updateChecks();updateButton();};w.append(input);return w;
}
function camera(){
 const board=$('#board'),scene=$('#scene');board.style.setProperty('--yaw',angle+'deg');
 const x=clamp(panX,-scene.clientWidth*.44,scene.clientWidth*.44),y=clamp(panY,-scene.clientHeight*.42,scene.clientHeight*.42);
 scene.style.setProperty('--pan-x',x+'px');scene.style.setProperty('--pan-y',y+'px');scene.style.setProperty('--magnify',magnify);
 scene.dataset.pan=String(panning);$('#pan-toggle').setAttribute('aria-pressed',String(panning));
 $('#rotate-left').hidden=$('#rotate-right').hidden=s.view!=='3d';
 $('#zoom-out').disabled=magnify<=.8;$('#zoom-in').disabled=magnify>=2.2;
 if(s.view==='3d'){
  const rad=Math.abs(angle)*Math.PI/180,w=board.offsetWidth,h=board.offsetHeight;
  const rotatedW=Math.cos(rad)*w+Math.sin(rad)*h,rotatedH=Math.sin(rad)*w+Math.cos(rad)*h;
  const zoom=Math.min(.83,(scene.clientWidth-32)/(rotatedW*1.10||1),(scene.clientHeight-21)/(rotatedH*.83*1.10||1));
  board.style.setProperty('--zoom',Math.max(.26,zoom)*magnify);
 }
}
function setView(view){
 s.view=view;panX=0;panY=0;magnify=1;panning=false;status='';persist();updatePlan();
}
function zoom(delta){magnify=clamp(Math.round((magnify+delta)*100)/100,.8,2.2);camera();}
function svgEl(tag,attrs={},txt){
 const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
 Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(txt)e.textContent=txt;return e;
}
function elevation(){
 const area=$('#elevation');area.replaceChildren();if(area.hidden)return;
 const back=s.view==='back',sideways=['left','right'].includes(s.view),right=s.view==='right',floor=164,scale=105/s.height,bed=s.bedding?Math.round(s.depth*scale):0;
 const svg=svgEl('svg',{viewBox:'0 0 480 193',role:'img','aria-label':({front:'Vorderansicht',back:'Rückansicht',left:'Ansicht von links',right:'Ansicht von rechts'}[s.view])+(bed?', Einstreu eingefüllt':', Stützen auf leerem Boden')});
 const rect=(x,y,w,h,fill,extra={})=>svgEl('rect',{x,y,width:w,height:h,fill,...extra});
 svg.append(rect(25,34,430,132,'#ecf8ed',{rx:7,stroke:'#6f9a81','stroke-width':3}),rect(24,164,432,8,'#875d42',{rx:3}),rect(30,36,420,9,s.vent?'#769f84':'#b18860',{opacity:.6}));
 if(bed)svg.append(rect(28,floor-bed,424,bed,'#d9b786',{opacity:.42}));
 const distance=i=>sideways?(right?3-i%4:i%4):(back?2-Math.floor(i/4):Math.floor(i/4));
 const pins=s.slots.flatMap((item,i)=>item?[{item,i}]:[]).sort((a,b)=>sideways?distance(b.i)-distance(a.i):distance(a.i)-distance(b.i));
 for(const {item,i} of pins){
  const area=H.footprint(s,item,i)||[i],wide=new Set(area.map(k=>k%4)).size;
  const slotPos=(i%4+(wide-1)/2+0.5)/4, d=Math.floor(i/4);
  const across=(d+.5)/3,near=sideways?i%4:d;
  const x=sideways?75+330*(right?1-across:across)+(near-1.5)*7:27+426*(back?1-slotPos:slotPos)+(back?-1:1)*(d-1)*7;
  const supported=s.supports.includes(item),bath=['sand','sand2','sand3'].includes(item);
  const under=['house','cork'].includes(item),height=supported?Math.round((item==='wheel'?9:under?20:25)*scale):0;
  const y=floor-height,groundBed=bed&&item!=='wheel'&&!bath,surface=groundBed?floor-bed+2:floor;
  const width=item==='water'?28:item==='wheel'?56:bath?Math.min(103*wide,210):under?66:46;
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
  if(item==='digbox'&&s.moved&&s.view==='front'){
   const g=svgEl('g',{class:'digging',transform:`translate(${x} ${y-11})`});
   g.append(svgEl('ellipse',{cx:-5,cy:1,rx:11,ry:7,fill:H.species[s.species].color}),svgEl('circle',{cx:3,cy:-4,r:4,fill:H.species[s.species].color}),svgEl('circle',{cx:6,cy:-1,r:1.6,fill:'#2b2620'}));
   for(const [x1,y1] of [[10,-3],[13,-7],[16,-4]])g.append(svgEl('circle',{cx:x1,cy:y1,r:1.8,class:'corn-grain',fill:'#e8c373'}));
   svg.append(g);
  }
  if(item==='house'&&s.waterOnHouse)svg.append(svgEl('use',{href:'#water',x:x-15,y:(buried?surface:y)-41,width:30,height:23}));
 }
 svg.append(svgEl('text',{x:34,y:54,'font-size':11,fill:'#14452f','font-family':'system-ui','font-weight':700},sideNames[s.view].toLocaleUpperCase('de-DE')));
 if(bed)svg.append(svgEl('text',{x:34,y:156,'font-size':11,fill:'#423526','font-family':'system-ui','font-weight':700},s.depth+' cm Einstreu'));
 area.append(svg);
}
function updatePlan(focusSlot){
 const scene=$('#scene');
 const has=s.purchasedHousing;
 $('.views').hidden=!has;$('#camera').hidden=!has;$('#measure').hidden=!has;
 $('#waiting-plan').hidden=has;scene.dataset.empty=String(!has);
 if(!has){
  $('#board').hidden=true;$('#elevation').hidden=true;$('#place-tip').textContent='';
  return;
 }scene.dataset.view=s.view;scene.dataset.bedding=String(s.bedding);scene.dataset.vent=String(s.vent);
 $('#side-view').value=Object.hasOwn(sideNames,s.view)?s.view:'';
 all('button[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===s.view)));
 const board=$('#board');board.hidden=Object.hasOwn(sideNames,s.view);$('#elevation').hidden=!board.hidden;
 board.dataset.bedding=String(s.bedding);board.style.setProperty('--fill',Math.min(100,s.depth*2)+'%');board.replaceChildren();camera();
 const {cells}=H.layout(s);
 H.positions.forEach((name,i)=>{
  const o=cells[i],item=o?.item,root=o?.i===i,zone=item==='sand'&&s.sandSize==='zone';
  const b=button('',()=>{
   if(panning)return;
   if(aim&&!o){chosen=aim;if(tryPlace(i)){aim=null;refresh();}else updatePlan(i);}
   else slotDialog(i);
  });b.className='slot';b.dataset.slot=i;b.dataset.zone=String(['sand','sand2','sand3'].includes(item));b.dataset.occupied=String(Boolean(item));b.dataset.suggested=String(Boolean(aim&&!o&&canPlace(aim,i)));b.dataset.itemKind=item||'';b.dataset.ready=String(s.stage===2&&!s.moved);b.dataset.supported=String(root&&s.supports.includes(item));
  b.disabled=s.stage!==2||s.moved;
  const mention=item?H.furniture[item].name:'frei';const display=item?(root?(zone?'Sandzone':item==='sand'&&s.sandSize==='pair'?'2 Sandschalen':(item==='house'?'Haus':item==='digbox'?'Buddelbox':H.furniture[item].name)):''):'';
  b.setAttribute('aria-label',name+', '+mention+(root&&item==='house'&&s.waterOnHouse?', Wassernapf auf dem Dach':''));b.title=name+' · '+mention;
  if(root&&item){
   const group=el('span',undefined,'piece');group.append(icon(H.furniture[item].icon));
   if(item==='sand'&&s.sandSize==='pair'){group.classList.add('double-sand');group.append(icon('sand'));}

   if(item==='house'&&s.waterOnHouse){const bowl=icon('water');bowl.classList.add('roof-bowl');group.append(bowl);}
   if(s.supports.includes(item)&&!s.bedding)group.append(el('span',undefined,'stilts'));
   b.append(group);
  }else if(!item&&s.stage===2)b.append(el('span','+','empty'));
  if(display)b.append(el('span',display,'slot-name'));board.append(b);
 });
 if(s.moved){const pet=icon('hamster',H.species[s.species].color);pet.id='resident';board.append(pet);}
 $('#measure').textContent=`${s.length} × ${s.width} × ${s.height} cm · ${format(s.length*s.width/10000)} m²`;
 const activeSand=H.sandArea(s);
 if(activeSand)$('#measure').textContent+=` · Sand: ${activeSand.toLocaleString('de-DE')} cm²`;
 if(s.bedding)$('#measure').textContent+=' · Buddeleinstreu getrennt';

 $('#place-tip').textContent=status||(aim?`Platz für ${H.furniture[aim].name} wählen. Geeignete Felder sind markiert.`:'')||(s.bedding?s.depth+' cm Einstreu im Buddelbereich':s.stage===2?(board.hidden?'Zum Platzieren: 2D oder 3D wählen.':'Leerer Boden · Platz antippen und Zubehör wählen.'):'Innenmaße in Zentimetern');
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
 const b=$('#next');b.textContent=['Zum Einkauf',s.purchasedHousing?'Einrichten':'Zum Laden','Einstreuen','Einziehen','Eingezogen'][s.stage];
 b.disabled=s.stage===4;b.hidden=s.stage===4;b.onclick=next;
}
function guide(){
 const a=H.species[s.species];
 $('#benny').textContent=[
 'Hi, ich bin Andy, der KI-Hamster von 4M3. Such dir eine Hamsterart aus. Dein Hamster bekommt später ein Gehege ganz für sich allein.',
 `Such im Laden ein Gehege aus, leg es in den Warenkorb und bestell es. Für deinen Hamster planen wir im Spiel mindestens ${format(a.area/10000)} m² am Stück. ${a.tip}`,
 'Noch keine Einstreu! Plane erst die Plätze. Haus, Rad, Sandbad und schwere Verstecke stehen auf sicheren Stützen. So sackt nichts ab, wenn dein Hamster darunter buddelt.',
 'Jetzt kommt die Einstreu um die Stützen herum. Das Mehrkammernhaus liegt darunter: Lass den Eingang frei und mach das Dach erreichbar. Die Rad- und Sandzone bleiben frei.',
 'Geschafft! Jetzt kann dein Hamster in Ruhe sein neues Zuhause erkunden. Wenn mal ein echter Hamster einziehen soll, besprich den Plan vorher mit seiner Pflegestelle.'
 ][s.stage];
}
function sandGuide(){
 const robo=s.species==='robo';
 const box=el('aside',undefined,'sand-guide');box.setAttribute('aria-label','Andy erklärt: Warum Sand wichtig ist');
 box.append(el('strong','Andy erklärt: Warum Sand wichtig ist'),
  el('p','Im Sand kann sich der Hamster wälzen und sein Fell pflegen. Die tiefe, grabfähige Einstreu braucht er trotzdem für seine Gänge.'));
 if(robo){
  box.append(el('p','Sand ist für Roborowskis ein natürlicher Untergrund. Deshalb planen wir im Spiel mindestens 2.000 cm² Sandfläche ein. Zwei getrennt aufgestellte Schalen mit je 25 × 40 cm reichen dafür; mehr Sandfläche ist freiwillig.'));
  const current=H.sandArea(s);
  box.append(el('p',`Aufgestellt: ${current.toLocaleString('de-DE')} cm² · Spielziel: 2.000 cm²`,'sand-target'));
  const gauge=el('progress');gauge.max=2000;gauge.value=Math.min(current,2000);gauge.setAttribute('aria-label','Aufgestellte Sandfläche im Verhältnis zum Spielziel');box.append(gauge);
  const a=el('a','Pflegestelle: Warum Roborowskis mehr Sandfläche nutzen');
  a.href='https://www.hamsterhilfe-suedwest.net/optimale-haltung-fuer-roborowski-zwerghamster/';a.target='_blank';a.rel='noopener';box.append(a,button('Als Sprechblase ansehen',()=>playAndy([{pose:'explain',title:'Warum braucht ein Robo mehr Sand?',text:'Sand ist ein natürlicher Untergrund für Roborowskis. Zum Wälzen und für die Fellpflege braucht dein Hamster einen eigenen Sandbereich. Die tiefe Einstreu für seine Gänge kommt extra dazu.'}])));
 }
 return box;
}
function itemHint(item){
 const size=H.itemSize(s,item);
 if(item==='wheel')return `${H.furniture.wheel.tip} Für diese Art: mindestens ${H.species[s.species].wheel} cm Innendurchmesser. Lass vor dem Rad Platz zum Einsteigen.`;
 if(item==='hazel')return H.furniture.hazel.tip+' Reinige geeignete Zweige vor der Verwendung. Manche Pflegestellen erhitzen geeignetes, unbehandeltes Holz nach der Reinigung. Das macht ungeeignetes Holz nicht sicher. Lass das Holz trocken und kühl werden.';
 if(item==='sand')return `${H.furniture.sand.tip} ${s.species==='robo'?'Für den Roborowski planen wir im Spiel mindestens 2.000 cm² Sandfläche. Zwei Schalen mit je 25 × 40 cm kannst du getrennt aufstellen.':'Im Spiel wählen wir mindestens '+H.species[s.species].sand.join(' × ')+' cm.'}`;
 const where={house:'Das Haus kommt in den tiefen Buddelbereich, der Eingang bleibt frei.',hide:'Gut erreichbar auf dem Weg zwischen Haus und Futter platzieren.',water:'Auf einer sicheren, ebenen Fläche oder auf dem Hausdach aufstellen.',digbox:'An die Frontscheibe stellen, damit man beim Buddeln zuschauen kann.'}[item]||'';
 return [H.furniture[item].tip,where,size?`Stellfläche im Plan: etwa ${size.join(' × ')} cm.`:''].filter(Boolean).join(' ');
}
function choose(item){chosen=item;status='';if(s.stage===2)$('#benny').textContent=itemHint(item);all('button[data-item]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.item===item)));const tip=$('#item-tip');if(tip)tip.textContent=itemHint(item);updatePlan();}
function canPlace(item,i){return H.place({...s,slots:[...s.slots]},item,i);}
function startPlace(item){
 if(s.stage!==2||s.moved)return;
 if(!H.owned(s,item)){openShop(categoryFor(item));return;}
 choose(item);aim=item;panning=false;
 if(Object.hasOwn(sideNames,s.view))setView('2d');else updatePlan();
 $('.preview').scrollIntoView({block:'start'});$('#board').querySelector('[data-suggested=true]')?.focus({preventScroll:true});
}
function categoryFor(item){return item==='wheel'?'wheels':['sand','sand2','sand3'].includes(item)?'sand':item==='cage'?'cages':'fittings';}
function equipmentFields(item){
 const area=el('div',undefined,'equipment-fields');
 if(['wheel','sand','sand2','sand3'].includes(item)){
  const own=H.owned(s,item);
  const choice=item==='wheel'?`Ø ${s.diameter} cm innen`:(item==='sand'?H.sandOptions[s.sandSize]?.name||'':H.furniture[item].name);
  area.append(el('p',own?'Vorhanden: '+choice+' · Für eine andere Größe bestellst du die passende Variante.':'Noch nicht bestellt.'),button(item==='wheel'?'Laufräder im Laden':'Sandbäder im Laden',()=>switchDialog(()=>openShop(categoryFor(item)))));
 }
 return area;
}
function openEquipment(item){
 const body=el('div',undefined,'equipment-panel'),note=el('p',itemHint(item));
 const idx=s.slots.indexOf(item),have=H.owned(s,item);
 const actions=el('div',undefined,'tool-actions');
 if(have)actions.append(button(idx>=0?'Neuen Platz wählen':'Platz im Gehege wählen',()=>switchDialog(()=>startPlace(item))));
 else if(!['wheel','sand','sand2','sand3'].includes(item))actions.append(button('Im Zubehörladen suchen',()=>switchDialog(()=>openShop(categoryFor(item)))));
 if(idx>=0&&H.heavy.includes(item))actions.append(button(s.supports.includes(item)?'Stützen stehen':'Auf Stützen stellen',()=>{H.support(s,item);refresh();$('#dialog').close();}),button('Stütze selber bauen',()=>switchDialog(()=>openWorkshop(item))));
 if(item==='water'&&have&&s.slots.includes('house'))actions.append(button('Napf aufs Haus stellen',()=>{H.onRoof(s);refresh();$('#dialog').close();}));
 if(idx>=0||item==='water'&&s.waterOnHouse)actions.append(button('Entfernen',()=>{H.remove(s,item);refresh();$('#dialog').close();}));
 if(['sand','sand2','sand3'].includes(item))body.append(sandGuide());
 else body.append(note);
 body.append(equipmentFields(item),actions);
 if(item==='hazel'){
  const source=el('a','Pflegestelle: Holzzubehör reinigen');source.href='https://www.hamsternestnordwest-auffangstation.de/hamstergehege-reinigen/';source.target='_blank';source.rel='noopener';body.append(source);
 }
 openDialog(H.furniture[item].name,body);
}
function listCard(route,expanded=false){
 const details=el('details',undefined,'shopping-list');details.open=expanded;
 const list=H.shoppingList(s),missing=list.filter(x=>!x.have).length;
 details.append(el('summary',`Einkaufsliste · ${missing?`${missing} fehlen`:'alles da'}`));
 const ul=el('ul');
 for(const item of list){
  const li=el('li'),state=el('span',item.have?'✓ Vorhanden':item.pending?'Im Korb':'Fehlt','shopping-state');
  if(item.have)state.classList.add('have');
  const label=item.have?el('span',item.label):button(item.label,()=>route(item.pending?'cart':item.category));
  li.append(label,state);ul.append(li);
 }
 details.append(ul);
 return details;
}
function productDetail(p){
 if(p.offer){const [l,w,h]=p.offer.size;return `${l} × ${w} × ${h} cm innen · ${format(l*w/10000)} m² · gesicherter Gitterdeckel`;}
 if(p.diameter)return `${p.diameter} cm Innendurchmesser · geschlossene Lauffläche ohne Sprossen.`;
 if(p.key==='sand2')return '25 × 40 cm innen · 1.000 cm². Separat aufstellbar und zusätzlich zur ersten Schale zu bestellen.';
 if(p.key==='sand3')return '20 × 20 cm innen · 400 cm². Freiwillige Ergänzung. Kein Ersatz für die tiefe Buddeleinstreu.';
 if(p.sandSize){
  const a=H.sandOptions[p.sandSize];
  if(p.sandSize==='tray')return '25 × 40 cm innen · 1.000 cm². Für den Robo im Spiel mit einer zweiten Schale ergänzen.';
  if(p.sandSize==='pair')return 'Zwei nebeneinanderliegende Schalen, zusammen 50 × 40 cm Sandfläche. Die tiefe Einstreu bleibt getrennt.';
  return a.size?`${a.size.join(' × ')} cm · etwa ${a.depth} cm Sandtiefe im Spiel.`:'Eine eigene Reihe mit Badesand. Der tiefe Buddelbereich bleibt getrennt.';
 }
 if(p.reject)return p.key==='wheel'?'Offene Sprossen statt durchgehender Lauffläche.':'Mit Duftzusatz.';
 if(p.key==='bedding')return 'Unparfümiert. Damit kann dein Hamster stabile Gänge in der tiefen Einstreu anlegen.';
 return itemHint(p.key);
}
function openShop(tab){
 let mode=tab;
 const body=el('div',undefined,'shop'),nav=el('div',undefined,'shop-nav'),feedback=el('p','Alles hier bleibt im Spiel. Du brauchst weder Geld noch Punkte.','shop-feedback'),items=el('div',undefined,'shop-stock'),footer=el('div',undefined,'shop-footer');
 const title=el('h3',undefined,'shop-heading');
 feedback.setAttribute('role','status');
 const labels={cages:'Gehege',fittings:'Zubehör',wheels:'Laufräder',sand:'Sandbäder',list:'Einkaufsliste',cart:'Warenkorb'};
 const tabs=Object.fromEntries(Object.entries(labels).map(([id,name])=>[id,button(name,()=>draw(id))]));
 tabs.cart.id='show-cart';nav.append(...Object.values(tabs));body.append(nav,feedback,title,items,footer);
 function tell(txt,error=false){feedback.textContent=txt;feedback.dataset.error=String(error);feedback.scrollIntoView({block:'nearest'});}
 function draw(which,focus){
  mode=which;
  for(const [id,b] of Object.entries(tabs))b.setAttribute('aria-pressed',String(which===id));
  tabs.cart.textContent=`Warenkorb (${s.cart.length})`;title.textContent=labels[which]||'Zubehör';
  items.replaceChildren();footer.replaceChildren();
  if(which==='list'){items.append(listCard(draw,true));}
  else if(which==='cart'){
   if(!s.cart.length)items.append(el('p','Dein Warenkorb ist leer. Such dir im Laden aus, was auf deiner Einkaufsliste steht.'));
   for(const id of s.cart){
    const p=H.products[id],a=el('article',undefined,'cart-line');
    const remove=button('Entfernen',()=>{H.removeFromCart(s,id);persist();draw('cart','cart');tell(p.name+' aus dem Korb genommen.');});
    remove.setAttribute('aria-label',p.name+' aus dem Warenkorb entfernen');
    a.append(el('strong',p.name),remove);items.append(a);
   }
   const order=button('Bestellen',()=>{
    const r=H.orderCart(s);
    if(!r.ok){tell('Andy: Nein. '+r.reason,true);explainAndy(r.reason);return;}
    status='Bestellung angekommen. Dein Zubehör ist im Vorrat.';persist();render();draw('list','list');tell(`Bestellung angekommen: ${r.n} ${r.n===1?'Artikel':'Artikel'}. Erst jetzt gehören sie dir.`);
   });
   order.id='place-order';order.className='order';order.disabled=!s.cart.length;
   footer.append(el('span',s.cart.length+' im Warenkorb'),order);
  }else{
   if(which==='sand')items.append(sandGuide());
   for(const p of Object.values(H.products).filter(x=>x.category===which&&!x.legacy&&(s.species==='robo'||!(x.roboOnly||x.sandSize==='tray')))){
    const card=el('article',undefined,'shop-card');
    const have=H.bought(s,p),pending=s.cart.includes(p.id);
    const take=button(have?'Vorhanden':pending?'Im Korb':'In den Warenkorb',()=>{
     const r=H.addToCart(s,p.id);
     if(!r.ok){tell('Andy: Nein. '+r.reason,true);explainAndy(r.reason);return;}
     persist();draw(mode,p.id);tell(p.name+' liegt im Warenkorb. Noch nicht bestellt.');
    });
    take.disabled=have||pending;take.dataset.product=p.id;
    take.setAttribute('aria-label',p.name+(have?' vorhanden':pending?' im Warenkorb':' in den Warenkorb'));
    if(['sand','sand2','sand3'].includes(p.key))card.append(icon('sand'));
    else if(p.key==='wheel')card.append(icon('wheel'));
    else if(Object.hasOwn(H.furniture,p.key))card.append(icon(H.furniture[p.key].icon));
    card.append(el('strong',p.name),el('p',productDetail(p)),take);
    items.append(card);
   }
  }
  if(which!=='cart')footer.append(el('span',s.cart.length+' im Warenkorb'),button('Warenkorb ansehen',()=>draw('cart','cart')));
  if(focus)(tabs[focus]||items.querySelector(`[data-product="${focus}"]:not(:disabled)`)||tabs.cart).focus({preventScroll:true});
  refreshShopLabels();
 }
 draw(mode);openDialog('Hamsterladen',body);
}
function refreshShopLabels(){
 const e=$('#stock-count');if(e)e.textContent=availableStock()+' im Vorrat';
 const c=$('#cart-shortcut');if(c)c.textContent=`Warenkorb (${s.cart.length})`;
}
function isPlaced(item){return s.slots.includes(item)||item==='water'&&s.waterOnHouse;}
function availableStock(){return s.owned.filter(item=>!isPlaced(item)).length;
}
function refresh(){persist();updatePlan();updateChecks();updateButton();refreshTools();refreshShopLabels();}
function refreshTools(){
 const b=$('#set-support');if(b){const placed=s.slots.includes(chosen);b.disabled=!placed||!H.heavy.includes(chosen)||s.supports.includes(chosen);b.textContent=s.supports.includes(chosen)?'Stützen stehen':'Auf Stützen stellen';}
 const roof=$('#set-roof');if(roof){roof.disabled=!H.owned(s,'water')||!s.slots.includes('house')||s.waterOnHouse;roof.textContent=s.waterOnHouse?'Napf steht auf dem Haus':'Napf aufs Haus stellen';}
}
function slotDialog(i){
 if(s.stage!==2||s.moved)return;
 const o=H.layout(s).cells[i],controls=el('div',undefined,'slot-menu');
 const act=(txt,fn)=>button(txt,()=>{
  fn();restoreSlot=i;$('#dialog').close();refresh();
 });
 if(o){
  const key=o.item;
  controls.append(el('p',itemHint(key)));
  if(['wheel','sand'].includes(key))controls.append(equipmentFields(key,'slot'));
  if(H.heavy.includes(key)&&!s.supports.includes(key))controls.append(act('Auf Stützen stellen',()=>{H.support(s,key);status='Stützen gesetzt: '+H.furniture[key].name+'.';}),button('Stütze selber bauen',()=>switchDialog(()=>openWorkshop(key))));
  if(key==='house'&&H.owned(s,'water')&&!s.waterOnHouse)controls.append(act('Napf aufs Haus stellen',()=>{H.onRoof(s);status='Der Napf steht jetzt auf dem Mehrkammernhaus.';}));
  if(key==='house'&&s.waterOnHouse)controls.append(act('Napf vom Dach nehmen',()=>{H.remove(s,'water');status='Wassernapf entfernt.';}));
  controls.append(act('Anderswo hinstellen',()=>{choose(key);aim=key;status='';}),act('Entfernen',()=>{H.remove(s,key);status=H.furniture[key].name+' entfernt.';}));
 }else{
  controls.append(el('p','Wähle, was hier stehen soll. Große Gegenstände brauchen mehrere freie Felder.'));
  for(const [key,f] of Object.entries(H.furniture).filter(([id])=>H.owned(s,id)).sort(([a],[b])=>Number(s.owned.includes(b))-Number(s.owned.includes(a))||Number(b===chosen)-Number(a===chosen))){
   const card=el('div',undefined,'placement-option');
   const b=act(f.name,()=>{choose(key);aim=null;tryPlace(i);});b.disabled=!canPlace(key,i);
   const size=key==='wheel'?`Ø ${s.diameter} cm`:H.itemSize(s,key)?.join(' × ')+' cm';
   const label=key==='sand'&&s.sandSize==='zone'?'große Sandzone':size;
   card.append(b,el('small',b.disabled?'Passt hier nicht':(isPlaced(key)?'Versetzen':s.owned.includes(key)?'Im Vorrat':'Aus dem Laden holen')+' · '+label));
   controls.append(card);
  }
  controls.append(button('Zum Zubehörladen',()=>switchDialog(()=>openShop('fittings'))));
 }
 openDialog(o?H.furniture[o.item].name:H.positions[i],controls);
}
function switchDialog(fn){
 $('#dialog').addEventListener('close',fn,{once:true});$('#dialog').close();
}
function switchEquipment(item){switchDialog(()=>openEquipment(item));}
function openWorkshop(item){
 const body=el('div',undefined,'workshop');
 body.append(el('p','Andy: Schwere Dinge gehören auf eine feste Platte mit Stützen bis zum Gehegeboden. So kann beim Buddeln nichts absacken.'));
 const steps=el('ol');
 for(const line of [
  'Lass dir eine unbehandelte, ausreichend feste Buchen- oder Pappelsperrholzplatte im Baumarkt zuschneiden. Verwende hier kein Kiefern- oder anderes Nadelholz. Glätte Schnittkanten und kontrolliere das Holz auf Splitter.',
  'Nimm gleich lange Buchenrundstäbe. Hamsterpfötchen Oldenburg nennt 15 mm Durchmesser als Untergrenze für angenagte Stelzen. Verwende bei größeren oder schwereren Teilen stärkere Stützen und eine dickere Platte. Das Maß allein garantiert keine Tragfähigkeit.',
  'Befestige die Stützen fest und standsicher. Falls du schraubst: bohre vor und verwende nur Schrauben, deren Köpfe und Spitzen weder herausstehen noch für den Hamster erreichbar sind. Falls du leimst: lösemittelfreien Holzleim verwenden, Überstände abwischen und nach Herstellerangabe vollständig aushärten lassen.',
  'Gerade, trockene und kräftige Haselstücke kommen nur infrage, wenn sie nicht morsch sind, keine Spitzen haben und sich so stabil montieren lassen wie Rundholz. Bei Zweifeln nimm glattes Buchenrundholz. Bei angenagten oder lockeren Stützen sofort nachbessern.',
  'Stell die Ebene vor dem Einstreuen auf den festen Gehegeboden, prüfe sie mit dem vorgesehenen Gewicht auf Wackeln und Kippen und halte Einstieg und Laufwege frei.'
 ])steps.append(el('li',line));
 const source=el('a','Pflegestelle Hamsterpfötchen Oldenburg: Artgerechtes Zubehör');source.href='https://www.hamsterpfoetchen-oldenburg.de/artgerechtes-zubehor';source.target='_blank';source.rel='noopener';
 body.append(steps,source);
 if(item&&s.slots.includes(item)&&H.heavy.includes(item)){
  const confirm=el('label',undefined,'switch'),tick=el('input');tick.type='checkbox';
  confirm.append(tick,el('span','Im Spiel geprüft: Stützen stehen fest, keine scharfen Kanten.'));
  const use=button('Selbstbau verwenden',()=>{
   if(!tick.checked)return;H.support(s,item);status='Selbstgebaute Stütze gesetzt: '+H.furniture[item].name+'.';refresh();$('#dialog').close();
  });use.disabled=true;tick.onchange=()=>use.disabled=!tick.checked;
  body.append(confirm,use);
 }else body.append(el('p','Tippe auf ein bereits platziertes schweres Zubehör, um dort eine selbstgebaute Stütze einzusetzen.','compact'));
 openDialog('Werkstatt: Stützen selber bauen',body);
}
function tryPlace(index){
 if(H.place(s,chosen,index)){
  status=`${H.furniture[chosen].name}: ${H.positions[index].toLowerCase()} platziert.`;persist();return true;
 }
 status=H.owned(s,chosen)?'Das passt hier nicht. Größere Dinge brauchen mehrere freie Felder.':'Bestelle dieses Zubehör erst im Laden.';return false;
}
function place(index,focus){
 if(tryPlace(index))aim=null;
 updatePlan(focus?index:undefined);updateChecks();updateButton();refreshTools();refreshShopLabels();
}
function render(focus=false){
 const work=$('#form'),a=H.species[s.species];work.replaceChildren();document.body.dataset.stage=s.stage;
 const habitat=s.stage===4&&s.moved;
 document.body.classList.toggle('habitat-mode',habitat);
 $('#habitat').hidden=!habitat;$('#main').hidden=habitat;$('.topbar').hidden=habitat;
 if(habitat){
  $('#habitat-title').textContent='Dein Gehege';
  HamsterHabitat.open(s);updateButton();
  if(focus)$('#habitat-title').focus({preventScroll:true});
  return;
 }
 HamsterHabitat.close();
 $('#work-title').textContent=['Wähle deinen Hamster','Kaufe das Gehege ein','Richte das leere Gehege ein','Fülle die Einstreu ein','Willkommen zu Hause!'][s.stage];
 all('[data-step]').forEach(b=>{b.disabled=s.moved||Number(b.dataset.step)>s.stage;b.removeAttribute('aria-current');if(Number(b.dataset.step)===s.stage)b.setAttribute('aria-current','step');});
 if(s.stage===0){
  const grid=el('div',undefined,'species');
  for(const [key,value] of Object.entries(H.species)){
   const b=button('',()=>{if(s.species!==key){s.species=key;if(!s.purchasedHousing)H.applyPreset(s);s.depth=H.species[key].depth;s.bedding=false;}persist();render();$('#hamster-'+key).focus({preventScroll:true});});
   b.id='hamster-'+key;b.append(icon('hamster',value.color),el('span',value.name));b.setAttribute('aria-pressed',String(s.species===key));grid.append(b);
  }work.append(grid);
 }else if(s.stage===1){
  const shop=button('Gehege im Laden ansehen',()=>openShop('cages'));shop.className='shop-launch';
  if(s.purchasedHousing)work.append(el('p',`Bestellt: ${s.length} × ${s.width} × ${s.height} cm innen mit belüftetem Deckel.`,'order-status'));
  else work.append(el('p','Ohne bestelltes Gehege bleibt der Bauplan geschlossen. Suche im Laden eine passende Größe.','compact'));
  work.append(shop);
 }else if(s.stage===2){
  const inv=el('div',undefined,'inventory'),loc=el('div',undefined,'location'),label=el('label','Stellplatz','field');label.htmlFor='placement';
  for(const [key,v] of Object.entries(H.furniture).filter(([id])=>H.owned(s,id))){const b=button(v.name,()=>{choose(key);refreshTools();});b.dataset.item=key;b.setAttribute('aria-pressed',String(chosen===key));inv.append(b);}
  const tip=el('p',H.furniture[chosen].tip,'compact');tip.id='item-tip';
  const cabinet=el('details',undefined,'catalog');cabinet.append(el('summary','Zubehörliste und Platzwahl'),inv,tip,loc);
  const options=el('select');options.id='placement';H.positions.forEach((n,i)=>{const o=el('option',n);o.value=i;options.append(o);});
  label.append(options);loc.append(label,button('Platzieren',()=>place(Number(options.value),false)));
  const actions=el('div',undefined,'tool-actions');
  const supports=button('Auf Stützen stellen',()=>{if(H.support(s,chosen)){status='Stützen gesetzt: '+H.furniture[chosen].name+'.';refresh();}});supports.id='set-support';
  const roof=button('Napf aufs Haus stellen',()=>{if(H.onRoof(s)){status='Der Napf steht jetzt auf dem Mehrkammernhaus.';refresh();}});roof.id='set-roof';
  const clear=button('Entfernen',()=>{status=H.remove(s,chosen)?H.furniture[chosen].name+' entfernt.':'Dieses Zubehör steht noch nicht im Gehege.';refresh();});
  actions.append(supports,roof,clear);cabinet.append(actions);
  const supply=el('div',undefined,'supply');
  const shop=button('Zubehörladen',()=>openShop('fittings'));shop.className='shop-launch';
  const stock=el('span',availableStock()+' im Vorrat','compact');stock.id='stock-count';
  supply.append(shop,button('Selber bauen',()=>openWorkshop()),stock);
  const shortcuts=el('div',undefined,'equipment-shortcuts');
  for(const key of ['wheel','house','sand','water'])shortcuts.append(button(key==='wheel'?'Laufrad ansehen':H.furniture[key].name,()=>openEquipment(key)));
  work.append(el('p','Tippe auf einen Platz im Plan oder wähle Zubehör. Andy erklärt Größe und Aufstellung.','compact'),supply,shortcuts,cabinet);
 }else if(s.stage===3){
  const depth=number('Einstreu im Buddelbereich (cm)','depth',5,55);
  const spread=button('Einstreu verteilen',()=>{
   status=H.spread(s)?'Einstreu verteilt. Der Hauseingang bleibt frei.':'Prüfe zuerst die Streutiefe und ob die Einrichtung sicher steht.';
   refresh();
  });spread.id='spread';
  if(s.purchasedBedding)work.append(depth,spread);else work.append(button('Einstreu im Laden ansehen',()=>openShop('fittings')));
  work.append(el('p','Tiefe Einstreu hält Gänge stabil. Das eingegrabene Mehrkammernhaus bleibt über den Eingang erreichbar.','compact'));
 }else{
  const result=el('div',undefined,'result');result.append(el('p',a.name+' ist eingezogen.'),el('p','Kapitel 1 ist abgeschlossen. Füttern, Wasser wechseln und die tägliche Pflege folgen in einer späteren Version.'),button('Neu anfangen',confirmReset));work.append(result);
 }
 if(s.stage>=1&&s.stage<4){
  const shopbar=el('div',undefined,'order-bar'),cart=button(`Warenkorb (${s.cart.length})`,()=>openShop('cart'));cart.id='cart-shortcut';
  shopbar.append(cart);work.append(shopbar,listCard(openShop,s.stage===1));
 }
 if(s.stage<4){
  const c=button(['Zum Einkauf',s.purchasedHousing?'Zur Einrichtung':'Zum Laden','Weiter zur Einstreu','Hamster einziehen lassen'][s.stage],next);c.className='view-plan';work.append(c);
 }
 guide();updatePlan();updateChecks();updateButton();refreshTools();
 if(focus){const title=$('#work-title');title.focus({preventScroll:true});if(s.stage>0&&innerWidth<730)title.scrollIntoView({block:'nearest'});}
}
function go(n){s.stage=n;aim=null;panning=false;status='';persist();render(true);}
function next(){
 if(!liveReady||s.moved)return;
 if(s.stage===0)return go(1);
 if(s.stage===1&&!s.purchasedHousing)return openShop('cages');
 const pending=H.checks(s).filter(c=>c.step<=s.stage&&!c.ok);
 if(pending.length){
  const first=pending[0];if(first.step<s.stage)go(first.step);
  status='Noch offen: '+first.title+'.';updatePlan();$('#checks').setAttribute('tabindex','-1');$('#checks').focus({preventScroll:true});$('#checks').scrollIntoView({block:'nearest'});return;
 }
 if(s.stage<3)go(s.stage+1);
 else{
  s.moved=true;go(4);
  if(!document.fullscreenElement)try{document.documentElement.requestFullscreen?.()?.catch(()=>{});}catch{}
 }
}
function openDialog(title,...parts){dialogFrom=document.activeElement;$('#dialog-title').textContent=title;$('#dialog-content').replaceChildren(...parts);$('#dialog').showModal();$('#close').focus();}
$('#close').onclick=()=>$('#dialog').close();
$('#dialog').addEventListener('close',()=>{if(restoreSlot!==null){const i=restoreSlot;restoreSlot=null;$('#board').querySelector(`[data-slot="${i}"]`)?.focus({preventScroll:true});}else dialogFrom?.focus({preventScroll:true});});
$('#help').onclick=()=>{
 const description=[
 'Wähle einen Dsungaren, einen Roborowski oder einen Goldhamster. Tippe auf „Weiter“, dann fängst du mit dem Einkauf an.',
 'Wähle im Laden ein passendes Gehege aus. Lege es in den Warenkorb und tippe dort auf „Bestellen“. Dann öffnet sich der Bauplan. In der Einkaufsliste siehst du, was noch fehlt.',
 'Bestelle Zubehör im Laden und tippe dann auf ein freies Feld. Nur bestellte Dinge sind im Vorrat. Größere Dinge belegen mehrere Felder. Unter „Laufrad ansehen“ findest du die passende Größe und die Varianten im Laden. Tippe auf ein schweres Teil und wähle „Auf Stützen stellen“. In „Vorne“ oder „Hinten“ siehst du die Stützen auf dem Boden.',
 'Bestelle grabfähige, staubarme Einstreu. Erst nach den Stützen verteilst du sie. Stelle die Tiefe ein, tippe „Einstreu verteilen“ und schau in der Seitenansicht nach. Wenn alle Häkchen da sind, kann dein Hamster einziehen.',
 'Dein Hamster erkundet das eingerichtete Gehege. Wechsle zwischen 2D und 3D oder beobachte, wie er im Mehrkammernhaus verschwindet. Die tägliche Pflege kommt später.'
 ][s.stage];const sources=document.querySelector('.info details').cloneNode(true);
 openDialog('Hilfe',el('p',description),button('Andy kennenlernen',welcomeAndy),el('p','Unter „Seite“ wechselst du zwischen vorne, hinten, links und rechts. Mit + und − zoomst du. Aktiviere „Verschieben“, um den Plan zu ziehen. In 3D drehen die Pfeile, „Einpassen“ setzt die Kamera zurück.'),sources);
};
$('#habitat-help').onclick=()=>$('#help').click();
function confirmReset(){
 const question=el('p','Möchtest du wirklich neu anfangen? Dein aktuelles Gehege und dein Vorrat werden zurückgesetzt. Andere 4M3-Spielstände bleiben unberührt.');
 const cancel=button('Abbrechen',()=>$('#dialog').close());
 const accept=button('Ja, neu anfangen',()=>{
  s=H.initial();chosen='house';aim=null;panning=false;status='';angle=-9;panX=panY=0;magnify=1;persist();
  $('#dialog').addEventListener('close',()=>{render();window.scrollTo(0,0);$('#hamster-dsungare').focus({preventScroll:true});},{once:true});
  $('#dialog').close();
 });
 if($('#dialog').open){$('#dialog-title').textContent='Wirklich neu anfangen?';$('#dialog-content').replaceChildren(question,cancel,accept);}
 else openDialog('Wirklich neu anfangen?',question,cancel,accept);
 cancel.focus();
}
$('#settings').onclick=()=>{
 const storage=el('p');storage.id='storage';
 const reset=button('Gehege neu beginnen',confirmReset);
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
all('button[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
$('#side-view').onchange=e=>{if(e.target.value)setView(e.target.value);};
$('#rotate-left').onclick=()=>{angle=clamp(angle-9,-27,27);camera();};
$('#rotate-right').onclick=()=>{angle=clamp(angle+9,-27,27);camera();};
$('#zoom-in').onclick=()=>zoom(.20);$('#zoom-out').onclick=()=>zoom(-.20);
$('#pan-toggle').onclick=()=>{panning=!panning;camera();};
$('#camera-reset').onclick=()=>{angle=-9;panX=panY=0;magnify=1;panning=false;camera();};
if(typeof ResizeObserver==='function')new ResizeObserver(camera).observe($('#scene'));else window.addEventListener('resize',camera);
$('#scene').addEventListener('pointerdown',e=>{if(!panning)return;e.preventDefault();drag={id:e.pointerId,x:e.clientX,y:e.clientY,panX,panY};e.currentTarget.setPointerCapture(e.pointerId);});
$('#scene').addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;panX=drag.panX+e.clientX-drag.x;panY=drag.panY+e.clientY-drag.y;camera();});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('#scene').addEventListener(event,()=>drag=null);
all('[data-step]').forEach(b=>b.onclick=()=>go(Number(b.dataset.step)));
(async()=>{
 try{const row=await S.read(project,game,id);if(row){const data=H.safe(row.data);if(data)s=data;else {saveBlocked=true;id=S.randomId();}}else if(id!=='aktuelles-gehege'){id='aktuelles-gehege';const fallback=await S.read(project,game,id);if(fallback)s=H.safe(fallback.data)||s;}}catch{saveBlocked=true;}
 liveReady=true;render();if(q.has('hilfe'))$('#help').click();else if(s.stage===0&&!introSeen())welcomeAndy();
})();
})();
