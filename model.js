(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;else root.HamsterHome=api;})(globalThis,()=>{
'use strict';
const species={
 dsungare:{name:'Dsungarischer Zwerghamster',area:6000,width:50,height:50,depth:25,wheel:27,sand:[30,25],color:'#a9a8b2',tip:'Tiefe Einstreu ist wichtiger als eine zweite Etage: Hier kann dein Hamster Gänge buddeln.'},
 robo:{name:'Roborowski-Zwerghamster',area:6000,width:50,height:50,depth:25,wheel:25,sand:[0,0],color:'#c49465',tip:'Roborowskis bekommen in diesem Spiel eine ganze Sandzone: mindestens ein Drittel des Bodens.'},
 gold:{name:'Goldhamster',area:10000,width:60,height:60,depth:30,wheel:30,sand:[30,25],color:'#d69244',tip:'Für Goldhamster planen wir im Spiel extra großzügig: mit einem Quadratmeter am Stück und einem großen Rad.'}
};
const furniture={
 house:{name:'Mehrkammernhaus',icon:'house',tip:'Ein Haus mit mehreren dunklen Kammern bietet getrennte Schlaf- und Vorratsplätze.'},
 wheel:{name:'Laufrad',icon:'wheel',tip:'Eine durchgehende Lauffläche ohne Sprossen schützt die Pfoten. Im passenden Rad bleibt der Rücken beim Laufen gerade.'},
 sand:{name:'Sandbad',icon:'sand',tip:'Im Sand kann sich der Hamster wälzen und sein Fell pflegen. Das ist kein Wasserbad.'},
 hide:{name:'Verstecke',icon:'hide',tip:'Kork und Keramik geben deinem Hamster Deckung auf dem Weg durchs Gehege.'},
 water:{name:'Wassernapf',icon:'water',tip:'Auch Hamster brauchen jederzeit frisches Trinkwasser, in einem standfesten flachen Napf.'}
};
const positions=['Hinten links','Hinten Mitte','Hinten rechts','Vorne links','Vorne Mitte','Vorne rechts'];
const fitting={house:[24,18],hide:[17,12],water:[8,8]};
const initial=()=>({version:1,species:'dsungare',view:'2d',stage:0,length:100,width:50,height:50,depth:15,vent:false,stands:false,diameter:20,sandSize:'small',slots:Array(6).fill(null),moved:false});
function safe(s){
 const ints={length:[60,220],width:[35,120],height:[40,100],depth:[5,55],diameter:[18,36],stage:[0,3]};
 if(!s||s.version!==1||!Object.hasOwn(species,s.species)||!['2d','3d'].includes(s.view)||!['small','large','zone'].includes(s.sandSize)||!['vent','stands','moved'].every(k=>typeof s[k]==='boolean'))return null;
 if(!Object.entries(ints).every(([k,[lo,hi]])=>Number.isInteger(s[k])&&s[k]>=lo&&s[k]<=hi))return null;
 if(!Array.isArray(s.slots)||s.slots.length!==6)return null;
 for(let i=0;i<6;i++)if(!(i in s.slots)||(s.slots[i]!==null&&!Object.hasOwn(furniture,s.slots[i])))return null;
 const used=s.slots.filter(Boolean);if(new Set(used).size!==used.length)return null;
 const out=Object.fromEntries(Object.keys(initial()).map(k=>[k,k==='slots'?[...s.slots]:s[k]]));
 if(out.moved&&checks(out).some(c=>!c.ok))return null;
 if(out.stage===3&&!out.moved)return null;
 return out;
}
function checks(s){
 const a=species[s.species],col=s.slots.indexOf('sand')%3,zone=s.sandSize==='zone';
 const wide=s.width>=a.width&&s.length>=100&&s.length*s.width>=a.area;
 const sizes={...fitting,wheel:[s.diameter,14],sand:s.sandSize==='small'?[18,16]:[30,25]};
 const fit=s.slots.every((item,i)=>!item||(item==='sand'&&zone)||sizes[item][0]<=s.length/3&&sizes[item][1]<=s.width/2);
 return [
  {step:1,ok:wide,title:'Zusammenhängende Grundfläche',tip:`Mindestens ${(a.area/10000).toLocaleString('de-DE',{minimumFractionDigits:2})} m², ${a.width} cm breit und 100 cm lang. Etagen zählen nicht mit.`},
  {step:1,ok:s.height>=a.height&&s.height-s.depth>=15,title:'Gehegehöhe',tip:`Mindestens ${a.height} cm Höhe und Platz über der Einstreu. Das Laufrad steht in einer abgesenkten, gesicherten Ecke.`},
  {step:1,ok:s.vent,title:'Belüftung und Abdeckung',tip:'Wähle die gut belüftete, gesicherte Gitterabdeckung statt eines geschlossenen Deckels.'},
  {step:2,ok:s.depth>=a.depth,title:'Grabfähige Einstreu',tip:`Plane mindestens ${a.depth} cm im Buddelbereich ein. Sand- und Radecke sind separate Bereiche.`},
  {step:2,ok:Object.keys(furniture).every(k=>s.slots.includes(k)),title:'Alle fünf Dinge eingerichtet',tip:'Mehrkammernhaus, Laufrad, Sandbad, Verstecke und Wassernapf gehören ins Gehege.'},
  {step:2,ok:s.stands,title:'Schwere Einrichtung gesichert',tip:'Stell Haus, Rad und Sandbad auf standfeste Stelzen oder Plattformen, damit beim Buddeln nichts einsackt.'},
  {step:2,ok:s.diameter>=a.wheel&&s.diameter+5<=s.height,title:'Passendes Laufrad',tip:`Wähle eine geschlossene Lauffläche und mindestens ${a.wheel} cm Innendurchmesser.`},
  {step:2,ok:s.species==='robo'?zone:s.sandSize!=='small',title:'Groß genug zum Sandbaden',tip:s.species==='robo'?'Wähle die Sandzone über ein Drittel der Fläche. In dieser Spalte darf nichts anderes stehen.':`Nimm die große Sandschale (${a.sand.join(' × ')} cm) oder die Sandzone.`},
  {step:2,ok:fit&&(!zone||col<0||s.slots.every((item,i)=>i%3!==col||item===null||item==='sand')),title:'Platz für die Einrichtung',tip:'Die große Sandzone braucht eine freie Spalte. Alle anderen Dinge müssen in ihren Stellplatz passen.'}
 ];
}
function place(s,item,i){
 if(s.moved||!Object.hasOwn(furniture,item)||!Number.isInteger(i)||i<0||i>5)return false;
 const old=s.slots.indexOf(item), target=s.slots[i];
 if(old===i)return true;
 if(target&&old<0)return false;
 const next=[...s.slots]; if(old>=0)next[old]=target; next[i]=item;
 const sand=next.indexOf('sand');if(s.sandSize==='zone'&&sand>=0&&next[(sand+3)%6])return false;
 s.slots=next; return true;
}
return {species,furniture,positions,initial,safe,checks,place};
});
