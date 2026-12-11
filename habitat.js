/* Dedicated, dependency-free observation scene. World coordinates are enclosure centimetres. */
window.HamsterHabitat=(()=>{
'use strict';
const NS='http://www.w3.org/2000/svg', H=window.HamsterHome;
const node=(tag,a={})=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);return n;};
const svg=document.querySelector('#habitat-scene'), status=document.querySelector('#habitat-status');
const enter=document.querySelector('#habitat-house'), turn=document.querySelector('#habitat-turn');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let state, view='3d', yaw=0, frame=0, started=0, elapsed=0, location, from, to, phase, facing=1, goal=0, house, project, animal;
let waypoints=[], furnishing=[], renderedFittings=[], route=[], afterRoute=null;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function geometry(){
 const L=state.length,W=state.width,z=state.depth;
 return state.slots.flatMap((id,i)=>{
  if(!id)return [];
  const footprint=H.footprint(state,id,i)||[i], xs=footprint.map(k=>k%4),ys=footprint.map(k=>Math.floor(k/4));
  const l=L/4*Math.min(...xs),r=L/4*(1+Math.max(...xs)),t=W/3*Math.min(...ys),b=W/3*(1+Math.max(...ys));
  const [ww,dd]=H.itemSize(state,id)||[12,12];
  const w=Math.min(r-l-2,ww),d=Math.min(b-t-2,dd),x=(l+r)/2,y=(t+b)/2;
  return [{id,x,y,w,d,h:id==='house'?6:id==='digbox'?8:id.startsWith('sand')?3:4,z,
    left:x-w/2,right:x+w/2,back:y-d/2,front:y+d/2}];
 });
}
function display(){
 if(!state)return;
 const L=state.length,W=state.width,Z=state.depth;
 const flat=view==='2d',a=flat?0:yaw;
 const c=Math.cos(a),s=Math.sin(a);
 project=(x,y,z=Z)=>{
  const xx=x-L/2, yy=y-W/2;
  return [c*xx-s*yy,(s*xx+c*yy)*(flat?1:.64)-(flat?0:(z-Z)*.80)];
 };
 const corners=[[0,0],[L,0],[L,W],[0,W]];
 const extrema=corners.flatMap(([x,y])=>[project(x,y,0),project(x,y,Z+16)]);
 const xs=extrema.map(p=>p[0]),ys=extrema.map(p=>p[1]), minX=Math.min(...xs)-10,maxX=Math.max(...xs)+10;
 const minY=Math.min(...ys)-8,maxY=Math.max(...ys)+8;
 svg.setAttribute('viewBox',[minX,minY,maxX-minX,maxY-minY].join(' '));
 svg.replaceChildren();
 const defs=node('defs');
 const gradients={
  deck:['#f5e1b8','#c99861'], sand:['#faf0c8','#ddbd7a'], wood:['#dca969','#a76b43'],
  glass:['#dcfff5','#78b9ad'], oak:['#a7734b','#5b382e'], floor:['#fff0ce','#d3ac75']
 };
 for(const [id,stops] of Object.entries(gradients)){
  const g=node('linearGradient',{id:'h-'+id,x2:'.25',y2:'1'});stops.forEach((value,i)=>g.append(node('stop',{offset:i,'stop-color':value})));defs.append(g);
 }
 svg.append(defs);
 const poly=(points,fill,attrs={})=>node('polygon',{points:points.map(p=>project(...p).join(',')).join(' '),fill,...attrs});
 const p=(x,z=Z)=>x.map(v=>[...v,z]);
 const line=(a,b,color,width=.6,opacity=1)=>{
  const [x1,y1]=project(...a),[x2,y2]=project(...b);
  return node('line',{x1,y1,x2,y2,stroke:color,'stroke-width':width,opacity,'stroke-linecap':'round'});
 };
 const face=(a,b,base,top,fill,props)=>poly([[...a,base],[...b,base],[...b,top],[...a,top]],fill,props);
 const cx=(x,y,z,rx,ry,fill,attrs={})=>{const [cx,cy]=project(x,y,z);return node('ellipse',{cx,cy,rx,ry,fill,...attrs});};
 svg.append(cx(L/2,W/2,0,L*.54,W*(flat?.54:.38),'#142d27',{opacity:.28}));
 if(!flat){
  for(const [start,end] of [[corners[0],corners[1]],[corners[0],corners[3]]]){
   svg.append(face(start,end,0,Z+12,'url(#h-glass)',{opacity:.33,stroke:'#6f9e94','stroke-width':.45}),line([...start,Z+12],[...end,Z+12],'#dcf8ed',.85,.85));
  }
 }
 svg.append(poly(p(corners),'url(#h-floor)',{'stroke':'#926e4e','stroke-width':1.3,'stroke-linejoin':'round'}));
 let seed=2179;
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 for(let i=0;i<240;i++){
  const x=2+rand()*(L-4),y=2+rand()*(W-4),len=.5+rand()*2.2;
  svg.append(line([x,y,Z],[Math.min(L-1,x+len),Math.min(W-1,y+rand()*.95),Z],i%4===0?'#976442':'#fff3d3',i%3===0?.6:.35,.56));
 }
 const fittings=geometry();furnishing=fittings;
 house=fittings.find(o=>o.id==='house');
 const fit=state.slots.some(Boolean);
 const entrance=house?{x:house.x,y:Math.min(W-1,house.front-.9)}:null;
 if(!location){
  location={x:L*.14,y:W-1.6,z:Z};
  waypoints=[{x:L*.15,y:W*.77},{x:L*.72,y:W*.8},{x:L*.81,y:W*.26},{x:L*.32,y:W*.33}];
  if(entrance)waypoints.push({...entrance,door:true});
 }
 let petLayer=null;
 const art=(o)=>{
  const {id,x,y,w,d,left,right,back,front,h}=o;
  const g=node('g',{'data-furniture':id,'data-depth':project(x,y)[1]});const shape=[[left,back],[right,back],[right,front],[left,front]];
  if(id==='house'){
   const [l,r]=[left+1,right-1], t=back+.8,b=front-.65;
   const roof=[[l,t],[r,t],[r,b],[l,b]];
   if(!flat){
    g.append(face([r,t],[r,b],Z,Z+h,'#8e5939'),face([l,b],[r,b],Z,Z+h,'url(#h-wood)'));
   }
   g.append(poly(p(roof,Z+(flat?0:h)),'url(#h-wood)',{stroke:'#8f5e3b','stroke-width':.62}));
   for(let j=1;j<5;j++)g.append(line([l+(r-l)*j/5,t,Z+(flat?0:h)],[l+(r-l)*j/5,b,Z+(flat?0:h)],'#805237',.4,.70));
   g.append(cx(x,front-1,Z+(flat?0:.8),3.7,flat?2.45:1.75,'#40281e',{stroke:'#6f462d','stroke-width':.75,'data-house-entrance':''}));
   if(state.waterOnHouse)g.append(cx(r-3,t+3,Z+(flat?0:h),3,flat?2.65:1.8,'#426d69',{stroke:'#e8fbeb','stroke-width':.85}),cx(r-3,t+3,Z+(flat?0:h),1.95,flat?1.63:1.07,'#8dd0d1'));
  }else if(id.startsWith('sand')||id==='digbox'){
   const fill=id==='digbox'?'#d18b53':'url(#h-sand)';
   if(!flat)g.append(face([left,front],[right,front],Z,Z+h,'#a57d56',{stroke:'#805f43','stroke-width':.55}));
   g.append(poly(p(shape,Z+(flat?0:h)),fill,{stroke:'#916744','stroke-width':.85,'stroke-linejoin':'round'}));
   for(let j=0;j<20;j++){const u=(j*7%21+1)/22,v=(j*13%19+1)/20;g.append(cx(left+u*w,back+v*d,Z+(flat?0:h),id==='digbox'?.66:.43,.32,j%2?'#fff5ce':'#a87944',{opacity:.7}));}
  }else{
   const [px,py]=project(x,y,Z);
   const idSym=H.furniture[id].icon;
   const k=id==='wheel'?Math.min(w,30):Math.min(w,22);
   const tall=id==='wheel'?k*.9:k*.63;
   g.append(cx(x,y,Z,k*.46,k*(flat?.27:.15),'#70523b',{opacity:.30}));
   g.append(node('use',{href:'#'+idSym,x:px-k/2,y:py-tall*(flat?.59:.88),width:k,height:tall}));
  }
  return g;
 };
 renderedFittings=fit?fittings.sort((a,b)=>project(a.x,a.y)[1]-project(b.x,b.y)[1]).map(o=>art(o)):[];
 svg.append(...renderedFittings);
 petLayer=node('g',{'aria-hidden':'true','pointer-events':'none','data-pet-layer':''});
 animal=node('g',{id:'habitat-hamster',color:H.species[state.species].color});
 const fur=H.species[state.species].color, attach=(tag,attrs)=>animal.append(node(tag,attrs));
 attach('ellipse',{cx:0,cy:1.1,rx:4.7,ry:1.55,fill:'#513527',opacity:.28});
 attach('ellipse',{cx:-.8,cy:-2.1,rx:4.0,ry:2.6,fill:fur,stroke:'#6d4a3e','stroke-width':.35});
 attach('ellipse',{cx:.25,cy:-1.22,rx:2.75,ry:1.45,fill:'#f6deb6',opacity:.78});
 attach('circle',{cx:2.05,cy:-3, r:2.1,fill:fur});
 attach('circle',{cx:1.61,cy:-4.68,r:.92,fill:fur,stroke:'#81564b','stroke-width':.25});
 attach('circle',{cx:1.61,cy:-4.68,r:.43,fill:'#e59285'});
 attach('circle',{cx:2.92,cy:-3.24,r:.44,fill:'#25201e'});
 attach('ellipse',{cx:4.05,cy:-2.04,rx:1.13,ry:.73,fill:'#f9e4c3'});
 attach('circle',{cx:4.98,cy:-2.13,r:.32,fill:'#874f4b'});
 attach('ellipse',{cx:-2.25,cy:-.10,rx:1.25,ry:.50,fill:'#ecc9a2','data-paw':'rear'});
 attach('ellipse',{cx:2.12,cy:-.10,rx:1.08,ry:.48,fill:'#ecc9a2','data-paw':'front'});
 petLayer.append(animal);svg.append(petLayer);
 if(!flat){
  for(const [a,b] of [[corners[3],corners[2]],[corners[1],corners[2]]]){
   svg.append(face(a,b,0,Z,'url(#h-oak)',{stroke:'#754d36','stroke-width':.75}));
   for(let i=3;i<Z-1;i+=3.4)svg.append(line([...a,i],[...b,i],i%2>1?'#eed09b':'#b37955',.42,.51));
   svg.append(face(a,b,Z,Z+10,'url(#h-glass)',{opacity:.23,stroke:'#62aaa0','stroke-width':.62}),line([...a,Z+10],[...b,Z+10],'#e2fff0',.85,.80));
  }
 }else{
  svg.append(poly(p(corners),'none',{stroke:'url(#h-glass)','stroke-width':2.8,'stroke-linejoin':'round'}));
 }
 pose(0);
}
function pose(t){
 if(!animal||!location)return;
 const [x,y]=project(location.x,location.y,location.z);
 const layer=animal.parentNode;
 const depth=project(location.x,location.y)[1];
 const occluder=renderedFittings.find(o=>Number(o.dataset.depth)>depth+.8);
 if(occluder){if(layer.nextSibling!==occluder)svg.insertBefore(layer,occluder);}
 else if(layer.previousSibling?.hasAttribute('data-depth')===false||layer.nextSibling?.hasAttribute('data-depth')) {
  const last=renderedFittings.at(-1);if(last)last.after(layer);
 }
 const step=phase==='walk'&&!motion.matches?Math.sin(t*.023):0;
 animal.setAttribute('transform',`translate(${x} ${y-Math.abs(step)*.52}) scale(${facing} 1)`);
 animal.setAttribute('opacity',phase==='hidden'?'0':phase==='down'?String(1-elapsed/800):phase==='up'?String(elapsed/800):'1');
 animal.querySelector('[data-paw=rear]').setAttribute('transform',`translate(${step*.8} 0)`);
 animal.querySelector('[data-paw=front]').setAttribute('transform',`translate(${-step*.75} 0)`);
 svg.dataset.behavior=phase;
}
function say(text, next){
 status.textContent=text;enter.textContent=next;enter.setAttribute('aria-label',next);
}
function change(next,target,ms){
 phase=next;from={...location};to=target;elapsed=0;started=0;phaseDuration=motion.matches&&['walk','down','up'].includes(next)?20:ms;
 if(next==='walk')facing=from.x>to.x?-1:1;
 if(next==='walk')say('Dein Hamster erkundet das Gehege.','Haus beobachten');
 if(next==='down')say('Dein Hamster klettert in das Mehrkammernhaus.','Haus beobachten');
 if(next==='hidden')say('Dein Hamster ist im Mehrkammernhaus und gerade nicht zu sehen.','Weiter beobachten');
 if(next==='up')say('Dein Hamster kommt aus dem Mehrkammernhaus.','Haus beobachten');
}
let phaseDuration=0;
function blocked(x,y){
 return furnishing.some(o=>!['ceramic','slate','hazel'].includes(o.id)&&x>o.left-.6&&x<o.right+.6&&y>o.back-.55&&y<o.front+.55);
}
// Route along openings between furnishings; the last short step is into the doorway.
function walk(target,hide=false){
 const step=3.5,nx=Math.ceil((state.length-2)/step)+1,ny=Math.ceil((state.width-2)/step)+1;
 const cells=Array.from({length:nx*ny},(_,i)=>({x:1+(state.length-2)*(i%nx)/(nx-1),y:1+(state.width-2)*Math.floor(i/nx)/(ny-1),z:state.depth}));
 const pass=cells.map(p=>!blocked(p.x,p.y)),prev=new Int32Array(cells.length).fill(-1);
 const closest=(p,list)=>{
  let min=Infinity,idx=-1;for(const i of list){const d=(cells[i].x-p.x)**2+(cells[i].y-p.y)**2;if(d<min){min=d;idx=i;}}return idx;
 };
 const start=closest(location,pass.flatMap((ok,i)=>ok?[i]:[]));
 if(start<0)return;
 const q=[start];prev[start]=start;
 for(let j=0;j<q.length;j++){
  const i=q[j],d=[i-nx,i+nx];if(i%nx)d.push(i-1);if(i%nx<nx-1)d.push(i+1);
  for(const k of d)if(pass[k]&&prev[k]===-1){prev[k]=i;q.push(k);}
 }
 const dest=closest(target,q),path=[];
 for(let i=dest;i!==start;i=prev[i])path.unshift(cells[i]);
 path.unshift(cells[start]);
 // Remove unnecessary bends without cutting across the furniture.
 const clear=(a,b)=>{for(let i=1;i<=12;i++)if(blocked(a.x+(b.x-a.x)*i/12,a.y+(b.y-a.y)*i/12))return false;return true;};
 route=[];let last=location;
 for(let i=0;i<path.length;){
  let j=i;while(j+1<path.length&&clear(last,path[j+1]))j++;
  if(Math.hypot(path[j].x-last.x,path[j].y-last.y)>.6){route.push(path[j]);last=path[j];}i=j+1;
 }
 if(hide||clear(last,target))route.push(target);
 afterRoute=hide?'door':'wait';
 advance();
}
function advance(){
 const part=route.shift();
 if(part){
  const distance=Math.hypot(location.x-part.x,location.y-part.y);
  change('walk',part,clamp(150+distance*23,200,1800));
 }else if(afterRoute==='door')change('down',{...location,z:state.depth-6},800);
 else change('wait',location,motion.matches?4200:950);
}
function doorTrip(){
 if(!house||!location)return;
 if(phase==='hidden'){change('up',{...location,z:state.depth},800);return;}
 if(phase==='down'||phase==='up')return;
 walk({x:house.x,y:Math.min(state.width-1,house.front-.9),z:state.depth},true);
}
function tick(t){
 if(!state)return;
 if(!started)started=t;
 elapsed=clamp(t-started,0,phaseDuration);
 const k=phaseDuration?elapsed/phaseDuration:1;
 const f=k*k*(3-2*k);
 if(to)location={x:from.x+(to.x-from.x)*f,y:from.y+(to.y-from.y)*f,z:from.z+(to.z-from.z)*f};
 pose(t);
 if(k===1){
  if(phase==='walk')advance();
  else if(phase==='down')change('hidden',location,4200);
  else if(phase==='hidden')change('up',{...location,z:state.depth},800);
  else if(phase==='up')change('wait',location,motion.matches?2600:950);
  else{
   const target=waypoints[goal++%waypoints.length];
   if(target.door)doorTrip();else walk({...target,z:state.depth});
  }
 }
 frame=requestAnimationFrame(tick);
}
function setView(v){
 view=v;display();document.querySelectorAll('[data-habitat-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.habitatView===v)));turn.hidden=v==='2d';
}
document.querySelectorAll('[data-habitat-view]').forEach(b=>b.onclick=()=>setView(b.dataset.habitatView));
turn.onclick=()=>{yaw=yaw>.12?-.32:yaw<-.12?0:.32;display();};
enter.onclick=doorTrip;
svg.addEventListener('click',e=>{if(e.target.closest('[data-furniture=house]'))doorTrip();});
return {
 open(s){if(state===s)return;this.close();state=s;location=null;goal=0;route=[];afterRoute=null;yaw=0;
  setView(s.view==='2d'?'2d':'3d');enter.hidden=!house;
  say('Dein Hamster ist eingezogen und erkundet sein neues Zuhause.','Haus beobachten');
  phase='wait';change('wait',location,1400);frame=requestAnimationFrame(tick);
 },
 close(){cancelAnimationFrame(frame);state=null;location=null;phase='wait';to=null;}
};
})();
