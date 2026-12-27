/* Original pixel atlas renderer. Presentation only: never receives hidden-node
   definitions or a progression authority. World coordinates seed the artwork. */
const PIXEL = 3;
const UNKNOWN = new Set(['frontier','rumored']);
const BIOMES = {
  plain:['#3b5846','#4e7050','#73905d','#263f36'],
  town:['#465d48','#66815a','#a28b62','#2a3935'],
  forest:['#254a3e','#38644d','#5b8354','#19382f'],
  mountain:['#505b64','#737f89','#c2cbd0','#303a46'],
  ruin:['#586052','#777c68','#a9a48a','#383d3c'],
  volcano:['#463c40','#725046','#b36a44','#302d36'],
  water:['#224954','#346b78','#5d9298','#1c3443'],
  abyss:['#292e45','#433957','#67566e','#1c2334'],
  veil:['#29394e','#405970','#749ba4','#20293e'],
  ash:['#4b4848','#6a635d','#a4977f','#322e35'],
  storm:['#3b4d60','#5a7085','#9ab9bc','#283646'],
  cave:['#334450','#586b70','#799e97','#202c38'],
  machine:['#39474d','#59666a','#9a956f','#272f35'],
  desert:['#746345','#9b8051','#c4a36b','#51482f'],
  ice:['#48616c','#72939f','#bacdc8','#2c444f'],
  grave:['#424b48','#65665a','#a19a82','#292f32'],
  beast:['#455340','#65754d','#998761','#2b3a31'],
  merchant:['#515246','#7b745b','#b1a07a','#383e38'],
  branch:['#344858','#4c6d73','#8bb0a2','#253343'],
  stratum:['#3b3b57','#57587b','#9a9bb5','#292d40'],
  unrecorded:['#3b454d','#56646c','#92978b','#252e37'],
};
const UNKNOWN_PALETTE=['#202b36','#293745','#394654','#17232f'];
const palettes = Object.freeze(BIOMES);
export const WORLD_MAP_ART_TERRAINS = Object.freeze(Object.keys(palettes));

function hash(x,y,s=0) {
  let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s|0,2246822519);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,t)=>a+(b-a)*t;
