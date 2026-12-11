const test=require('node:test'),assert=require('node:assert/strict'),H=require('../model');
function ready(key){
 const s=H.initial();Object.assign(s,{species:key,vent:true,stands:true,depth:H.species[key].depth,diameter:H.species[key].wheel,length:key==='gold'?160:120,width:key==='gold'?65:50,height:key==='gold'?60:50,sandSize:key==='robo'?'zone':'large'});
 for(const [item,i] of [['sand',0],['house',1],['wheel',2],['hide',4],['water',5]])assert.equal(H.place(s,item,i),true);
 return s;
}
for(const key of Object.keys(H.species))test(key+' only enters a complete enclosure',()=>{
 const s=ready(key);assert.equal(H.checks(s).every(c=>c.ok),true);
 for(const partial of [{vent:false},{stands:false},{length:80},{depth:12},{diameter:19},{sandSize:'small'}]){
  assert.equal(H.checks({...s,...partial}).some(c=>!c.ok),true);
  assert.equal(H.safe({...s,...partial,moved:true,stage:3}),null);
 }
 assert.equal(H.safe({...s,moved:true,stage:3}).moved,true);
});
test('a narrow floor cannot be compensated by length or extra height',()=>{const s=ready('dsungare');s.width=35;s.length=220;s.height=100;assert.equal(H.checks(s)[0].ok,false);});
test('large sand area reserves both places in one column',()=>{const s=ready('robo');const original=[...s.slots];assert.equal(H.place(s,'wheel',3),false);assert.deepEqual(s.slots,original);assert.equal(H.place(s,'sand',1),false);});
test('one object per slot, move existing objects without duplicating',()=>{
 const s=ready('gold');assert.equal(H.place(s,'water',1),true);assert.equal(s.slots[5],'house');assert.equal(s.slots.filter(x=>x==='water').length,1);s.moved=true;assert.equal(H.place(s,'water',2),false);
});
test('structural validation rejects sparse or unknown slots and invalid stage',()=>{const s=ready('robo');assert.equal(H.safe({...s,slots:Array(6)}),null);assert.equal(H.safe({...s,slots:['constructor',null,null,null,null,null]}),null);assert.equal(H.safe({...s,stage:3}),null);assert.equal(H.safe({...s,species:'__proto__'}),null);});
