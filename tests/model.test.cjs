const test=require('node:test'),assert=require('node:assert/strict'),H=require('../model');
function ready(key){
 const s=H.initial();Object.assign(s,{species:key,vent:true,purchasedHousing:true,purchasedBedding:true,owned:Object.keys(H.furniture),depth:H.species[key].depth,diameter:H.species[key].wheel,sandSize:key==='robo'?'zone':'large',stage:3});H.applyPreset(s);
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
 assert.equal(H.checks({...s,length:100,width:50,height:50}).find(x=>x.title==='Zusammenhängende Grundfläche').ok,false);
});
test('a narrow floor cannot be compensated by length or extra height',()=>{const s=ready('dsungare');s.width=35;s.length=220;s.height=100;assert.equal(H.checks(s).find(x=>x.title==='Zusammenhängende Grundfläche').ok,false);});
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
test('wrong product fails without any cart or inventory mutation',()=>{
 const s=H.initial(),snapshot=JSON.stringify(s);
 for(const id of ['cage-0','wheel-20','wheel-bars','sand-small','bedding-scent'])assert.equal(H.addToCart(s,id).ok,false,id);
 assert.equal(JSON.stringify(s),snapshot);
});
test('cart does not unlock plan or stock; ordering does, only after confirmation',()=>{
 const s=H.initial();
 for(const id of ['cage-1','item-hazel','wheel-27','sand-dwarf','bedding-safe'])assert.equal(H.addToCart(s,id).ok,true);
 assert.equal(s.purchasedHousing,false);
 assert.equal(H.place(s,'hazel',0),false);
 assert.deepEqual(s.owned,[]);assert.ok(H.shoppingList(s).find(x=>x.key==='cage').pending);
 assert.ok(H.safe(s).cart.includes('cage-1'));
 assert.equal(H.orderCart(s).n,5);
 assert.equal(s.purchasedHousing,true);assert.equal(s.purchasedBedding,true);assert.equal(s.vent,true);
 assert.equal(s.diameter,27);assert.equal(s.sandSize,'dwarf');assert.equal(H.place(s,'hazel',0),true);
 assert.equal(H.remove(s,'hazel'),true);assert.ok(s.owned.includes('hazel'));assert.equal(H.place(s,'house',1),false);
});
test('remove and replace cart items without acquiring them; re-check when species changes',()=>{
 const s=H.initial();
 for(const id of ['cage-1','wheel-27','wheel-32','item-house'])assert.equal(H.addToCart(s,id).ok,true);
 assert.deepEqual(s.cart,['cage-1','wheel-32','item-house']);
 assert.equal(H.removeFromCart(s,'wheel-32'),true);
 s.species='gold';
 const before=JSON.stringify(s);assert.equal(H.orderCart(s).ok,false);assert.equal(JSON.stringify(s),before);
 assert.equal(H.addToCart(s,'cage-3').ok,true);assert.equal(H.orderCart(s).ok,true);
 assert.ok(s.owned.includes('house'));assert.equal(s.owned.includes('wheel'),false);
});
test('two sized sand trays work for Robo separately from bedding',()=>{
 const s=H.initial();s.species='robo';
 assert.equal(H.addToCart(s,'sand-large').ok,false);
 for(const id of ['cage-1','sand-pair','wheel-25','item-house','item-water','item-hide'])assert.equal(H.addToCart(s,id).ok,true);
 assert.equal(H.orderCart(s).ok,true);assert.equal(s.sandSize,'pair');assert.deepEqual(H.itemSize(s,'sand'),[50,40]);
 for(const [item,i] of [['sand',0],['house',2],['wheel',3],['hide',7]]){assert.equal(H.place(s,item,i),true);assert.equal(H.support(s,item),true);}
 assert.equal(H.onRoof(s),true);assert.equal(H.layout(s).ok,true);
 s.stage=3;assert.equal(H.spread(s),false);
 assert.equal(H.addToCart(s,'bedding-safe').ok,true);assert.equal(H.orderCart(s).ok,true);assert.equal(H.spread(s),true);
});
test('migrates completed v2 plans including inventory; unbought draft has no enclosure',()=>{
 const fresh=H.initial(),{cart,purchasedHousing,purchasedBedding,...v2}=fresh;
 const draft=H.safe({...v2,version:2,stage:1});assert.equal(draft.purchasedHousing,false);assert.deepEqual(draft.cart,[]);
 const old=ready('robo'),done=H.safe({...old,version:2,stage:4,moved:true});
 assert.equal(done.moved,true);assert.equal(done.purchasedHousing,true);assert.equal(done.purchasedBedding,true);
 assert.deepEqual(done.slots,old.slots);assert.deepEqual(done.owned,old.owned);
});
test('two separate Robo trays are separate purchase lines, footprints and counted area',()=>{
 const s=H.initial();s.species='robo';
 for(const id of ['cage-1','sand-tray','wheel-25','item-house','item-water','item-hide','bedding-safe'])assert.equal(H.addToCart(s,id).ok,true);
 assert.equal(H.shoppingList(s).find(x=>x.key==='sand2').have,false);
 assert.equal(H.orderCart(s).ok,true);
 assert.equal(H.place(s,'sand2',3),false);
 assert.equal(H.addToCart(s,'sand-tray-second').ok,true);assert.equal(H.orderCart(s).ok,true);
 assert.equal(H.place(s,'sand',0),true);assert.equal(H.support(s,'sand'),true);
 assert.equal(H.sandArea(s),1000);
 assert.equal(H.checks(s).find(c=>c.title==='Groß genug zum Sandbaden').ok,false);
 assert.equal(H.place(s,'sand2',3),true);assert.equal(H.support(s,'sand2'),true);
 for(const [item,i] of [['house',1],['wheel',2],['hide',6]]){assert.equal(H.place(s,item,i),true);assert.equal(H.support(s,item),true);}
 assert.equal(H.onRoof(s),true);assert.equal(H.sandArea(s),2000);
 assert.deepEqual(H.layout(s).cells.map((c,i)=>c?.item==='sand2'?i:null).filter(x=>x!==null),[3,7,11]);
 s.stage=3;assert.equal(H.spread(s),true);
 assert.equal(H.remove(s,'sand2'),true);assert.equal(H.sandArea(s),1000);assert.equal(H.spread(s),false);
 assert.equal(H.addToCart(s,'sand-tray-extra').ok,true);assert.equal(H.orderCart(s).ok,true);
 assert.equal(H.place(s,'sand3',6),false);assert.equal(H.place(s,'sand3',3),true);assert.equal(H.sandArea(s),1400);
 assert.equal(H.spread(s),false);
});
test('absolute Robo sand area does not increase with a larger enclosure; extra sand is optional',()=>{
 const s=H.initial();s.species='robo';
 for(const id of ['cage-4','sand-tray','sand-tray-second','sand-tray-extra'])assert.equal(H.addToCart(s,id).ok,true);
 H.orderCart(s);assert.equal(H.place(s,'sand',0),true);assert.equal(H.place(s,'sand2',3),true);
 assert.equal(H.sandArea(s),2000);assert.equal(H.checks(s).find(c=>c.title==='Groß genug zum Sandbaden').ok,true);
 assert.equal(H.place(s,'sand3',1),true);assert.equal(H.sandArea(s),2400);
 assert.equal(H.checks(s).find(c=>c.title==='Groß genug zum Sandbaden').ok,true);
});