function noise(x,y,scale,s) {
  const u=x/scale,v=y/scale,i=Math.floor(u),j=Math.floor(v);
  let a=u-i,b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
  return lerp(lerp(hash(i,j,s),hash(i+1,j,s),a),lerp(hash(i,j+1,s),hash(i+1,j+1,s),a),b);
}
function distance(x,y,n){return Math.hypot(x-n.x,y-n.y);}
function segDistance(x,y,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
  return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
}
const box=(ctx,x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
function tree(ctx,x,y,p){
  box(ctx,x-1,y+2,2,4,'#483d32');box(ctx,x-2,y-3,4,6,p[3]);box(ctx,x-3,y-1,6,3,p[3]);
  box(ctx,x-1,y-4,2,2,p[1]);box(ctx,x-2,y-2,4,3,p[1]);box(ctx,x-2,y-1,2,1,p[2]);
}
function rock(ctx,x,y,p){
  box(ctx,x-2,y,5,3,p[3]);box(ctx,x-1,y-1,3,3,p[1]);box(ctx,x-1,y-1,2,1,p[2]);
}
function peaks(ctx,x,y,p,icy=false){
  box(ctx,x-5,y+3,11,2,p[3]);
  for(let row=0;row<9;row++){const half=Math.min(5,Math.floor(row/2)+1);box(ctx,x-half,y-5+row,half*2+1,1,p[3]);box(ctx,x-half,y-5+row,half+1,1,row<3&&icy?'#d8e0db':p[1]);}
  box(ctx,x-1,y-5,2,2,icy?'#e5eae1':p[2]);box(ctx,x+1,y-2,2,1,p[2]);
}
function house(ctx,x,y,wall,roof){
  box(ctx,x-5,y-2,11,7,'#202b32');box(ctx,x-4,y-1,9,5,wall);
  for(let i=0;i<4;i++)box(ctx,x-i-1,y-6+i,2*i+3,1,roof);
  box(ctx,x-1,y+1,3,4,'#29313a');box(ctx,x-3,y,2,2,'#d0b77b');box(ctx,x+3,y,1,2,'#d0b77b');
}
function gate(ctx,x,y,p,c){
  box(ctx,x-6,y+4,13,2,p[3]);box(ctx,x-5,y-5,11,10,p[2]);box(ctx,x-3,y-4,7,9,p[3]);
  box(ctx,x-2,y-3,5,8,c);box(ctx,x-1,y-2,3,5,p[3]);box(ctx,x-6,y-6,3,2,p[1]);box(ctx,x+4,y-6,3,2,p[1]);
}
function landmark(ctx,x,y,terrain,p){
  // Pixel sprites are original small silhouettes; terrain texture alone is
  // insufficient for navigation. All coordinates are in the raster grid.
  if(terrain==='town'){house(ctx,x-5,y+2,'#b59c7c','#9c5747');house(ctx,x+4,y-2,'#c7b58c','#597b85');return;}
  if(terrain==='forest'||terrain==='beast'){tree(ctx,x-5,y+1,p);tree(ctx,x+4,y+2,p);tree(ctx,x,y-3,p);return;}
  if(terrain==='plain'){box(ctx,x-7,y+3,15,2,p[3]);for(let k=-5;k<=5;k+=4){box(ctx,x+k,y-3,1,5,p[2]);box(ctx,x+k-1,y-1,3,1,p[1]);}return;}
  if(terrain==='mountain'||terrain==='ice'||terrain==='volcano'){
    peaks(ctx,x-4,y+2,p,terrain==='ice'||terrain==='mountain');peaks(ctx,x+4,y-1,p,terrain==='ice'||terrain==='mountain');
    if(terrain==='volcano'){box(ctx,x+2,y-6,4,2,'#c98547');box(ctx,x+5,y-4,1,5,'#e6a052');box(ctx,x+1,y-8,2,1,p[2]);}return;
  }
  if(terrain==='water'){box(ctx,x-7,y-2,15,7,p[3]);box(ctx,x-6,y-3,13,6,p[1]);box(ctx,x-5,y-1,5,1,p[2]);box(ctx,x+1,y+1,5,1,p[2]);box(ctx,x-1,y-5,2,8,'#a99a78');box(ctx,x-4,y-4,8,2,'#86795e');return;}
  if(terrain==='ruin'||terrain==='grave'||terrain==='ash'){
    box(ctx,x-7,y+4,15,2,p[3]);for(let k=-6;k<=6;k+=6){box(ctx,x+k,y-5,3,10,p[1]);box(ctx,x+k-1,y-6,5,2,p[2]);}
    box(ctx,x-7,y-7,9,2,p[2]);box(ctx,x+3,y-7,4,2,p[1]);box(ctx,x-4,y+2,3,1,p[2]);return;
  }
  if(terrain==='cave'){peaks(ctx,x,y,p);box(ctx,x-4,y,9,5,p[3]);box(ctx,x-2,y+1,5,4,'#15272e');box(ctx,x-5,y+3,2,2,p[2]);return;}
  if(terrain==='machine'){box(ctx,x-7,y-5,15,11,p[3]);box(ctx,x-6,y-4,13,9,p[1]);box(ctx,x-3,y-6,7,12,p[2]);box(ctx,x-2,y-2,5,5,'#34444e');box(ctx,x,y-1,1,3,'#daae62');box(ctx,x-6,y-1,3,2,'#d0ae68');box(ctx,x+4,y-1,3,2,'#d0ae68');return;}
  if(terrain==='desert'){box(ctx,x-7,y+3,15,2,p[3]);for(let k=0;k<7;k++)box(ctx,x-k,y-5+k,k*2+1,1,k%2?p[1]:p[2]);return;}
  if(terrain==='storm'){box(ctx,x-7,y-4,15,4,p[1]);box(ctx,x-5,y-6,9,3,p[2]);box(ctx,x-1,y-1,4,3,'#e3d994');box(ctx,x-3,y+2,4,2,'#e3d994');box(ctx,x-2,y+4,2,3,'#e3d994');return;}
  if(terrain==='merchant'){house(ctx,x,y,'#a58a62','#ac6e59');box(ctx,x-6,y-2,13,2,'#d1b47e');for(let k=-5;k<6;k+=3)box(ctx,x+k,y-2,2,2,'#97494b');return;}
  gate(ctx,x,y,p,terrain==='abyss'?'#77567f':'#8cb6b1');
}

/** Strip unknown terrain here so even a future drawing change cannot reveal it.
 * This helper receives visible nodes only, with their canonical states. */
export function makeWorldMapArtScene(visible, states, roads, bounds) {
  const nodes=visible.filter(n=>states.has(n.id)).map(n=>{
    const state=states.get(n.id)?.state;
    return {id:n.id,x:n.x,y:n.y,terrain:UNKNOWN.has(state)?null:(n.terrain||'plain'),state};
  });
  const ids=new Set(nodes.map(n=>n.id));
  return {bounds:{...bounds},nodes,roads:roads.filter(r=>ids.has(r.a.id)&&ids.has(r.b.id)).map(r=>({a:{x:r.a.x,y:r.a.y},b:{x:r.b.x,y:r.b.y},faint:!!r.faint}))};
}
export function rasterSize(bounds){return {width:Math.max(1,Math.ceil(bounds.w/PIXEL)),height:Math.max(1,Math.ceil(bounds.h/PIXEL))};}

/** The fog mask is built only from actually known terrain, not future nodes.
 * Fill and ornaments are world-coordinate deterministic; paths stay in the
 * existing SVG hit layer. No images fetched and no new runtime dependency. */
export function drawWorldMapArt(ctx,scene) {
  const {bounds,nodes,roads}=scene, size=rasterSize(bounds),sx=bounds.w/size.width,sy=bounds.h/size.height;
  const known=nodes.filter(n=>n.terrain);
  const solid=roads.filter(r=>!r.faint);
  const nearest=(x,y)=>{let dist=Infinity,node=null;for(const n of known){const d=distance(x,y,n);if(d<dist){dist=d;node=n;}}return {dist,node};};
  const cell=(x,y)=>({x:bounds.x0+(x+.5)*sx,y:bounds.y0+(y+.5)*sy});
  for(let y=0;y<size.height;y++)for(let x=0;x<size.width;x++){
    const p=cell(x,y),near=nearest(p.x,p.y),jitter=(noise(p.x,p.y,42,83)-.5)*43;
    const corridor=solid.some(r=>segDistance(p.x,p.y,r.a,r.b)<24);
    const seen=near.dist<112+jitter||corridor;
    const palette=seen?(palettes[near.node?.terrain]||UNKNOWN_PALETTE):UNKNOWN_PALETTE;
    const n=noise(p.x,p.y,24,11),g=hash(Math.floor(p.x/PIXEL),Math.floor(p.y/PIXEL),97);
    // Sparse coast/water cuts give the atlas depth without revealing a hidden biome.
    const wet=seen&&near.node?.terrain!=='desert'&&near.node?.terrain!=='volcano'&&near.node?.terrain!=='abyss'&&noise(p.x,p.y,95,43)<.28&&near.dist>28;
    let c=wet?(g>.91?'#59848b':n>.5?'#2c5364':'#294b5b'):palette[n>.68?1:n<.3?3:0];
    if(seen&&!wet&&g>.96)c=palette[2];
    if(!seen&&g>.987)c=palette[2];
    box(ctx,x,y,1,1,c);
  }
  // Fixed-world scatter grid. Avoid routes, pins and fog; reveal new ornaments
  // only when land enters the player's currently known geography.
  const gx0=Math.floor(bounds.x0/24),gy0=Math.floor(bounds.y0/24);
  for(let gy=gy0;gy*24<bounds.y0+bounds.h;gy++)for(let gx=gx0;gx*24<bounds.x0+bounds.w;gx++){
    const wx=gx*24+Math.floor(hash(gx,gy,8)*14),wy=gy*24+Math.floor(hash(gx,gy,21)*14),near=nearest(wx,wy);
    if(!near.node||near.dist<28||near.dist>87||roads.some(r=>segDistance(wx,wy,r.a,r.b)<10)||hash(gx,gy,4)<.29)continue;
    const x=(wx-bounds.x0)/sx,y=(wy-bounds.y0)/sy,p=palettes[near.node.terrain]||UNKNOWN_PALETTE;
    if(['forest','plain','town','beast'].includes(near.node.terrain)&&hash(gx,gy,5)>.27)tree(ctx,x,y,p);
    else if(['mountain','ice','volcano'].includes(near.node.terrain)&&hash(gx,gy,5)>.55)peaks(ctx,x,y,p,near.node.terrain!=='volcano');
    else if(near.node.terrain==='water'){box(ctx,x,y,4,1,p[2]);box(ctx,x+3,y+2,3,1,p[1]);}
    else rock(ctx,x,y,p);
  }
  for(const n of known){
    const x=(n.x-bounds.x0)/sx,y=(n.y-bounds.y0)/sy,p=palettes[n.terrain]||UNKNOWN_PALETTE;
    // Soft-edged *pixel* base separates the destination from map decoration.
    box(ctx,x-10,y+6,21,3,p[3]);box(ctx,x-8,y+8,17,1,p[3]);
    landmark(ctx,x,y,n.terrain,p);
  }
}

/** Greedy label placement in map units. Pin targets stay fixed; never replace
 * the canonical route/layout or hide a visible name to solve a collision. */
export function worldMapLabelLayout(items,bounds) {
  const placed=[],result=new Map(),overlap=(a,b)=>Math.max(0,Math.min(a.r,b.r)-Math.max(a.l,b.l))*Math.max(0,Math.min(a.b,b.b)-Math.max(a.t,b.t));
  for(const n of items){
    const width=Math.max(42,[...n.label].reduce((sum,c)=>sum+(c.charCodeAt(0)<128?9:17),0)+10),height=24;
    const candidates=[[n.x,n.y+37],[n.x,n.y-32],[n.x-width/2-29,n.y+5],[n.x+width/2+29,n.y+5],[n.x-34,n.y+56],[n.x+34,n.y-53]];
    let best=null;
    for(const [x,y] of candidates){
      const cx=clamp(x,bounds.x0+width/2+4,bounds.x0+bounds.w-width/2-4),cy=clamp(y,bounds.y0+height,bounds.y0+bounds.h-5);
      const rect={l:cx-width/2,r:cx+width/2,t:cy-height,b:cy+4};
      const cost=placed.reduce((s,p)=>s+overlap(rect,p)*5,0)+items.reduce((s,p)=>s+overlap(rect,{l:p.x-23,r:p.x+23,t:p.y-24,b:p.y+24})*3,0)+Math.hypot(cx-n.x,cy-n.y);
      if(!best||cost<best.cost)best={x:cx,y:cy,rect,cost};
    }
    placed.push(best.rect);result.set(n.id,{x:Math.round(best.x),y:Math.round(best.y)});
  }
  return result;
}
