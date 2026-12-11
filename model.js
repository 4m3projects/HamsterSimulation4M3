(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;else root.HamsterHome=api;})(globalThis,()=>{
'use strict';
const species={
 dsungare:{name:'Dsungarischer Zwerghamster',area:6000,width:50,height:50,preset:[120,50,50],depth:25,wheel:27,sand:[30,25],color:'#a9a8b2',tip:'Tiefe Einstreu ist wichtiger als eine zweite Etage: Hier kann dein Hamster Gänge buddeln.'},
 robo:{name:'Roborowski-Zwerghamster',area:6000,width:50,height:50,preset:[120,50,50],depth:25,wheel:25,sand:[0,0],color:'#c49465',tip:'Roborowskis bekommen in diesem Spiel eine ganze Sandzone: mindestens ein Drittel des Bodens.'},
 gold:{name:'Goldhamster',area:10000,width:60,height:60,preset:[160,65,60],depth:30,wheel:30,sand:[30,25],color:'#d69244',tip:'Für Goldhamster planen wir im Spiel extra großzügig: mit über einem Quadratmeter am Stück und einem großen Rad.'}
};
const furniture={
 house:{name:'Mehrkammernhaus',icon:'house',tip:'Ein Haus mit mehreren dunklen Kammern bietet getrennte Schlaf- und Vorratsplätze.'},
 wheel:{name:'Laufrad',icon:'wheel',tip:'Eine durchgehende Lauffläche ohne Sprossen schützt die Pfoten. Im passenden Rad bleibt der Rücken beim Laufen gerade.'},
 sand:{name:'Sandbad',icon:'sand',tip:'Im Sand kann sich der Hamster wälzen und sein Fell pflegen. Das ist kein Wasserbad.'},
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
const heavy=['house','wheel','sand','hide','hide2','hide3','cork','ceramic','slate','digbox'];
const initial=()=>({version:2,species:'dsungare',view:'2d',stage:0,length:120,width:50,height:50,depth:25,vent:false,owned:[],supports:[],bedding:false,diameter:20,sandSize:'small',slots:Array(count).fill(null),waterOnHouse:false,moved:false});
function applyPreset(s){[s.length,s.width,s.height]=species[s.species].preset;}
function enclosureOffer(s,offer,commit=false){
 if(s.moved||!offers.includes(offer))return {ok:false,reason:'Dieses Gehege ist gerade nicht verfügbar.'};
 const [length,width,height]=offer.size;
 const trial={...s,length,width,height,vent:true};
 const miss=checks(trial).find(c=>c.step===1&&!c.ok);
 if(miss)return {ok:false,reason:miss.tip};
 if(commit){Object.assign(s,{length,width,height,vent:true,bedding:false});}
 return {ok:true};
}
function acquire(s,item){
 if(s.moved||!Object.hasOwn(furniture,item))return false;
 if(!s.owned.includes(item))s.owned=[...s.owned,item];
 return true;
}

function itemSize(s,item){
 if(item==='sand'&&s.sandSize==='zone')return null;
 const large=s.species==='gold';
 return ({house:large?[32,22]:[24,18],sand:s.sandSize==='small'?[18,16]:[30,25],wheel:[s.diameter,14],hide:[17,12],hide2:[17,12],hide3:[17,12],cork:[32,14],ceramic:[18,15],slate:[21,13],digbox:[28,14],hazel:[24,12],water:[8,8]})[item]||null;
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
 if(s.moved||!s.slots.includes('house'))return false;
 s.slots=s.slots.map(k=>k==='water'?null:k);acquire(s,'water');s.waterOnHouse=true;s.bedding=false;return true;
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
 if(s?.version!==1)return s;
 if(!Number.isInteger(s.stage)||s.stage<0||s.stage>3||typeof s.stands!=='boolean'||typeof s.moved!=='boolean')return null;
 if(!Array.isArray(s.slots)||s.slots.length!==6)return null;
 const n={...s,version:2,stage:s.moved?4:s.stage,supports:[],bedding:false,waterOnHouse:false,owned:[],slots:Array(count).fill(null),moved:false};
 if(s.length===100&&s.width===50&&s.height===50&&Object.hasOwn(species,s.species))applyPreset(n);
 if(!Object.hasOwn(species,n.species))return null;
 const old=[...new Set(s.slots.filter(k=>required.includes(k)))];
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
 if(!s||s.version!==2||!Object.hasOwn(species,s.species)||!['2d','3d','front','back','left','right'].includes(s.view)||!['small','large','zone'].includes(s.sandSize)||!['vent','bedding','waterOnHouse','moved'].every(k=>typeof s[k]==='boolean'))return null;
 if(!Object.entries(ints).every(([k,[lo,hi]])=>Number.isInteger(s[k])&&s[k]>=lo&&s[k]<=hi))return null;
 if(!Array.isArray(s.slots)||s.slots.length!==count)return null;
 for(let i=0;i<count;i++)if(!(i in s.slots)||(s.slots[i]!==null&&!Object.hasOwn(furniture,s.slots[i])))return null;
 const used=s.slots.filter(Boolean);if(new Set(used).size!==used.length||(s.waterOnHouse&&(!used.includes('house')||used.includes('water'))))return null;
 if(!Array.isArray(s.supports)||s.supports.length>heavy.length||new Set(s.supports).size!==s.supports.length||Array.from(s.supports).some(k=>!heavy.includes(k)||!used.includes(k)))return null;
 const owned=s.owned===undefined?[...used,...(s.waterOnHouse?['water']:[])]:s.owned;
 if(!Array.isArray(owned)||owned.length>Object.keys(furniture).length||new Set(owned).size!==owned.length||Array.from(owned).some(k=>!Object.hasOwn(furniture,k)))return null;
 const out=Object.fromEntries(Object.keys(initial()).map(k=>[k,['slots','supports'].includes(k)?[...s[k]]:s[k]]));
 out.owned=[...new Set([...owned,...used,...(s.waterOnHouse?['water']:[])])];
 if(out.moved&&checks(out).some(c=>!c.ok))return null;
 if((out.stage===4)!==out.moved)return null;
 return out;
}
function checks(s){
 const a=species[s.species],zone=s.sandSize==='zone';
 const wide=s.width>=a.width&&s.length>=100&&s.length*s.width>=a.area;
 const fit=layout(s).ok;
 return [
  {step:1,ok:wide,title:'Zusammenhängende Grundfläche',tip:`Mindestens ${(a.area/10000).toLocaleString('de-DE',{minimumFractionDigits:2})} m² am Stück, zum Beispiel ${a.preset.join(' × ')} cm innen. Etagen zählen nicht mit.`},
  {step:1,ok:s.height>=a.height,title:'Gehegehöhe',tip:`Mindestens ${a.height} cm Innenhöhe. Das Laufrad steht in einer eigenen, gesicherten Ecke.`},
  {step:1,ok:s.vent,title:'Belüftung und Abdeckung',tip:'Wähle die gut belüftete, gesicherte Gitterabdeckung statt eines geschlossenen Deckels.'},
  {step:2,ok:required.every(k=>s.slots.includes(k)||(k==='water'&&s.waterOnHouse)),title:'Alle fünf Dinge eingerichtet',tip:'Mehrkammernhaus, Laufrad, Sandbad, Verstecke und Wassernapf gehören ins Gehege.'},
  {step:2,ok:heavy.every(k=>!s.slots.includes(k)||s.supports.includes(k)),title:'Schwere Einrichtung gesichert',tip:'Wähle Haus, Laufrad, Sandbad und das Keramikversteck nacheinander und setze sie auf standsichere Stützen, bevor die Einstreu hineinkommt.'},
  {step:2,ok:s.diameter>=a.wheel&&s.diameter+5<=s.height,title:'Passendes Laufrad',tip:`Wähle eine geschlossene Lauffläche und mindestens ${a.wheel} cm Innendurchmesser.`},
  {step:2,ok:s.species==='robo'?zone:s.sandSize!=='small',title:'Groß genug zum Sandbaden',tip:s.species==='robo'?'Wähle die Sandzone über ein Drittel der Fläche. In dieser Reihe darf nichts anderes stehen.':`Nimm die große Sandschale (${a.sand.join(' × ')} cm) oder die Sandzone.`},
  {step:2,ok:fit,title:'Platz für die Einrichtung',tip:'Größere Dinge brauchen mehrere freie Felder. Für eine Sandzone muss die ganze Reihe frei sein.'},
  {step:3,ok:s.depth>=a.depth&&s.height-s.depth>=15,title:'Grabfähige Einstreu',tip:`Mindestens ${a.depth} cm tief im zusammenhängenden Buddelbereich. Lass Platz nach oben und halte Rad und Sandzone frei.`},
  {step:3,kind:'spread',ok:s.bedding,title:'Einstreu ist verteilt',tip:'Tippe auf „Einstreu verteilen“. Schau, wie der Boden sich füllt und die Stützen darunter verschwinden.'}
 ];
}
function place(s,item,i){
 if(s.moved||!Object.hasOwn(furniture,item)||!Number.isInteger(i)||i<0||i>=count)return false;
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
 s.slots=next; acquire(s,item); if(item==='water')s.waterOnHouse=false;s.bedding=false;return true;
}
return {species,furniture,positions,heavy,initial,applyPreset,safe,checks,place,prepared,spread,layout,footprint,onRoof,remove,support,offers,enclosureOffer,acquire,itemSize};
});
