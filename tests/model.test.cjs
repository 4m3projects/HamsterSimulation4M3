const test=require('node:test'),assert=require('node:assert/strict'),H=require('../model');
function ready(key){
 const s=H.initial();Object.assign(s,{species:key,vent:true,depth:H.species[key].depth,diameter:H.species[key].wheel,sandSize:key==='robo'?'zone':'large',stage:3});H.applyPreset(s);
 const placements=key==='robo'?[['sand',0],['house',4],['wheel',5],['hide',6]]:[['sand',1],['house',4],['wheel',2],['hide',3]];
 for(const [item,i] of placements){assert.equal(H.place(s,item,i),true);assert.equal(H.support(s,item),true);}
 assert.equal(H.onRoof(s),true);
 assert.equal(H.spread(s),true);
 return s;
}
for(const key of Object.keys(H.species))test(key+' only enters a complete enclosure',()=>{
 const s=ready(key);assert.equal(H.checks(s).every(c=>c.ok),true);
 for(const partial of [{vent:false},{supports:[]},{length:80},{depth:12},{diameter:19},{sandSize:'small'},{bedding:false}]){
  assert.equal(H.checks({...s,...partial}).some(c=>!c.ok),true);
  assert.equal(H.safe({...s,...partial,moved:true,stage:4}),null);
 }
 assert.equal(H.safe({...s,moved:true,stage:4}).moved,true);
 assert.equal(H.checks({...s,length:100,width:50,height:50})[0].ok,false);
});
test('a narrow floor cannot be compensated by length or extra height',()=>{const s=ready('dsungare');s.width=35;s.length=220;s.height=100;assert.equal(H.checks(s)[0].ok,false);});
test('zone reserves a third, house more than bowl; neighbours are blocked',()=>{
 const s=ready('robo'),cells=H.layout(s).cells;
 assert.equal(cells.filter(c=>c?.item==='sand').length,4);
 assert.equal(cells.filter(c=>c?.item==='house').length,2);
 assert.equal(H.footprint(s,'water',2).length,1);
 assert.equal(H.place(s,'wheel',3),false);assert.equal(H.place(s,'hide2',8),false);
});
test('napf on roof frees floor and moves with the house',()=>{
 const s=ready('gold');assert.equal(s.slots.includes('water'),false);
 assert.equal(H.place(s,'water',9),true);assert.equal(s.waterOnHouse,false);
 assert.equal(H.onRoof(s),true);assert.equal(s.slots[9],null);
 assert.equal(H.remove(s,'house'),true);assert.equal(s.waterOnHouse,false);
});
test('supports must be installed before bedding and only for placed objects',()=>{
 const s=ready('robo');s.bedding=false;s.stage=2;assert.equal(H.spread(s),false);
 s.stage=3;s.supports=s.supports.filter(k=>k!=='house');assert.equal(H.spread(s),false);
 assert.equal(H.support(s,'slate'),false);assert.equal(H.support(s,'house'),true);assert.equal(H.spread(s),true);
});
test('optional equipment has usable footprints and reserves only its space',()=>{
 const s=ready('robo');assert.equal(H.place(s,'digbox',4),false);
 assert.equal(H.place(s,'digbox',9),true);assert.equal(H.place(s,'cork',10),true);
 assert.equal(H.place(s,'hide2',7),true);assert.equal(H.place(s,'slate',10),false);
 assert.equal(H.spread(s),false);for(const k of ['digbox','cork','hide2'])assert.equal(H.support(s,k),true);
 assert.equal(H.spread(s),true);assert.equal(H.layout(s).cells.filter(x=>x?.item==='digbox').length,1);
 for(const k of ['ceramic','slate'])assert.equal(H.footprint(s,k,7).length,1);
});
test('migrates completed v1 plans and stock dimensions without losing placed objects',()=>{
 for(const species of Object.keys(H.species)){
  const old={version:1,species,view:'2d',stage:3,length:species==='gold'?160:120,width:species==='gold'?65:50,height:species==='gold'?60:50,depth:30,vent:true,stands:true,diameter:30,sandSize:species==='robo'?'zone':'large',slots:['sand','house','wheel',null,'hide','water'],moved:true};
  const s=H.safe(old);assert.equal(s.moved,true);assert.equal(s.slots.filter(Boolean).length,5);
  assert.equal(s.bedding,true);assert.equal(s.stage,4);assert.equal(H.layout(s).ok,true);
  const draft=H.safe({...old,moved:false,stage:1,length:100,width:50,height:50,slots:Array(6).fill(null)});
  assert.equal(draft.length,H.species[species].preset[0]);assert.equal(draft.slots.length,12);
 }
});
test('rejects invalid snapshots, including unsupported roofs',()=>{
 const s=ready('robo');assert.equal(H.safe({...s,slots:Array(12)}),null);
 assert.equal(H.safe({...s,stage:4}),null);assert.equal(H.safe({...s,species:'__proto__'}),null);
 assert.equal(H.safe({...H.initial(),waterOnHouse:true}),null);
});
test('shop refuses the compact cage without modifying the current plan',()=>{
 const s=H.initial(),snapshot=JSON.stringify(s);
 assert.equal(H.enclosureOffer(s,H.offers[0],true).ok,false);
 assert.equal(JSON.stringify(s),snapshot);
 assert.equal(H.enclosureOffer(s,H.offers[1],true).ok,true);
 assert.deepEqual([s.length,s.width,s.height],[120,50,50]);
 assert.equal(s.vent,true);
 s.species='gold';assert.equal(H.enclosureOffer(s,H.offers[1],true).ok,false);
 assert.equal(H.enclosureOffer(s,H.offers[3],true).ok,true);
});
test('inventory persists without extra stock from footprint previews or moving',()=>{
 const s=H.initial();assert.equal(H.place({...s,slots:[...s.slots]},'hazel',0),true);assert.deepEqual(s.owned,[]);
 assert.equal(H.acquire(s,'hazel'),true);
 assert.equal(H.place(s,'hazel',0),true);assert.equal(H.remove(s,'hazel'),true);
 assert.deepEqual(H.safe(s).owned,['hazel']);
 assert.equal(H.safe({...s,owned:['fake']}),null);
 assert.deepEqual(H.safe({...s,owned:undefined,view:'right'}).owned,[]);
 assert.equal(H.safe({...s,view:'left'}).view,'left');
});
