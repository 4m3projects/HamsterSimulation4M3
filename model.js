(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;else root.HamsterHome=api;})(globalThis,()=>{
'use strict';
const species={
 dsungare:{name:'Dsungarischer Zwerghamster',area:6000,width:50,height:50,preset:[120,50,50],depth:25,wheel:27,sand:[20,20],color:'#a9a8b2',tip:'Tiefe Einstreu ist wichtiger als eine zweite Etage: Hier kann dein Hamster Gänge buddeln.'},
 robo:{name:'Roborowski-Zwerghamster',area:6000,width:50,height:50,preset:[120,50,50],depth:25,wheel:25,sand:[50,40],color:'#c49465',tip:'Roborowskis brauchen viel Sand. Eine große Sandzone oder mehrere passende Schalen lassen sich getrennt vom Buddelbereich einrichten.'},
 gold:{name:'Goldhamster',area:10000,width:60,height:60,preset:[160,65,60],depth:30,wheel:30,sand:[30,25],color:'#d69244',tip:'Für Goldhamster planen wir im Spiel extra großzügig: mit über einem Quadratmeter am Stück und einem großen Rad.'}
};
const furniture={
 house:{name:'Mehrkammernhaus',icon:'house',tip:'Ein Haus mit mehreren dunklen Kammern bietet getrennte Schlaf- und Vorratsplätze.'},
 wheel:{name:'Laufrad',icon:'wheel',tip:'Eine durchgehende Lauffläche ohne Sprossen schützt die Pfoten. Im passenden Rad bleibt der Rücken beim Laufen gerade.'},
 sand:{name:'Sandbad',icon:'sand',tip:'Im Sand kann sich der Hamster wälzen und sein Fell pflegen. Das ist kein Wasserbad.'},
 sand2:{name:'Zweite Sandschale',icon:'sand',tip:'Diese Sandschale hat 25 × 40 cm Innenfläche und lässt sich getrennt vom ersten Sandbad aufstellen.'},
 sand3:{name:'Zusätzliche Sandschale',icon:'sand',tip:'Diese kleine Zusatzschale bietet freiwillig mehr Sandfläche. Die tiefe Einstreu bleibt getrennt.'},
 hide:{name:'Verstecke',icon:'hide',tip:'Kork und Keramik geben deinem Hamster Deckung auf dem Weg durchs Gehege.'},
 hide2:{name:'Keramikversteck 2',icon:'hide',tip:'Ein zweites Versteck gibt unterwegs Deckung.'},
 hide3:{name:'Keramikversteck 3',icon:'hide',tip:'Verteile Verstecke so, dass zwischen ihnen Wege frei bleiben.'},
 cork:{name:'Korkgang mit Höhle',icon:'cork',tip:'Eine hohle Korkrinde führt nach unten in eine geschützte Kammer. Die Ebene darüber steht stabil und der Eingang bleibt frei.'},
 ceramic:{name:'Keramikplatte',icon:'ceramic',tip:'Die glatte Keramikplatte bietet einen kühleren Ruheplatz. Stell sie kippsicher hin und lass deinem Hamster die Wahl.'},
 slate:{name:'Schieferplatte',icon:'slate',tip:'Wähle flachen, kantenfreien Schiefer und sichere ihn auf einer festen Unterlage. Sie bietet eine raue Fläche zum Darüberlaufen.'},
 digbox:{name:'Buddelbox am Glas',icon:'digbox',tip:'In der Box bleibt Maisspindelgranulat getrennt von der tiefen Einstreu. Stelle die Schauseite direkt an die geschlossene Frontscheibe, ohne Spalt. So kannst du beim Buddeln zuschauen.'},
 hazel:{name:'Haselnusszweig',icon:'hazel',tip:'Nimm nur sicher bestimmte, unbehandelte Hasel von sauberer Herkunft. Glätte scharfe Enden und entferne abstehende Spitzen, damit beim Buddeln nichts in die Augen ragt. Kein verschimmeltes, morsches oder verschmutztes Holz.'},
 water:{name:'Wassernapf',icon:'water',tip:'Auch Hamster brauchen jederzeit frisches Trinkwasser, in einem standfesten flachen Napf.'}
};
const cols=4,rows=3,count=cols*rows;
const positions=Array.from({length:count},(_,i)=>['Hinten','Mitte','Vorne'][Math.floor(i/cols)]+' '+['links','halb links','halb rechts','rechts'][i%cols]);
const required=['house','wheel','sand','hide','water'];
const offers=[
 {name:'Kompakt',size:[100,50,50]}, {name:'Zwergenheim',size:[120,50,50]},
 {name:'Breites Gehege',size:[120,60,60]}, {name:'Großes Gehege',size:[160,65,60]},
 {name:'Extra viel Platz',size:[180,70,65]}
];
const heavy=['house','wheel','sand','sand2','sand3','hide','hide2','hide3','cork','ceramic','slate','digbox'];
const sandOptions={small:{name:'Kleine Sandschale',size:[18,16],depth:3},dwarf:{name:'Sandbad für Zwerghamster',size:[20,20],depth:5},large:{name:'Große Sandschale',size:[30,25],depth:10},tray:{name:'Erste Sandschale für Roborowski',size:[25,40],depth:7},pair:{name:'Zwei Sandschalen für Roborowski (alter Spielstand)',size:[50,40],depth:7},zone:{name:'Sandzone im Gehege',size:null,depth:7}};
const products=Object.fromEntries([
 ...offers.map((offer,i)=>({id:'cage-'+i,key:'cage',category:'cages',name:offer.name,offer})),
 ...[20,25,27,30,32].map(diameter=>({id:'wheel-'+diameter,key:'wheel',category:'wheels',name:`Laufrad Ø ${diameter} cm`,diameter})),
 {id:'wheel-bars',key:'wheel',category:'wheels',name:'Laufrad mit Sprossen',reject:'Zwischen den Sprossen können Pfoten hängen bleiben. Wähle eine geschlossene Lauffläche.'},
 ...Object.entries(sandOptions).map(([sandSize,v])=>({id:'sand-'+sandSize,key:'sand',category:'sand',name:v.name,sandSize,legacy:sandSize==='pair'})),
 {id:'sand-tray-second',key:'sand2',category:'sand',name:'Zweite Sandschale für Roborowski',roboOnly:true},
 {id:'sand-tray-extra',key:'sand3',category:'sand',name:'Zusätzliche Sandschale (20 × 20 cm)'},
 {id:'bedding-safe',key:'bedding',category:'fittings',name:'Grabfähige, staubarme Einstreu'},
 {id:'bedding-scent',key:'bedding',category:'fittings',name:'Parfümierte Einstreu',reject:'Nimm unparfümierte, staubarme Einstreu, in der Gänge halten.'},
 ...Object.entries(furniture).filter(([key])=>!['wheel','sand','sand2','sand3'].includes(key)).map(([key,f])=>({id:'item-'+key,key,category:'fittings',name:f.name}))
].map(p=>[p.id,p]));
const needs=['cage',...required,'bedding'];
const initial=()=>({version:3,species:'dsungare',view:'2d',stage:0,length:120,width:50,height:50,depth:25,vent:false,owned:[],supports:[],bedding:false,diameter:20,sandSize:'small',slots:Array(count).fill(null),waterOnHouse:false,moved:false,purchasedHousing:false,purchasedBedding:false,cart:[]});
function applyPreset(s){[s.length,s.width,s.height]=species[s.species].preset;}
function owned(s,key){
 if(key==='cage')return s.purchasedHousing;
 if(key==='bedding')return s.purchasedBedding;
 return s.owned.includes(key);
}
function offered(s,p){
 if(!p||s.moved)return 'Hier kann gerade nichts bestellt werden.';
 if(p.reject)return p.reject;
 const a=species[s.species];
 if(p.offer){
  const [length,width,height]=p.offer.size;
  if(length*width<a.area||width<a.width||length<100)return `Da fehlt Platz. Im Spiel braucht dein Hamster mindestens ${(a.area/10000).toLocaleString('de-DE',{minimumFractionDigits:2})} m² Grundfläche am Stück und ${a.width} cm Breite.`;
  if(height<a.height)return `Das Gehege ist zu niedrig. Plane mindestens ${a.height} cm Innenhöhe ein.`;
 }
 if(p.diameter&&p.diameter<a.wheel)return `Das Rad ist zu klein. Für diese Hamsterart planen wir mindestens ${a.wheel} cm Innendurchmesser ein, damit der Rücken beim Laufen gerade bleibt.`;
 if((p.roboOnly||p.sandSize==='tray')&&s.species!=='robo')return 'Dieses Schalenpaar ist für den Roborowski-Bauplan gedacht. Für deine Hamsterart findest du passende Einzelschalen im Regal.';
 if(p.sandSize&&p.sandSize!=='tray'&&!sandFits(s,p.sandSize))return s.species==='robo'?'Für Roborowskis ist diese Schale allein zu klein. Nimm zwei passende Schalen oder eine große, getrennte Sandzone.':`In der Schale fehlt Platz zum Wälzen. Wähle im Spiel mindestens ${a.sand.join(' × ')} cm für diese Hamsterart.`;
 return '';
}
function addToCart(s,id){
 const p=Object.hasOwn(products,id)?products[id]:null;
 const reason=offered(s,p);if(reason)return {ok:false,reason};
 s.cart=[...s.cart.filter(x=>products[x].key!==p.key),id];
 return {ok:true};
}
function removeFromCart(s,id){
 if(s.moved||!s.cart.includes(id))return false;
 s.cart=s.cart.filter(x=>x!==id);return true;
}
function orderCart(s){
 if(!s.cart.length)return {ok:false,reason:'Der Warenkorb ist leer.'};
 const order=s.cart.map(id=>products[id]), issue=order.map(p=>offered(s,p)).find(Boolean);
 if(issue)return {ok:false,reason:issue};
 const next={...s,owned:[...s.owned],slots:[...s.slots],supports:[...s.supports]};
 for(const p of order){
  if(p.offer){[next.length,next.width,next.height]=p.offer.size;next.vent=true;next.purchasedHousing=true;next.bedding=false;}
  else if(p.key==='bedding'){next.purchasedBedding=true;}
  else {
   if(!next.owned.includes(p.key))next.owned.push(p.key);
   const replaced=p.diameter&&p.diameter!==next.diameter||p.sandSize&&p.sandSize!==next.sandSize;
   if(replaced){remove(next,p.key);next.bedding=false;}
   if(p.diameter)next.diameter=p.diameter;
   if(p.sandSize)next.sandSize=p.sandSize;
  }
 }
 if(order.some(p=>p.offer)&&s.purchasedHousing&&!layout(next).ok)return {ok:false,reason:'Deine Einrichtung passt nicht in dieses Gehege. Räume die betroffenen Stellplätze frei oder wähle ein größeres Gehege.'};
 const n=order.length;
 Object.assign(s,next,{cart:[]});
 return {ok:true,n};
}
function bought(s,p){
 if(!owned(s,p.key)||p.reject)return false;
 if(p.offer)return p.offer.size.every((n,i)=>n===[s.length,s.width,s.height][i]);
 if(p.diameter)return p.diameter===s.diameter;
 if(p.sandSize)return p.sandSize===s.sandSize;
 return true;
}
function shoppingList(s){
 const needsTwo=s.species==='robo'&&(s.sandSize==='tray'||s.cart.includes('sand-tray'));
 return (needsTwo?[...needs,'sand2']:needs).map(key=>{
  const label=key==='cage'?'Passendes Gehege':key==='bedding'?'Grabfähige Einstreu':furniture[key].name;
  let have=owned(s,key);
  if(key==='cage'&&have){const prev={size:[s.length,s.width,s.height]};have=s.vent&&!offered(s,{offer:prev});}
  if(key==='wheel'&&have)have=s.diameter>=species[s.species].wheel;
  if(key==='sand'&&have)have=s.species==='robo'&&s.sandSize==='tray'||sandFits(s,s.sandSize);
  const cartKey=s.cart.find(id=>products[id].key===key);
  return {key,label,have,pending:Boolean(!have&&cartKey&&!offered(s,products[cartKey])),
   category:key==='cage'?'cages':key==='wheel'?'wheels':['sand','sand2','sand3'].includes(key)?'sand':'fittings'};
 });
}

function sandFits(s,key){
 const o=sandOptions[key],a=species[s.species];
 if(!o||!a)return false;
 return key==='zone'?s.species!=='robo'||s.length*s.width/3>=2000:o.size[0]>=a.sand[0]&&o.size[1]>=a.sand[1];
}
function sandArea(s){
 const available=s.slots.includes('sand');
 const shape=sandOptions[s.sandSize]?.size;
 const zone=s.sandSize==='zone';
 const main=available?(zone?Math.floor(s.length*s.width/3):shape?shape[0]*shape[1]:0):0;
 return main+(s.slots.includes('sand2')?1000:0)+(s.slots.includes('sand3')?400:0);
}
function sandComplete(s){
 return s.species==='robo'?s.slots.includes('sand')&&sandArea(s)>=2000:sandFits(s,s.sandSize);
}
function itemSize(s,item){
 if(item==='sand')return sandOptions[s.sandSize]?.size||null;
 if(item==='sand2')return [25,40];
 if(item==='sand3')return [20,20];
 const large=s.species==='gold';
 return ({house:large?[32,22]:[24,18],wheel:[s.diameter,14],hide:[17,12],hide2:[17,12],hide3:[17,12],cork:[32,14],ceramic:[18,15],slate:[21,13],digbox:[28,14],hazel:[24,12],water:[8,8]})[item]||null;
}
function footprint(s,item,i){
 const row=Math.floor(i/cols),col=i%cols;
 if(item==='sand'&&s.sandSize==='zone')return Array.from({length:cols},(_,j)=>row*cols+j);
 if(item==='digbox'&&row!==rows-1)return null;
 const size=itemSize(s,item);
 if(!size)return null;
 const n=Math.ceil(size[0]/(s.length/cols)),m=Math.ceil(size[1]/(s.width/rows));
 if(col+n>cols||row+m>rows)return null;
 return Array.from({length:n*m},(_,j)=>(row+Math.floor(j/n))*cols+col+j%n);
}
function layout(s){
 const cells=Array(count).fill(null);
 let ok=true;
 for(let i=0;i<count;i++){
  const item=s.slots[i];if(!item)continue;
  const area=footprint(s,item,i);
  if(!area||i!==area[0]){ok=false;cells[i]??={item,i};continue;}
  for(const cell of area){if(cells[cell])ok=false;else cells[cell]={item,i};}
 }
 return {cells,ok};
}
function onRoof(s){
 if(s.moved||!s.purchasedHousing||!owned(s,'water')||!s.slots.includes('house'))return false;
 s.slots=s.slots.map(k=>k==='water'?null:k);s.waterOnHouse=true;s.bedding=false;return true;
}
function remove(s,item){
 if(s.moved)return false;
 const i=s.slots.indexOf(item);
 if(i<0&&!(item==='water'&&s.waterOnHouse))return false;
 if(i>=0)s.slots[i]=null;
 s.supports=s.supports.filter(k=>k!==item);
 if(item==='house'||item==='water')s.waterOnHouse=false;
 s.bedding=false;return true;
}
function support(s,item){
 if(s.moved||!heavy.includes(item)||!s.slots.includes(item))return false;
 if(!s.supports.includes(item))s.supports.push(item);
 return true;
}
function prepared(s){return checks(s).filter(c=>c.step<3).every(c=>c.ok);}
function spread(s){
 if(s.stage!==3||s.moved||!prepared(s)||!checks(s).filter(c=>c.step===3&&c.kind!=='spread').every(c=>c.ok))return false;
 s.bedding=true;return true;
}
function migrate(s){
 if(s?.version===2)return {...s,version:3,cart:[],purchasedHousing:s.stage>=2||s.vent===true||s.slots?.some?.(Boolean),purchasedBedding:s.stage>=3||s.bedding===true};
 if(s?.version!==1)return s;
 if(!Number.isInteger(s.stage)||s.stage<0||s.stage>3||typeof s.stands!=='boolean'||typeof s.moved!=='boolean')return null;
 if(!Array.isArray(s.slots)||s.slots.length!==6)return null;
 const n={...s,version:3,stage:s.moved?4:s.stage,supports:[],bedding:false,waterOnHouse:false,owned:[],slots:Array(count).fill(null),moved:false,cart:[],purchasedHousing:s.stage>=2||s.vent===true,purchasedBedding:s.stage>=3};
 if(s.length===100&&s.width===50&&s.height===50&&Object.hasOwn(species,s.species))applyPreset(n);
 if(!Object.hasOwn(species,n.species))return null;
 const old=[...new Set(s.slots.filter(k=>required.includes(k)))];n.owned=[...old];if(old.length)n.purchasedHousing=true;
 // Larger items now reserve their true grid footprint; find a clash-free layout.
 old.sort((a,b)=>['sand','house','wheel','hide','water'].indexOf(a)-['sand','house','wheel','hide','water'].indexOf(b));
 function fit(j){
  if(j===old.length)return true;
  const item=old[j];
  for(let i=0;i<count;i++)if(place(n,item,i)){
   if(fit(j+1))return true;
   remove(n,item);
  }
  return item==='water'&&onRoof(n);
 }
 if(!fit(0))for(const item of old)for(let i=0;i<count;i++)if(place(n,item,i))break;
 if(s.stands)n.supports=heavy.filter(k=>n.slots.includes(k));
 if(s.moved){n.stage=3;n.bedding=spread(n);if(n.bedding){n.stage=4;n.moved=true;}else n.stage=2;}
 return n;
}
function safe(s){
 s=migrate(s);
 const ints={length:[60,220],width:[35,120],height:[40,100],depth:[5,55],diameter:[18,36],stage:[0,4]};
 if(!s||s.version!==3||!Object.hasOwn(species,s.species)||!['2d','3d','front','back','left','right'].includes(s.view)||!Object.hasOwn(sandOptions,s.sandSize)||!['vent','bedding','waterOnHouse','moved','purchasedHousing','purchasedBedding'].every(k=>typeof s[k]==='boolean'))return null;
 if(!Object.entries(ints).every(([k,[lo,hi]])=>Number.isInteger(s[k])&&s[k]>=lo&&s[k]<=hi))return null;
 if(!Array.isArray(s.slots)||s.slots.length!==count)return null;
 for(let i=0;i<count;i++)if(!(i in s.slots)||(s.slots[i]!==null&&!Object.hasOwn(furniture,s.slots[i])))return null;
 if(!Array.isArray(s.cart)||s.cart.length>needs.length+Object.keys(furniture).length||Array.from(s.cart).some(id=>!Object.hasOwn(products,id)))return null;
 if(new Set(s.cart.map(id=>products[id].key)).size!==s.cart.length)return null;
 const used=s.slots.filter(Boolean);if(new Set(used).size!==used.length||(s.waterOnHouse&&(!used.includes('house')||used.includes('water'))))return null;
 if(!Array.isArray(s.supports)||s.supports.length>heavy.length||new Set(s.supports).size!==s.supports.length||Array.from(s.supports).some(k=>!heavy.includes(k)||!used.includes(k)))return null;
 const owned=s.owned===undefined?[...used,...(s.waterOnHouse?['water']:[])]:s.owned;
 if(!Array.isArray(owned)||owned.length>Object.keys(furniture).length||new Set(owned).size!==owned.length||Array.from(owned).some(k=>!Object.hasOwn(furniture,k)))return null;
 const out=Object.fromEntries(Object.keys(initial()).map(k=>[k,['slots','supports','cart'].includes(k)?[...s[k]]:s[k]]));
 out.owned=[...new Set([...owned,...used,...(s.waterOnHouse?['water']:[])])];
 if(!out.purchasedHousing&&(out.stage>=2||used.length||out.waterOnHouse))return null;
 if(out.moved&&checks(out).some(c=>!c.ok))return null;
 if((out.stage===4)!==out.moved)return null;
 return out;
}
function checks(s){
 const a=species[s.species];
 const wide=s.width>=a.width&&s.length>=100&&s.length*s.width>=a.area;
 const fit=layout(s).ok;
 return [
  {step:1,ok:s.purchasedHousing,title:'Gehege bestellt',tip:'Lege ein passendes Gehege in den Warenkorb und bestelle es, bevor du den Bauplan öffnen kannst.'},
  {step:1,ok:wide,title:'Zusammenhängende Grundfläche',tip:`Mindestens ${(a.area/10000).toLocaleString('de-DE',{minimumFractionDigits:2})} m² am Stück, zum Beispiel ${a.preset.join(' × ')} cm innen. Etagen zählen nicht mit.`},
  {step:1,ok:s.height>=a.height,title:'Gehegehöhe',tip:`Mindestens ${a.height} cm Innenhöhe. Das Laufrad steht in einer eigenen, gesicherten Ecke.`},
  {step:1,ok:s.vent,title:'Belüftung und Abdeckung',tip:'Wähle die gut belüftete, gesicherte Gitterabdeckung statt eines geschlossenen Deckels.'},
  {step:2,ok:required.every(k=>s.slots.includes(k)||(k==='water'&&s.waterOnHouse)),title:'Alle fünf Dinge eingerichtet',tip:'Mehrkammernhaus, Laufrad, Sandbad, Verstecke und Wassernapf gehören ins Gehege.'},
  {step:2,ok:heavy.every(k=>!s.slots.includes(k)||s.supports.includes(k)),title:'Schwere Einrichtung gesichert',tip:'Wähle Haus, Laufrad, Sandbad und das Keramikversteck nacheinander und setze sie auf standsichere Stützen, bevor die Einstreu hineinkommt.'},
  {step:2,ok:s.diameter>=a.wheel&&s.diameter+5<=s.height,title:'Passendes Laufrad',tip:`Wähle eine geschlossene Lauffläche und mindestens ${a.wheel} cm Innendurchmesser.`},
  {step:2,ok:sandComplete(s),title:'Groß genug zum Sandbaden',tip:s.species==='robo'?'Plane im Spiel mindestens 2.000 cm² Sandfläche ein. Du kannst zwei Schalen mit je 25 × 40 cm getrennt aufstellen. Danach darf freiwillig noch mehr Sand dazu.':`Wähle ein Sandbad ab ${a.sand.join(' × ')} cm oder eine Sandzone.`},
  {step:2,ok:fit,title:'Platz für die Einrichtung',tip:'Größere Dinge brauchen mehrere freie Felder. Für die große Sandzone muss die Reihe frei sein.'},
  {step:3,ok:s.purchasedBedding,title:'Einstreu bestellt',tip:'Kaufe grabfähige, unparfümierte Einstreu im Laden und schließe die Bestellung ab.'},
  {step:3,ok:s.depth>=a.depth&&s.height-s.depth>=15,title:'Grabfähige Einstreu',tip:`Mindestens ${a.depth} cm tief im zusammenhängenden Buddelbereich. Lass Platz nach oben und halte Rad und Sandzone frei.`},
  {step:3,kind:'spread',ok:s.bedding,title:'Einstreu ist verteilt',tip:'Tippe auf „Einstreu verteilen“. Schau, wie der Boden sich füllt und die Stützen darunter verschwinden.'}
 ];
}
function place(s,item,i){
 if(s.moved||!s.purchasedHousing||!Object.hasOwn(furniture,item)||!owned(s,item)||!Number.isInteger(i)||i<0||i>=count)return false;
 const area=footprint(s,item,i);if(!area)return false;
 const anchor=area[0],old=s.slots.indexOf(item);
 if(old===anchor)return true;
 if(s.slots[anchor]&&s.slots[anchor]!==item)return false;
 const occupied=layout(s).cells;
 if(area.some(k=>occupied[k]&&occupied[k].item!==item))return false;
 const next=[...s.slots]; if(old>=0)next[old]=null;next[anchor]=item;
 const trial={...s,slots:next};
 // A resize can invalidate multiple old placements. Allow one repair at a time.
 const nextCells=layout(trial);
 if(!nextCells.cells[anchor]||nextCells.cells[anchor].item!==item)return false;
 s.slots=next; if(item==='water')s.waterOnHouse=false;s.bedding=false;return true;
}
return {species,furniture,positions,heavy,initial,applyPreset,safe,checks,place,prepared,spread,layout,footprint,onRoof,remove,support,offers,products,sandOptions,needs,owned,bought,offered,addToCart,removeFromCart,orderCart,shoppingList,itemSize,sandArea};
});
