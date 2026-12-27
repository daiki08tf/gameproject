/* Original reusable pixel-art primitives. Canvas is presentation only.
   All coordinates are integer logical pixels, with no external textures. */
export const VILLAGE_WIDTH = 208;
export const VILLAGE_HEIGHT = 282;

const C = {
  ink:'#26312e', shadow:'#37533c', grass:'#65974c', grassLight:'#79aa55', grassDark:'#598642',
  earth:'#c5a271', earthLight:'#dcbd89', earthDark:'#9b794e',
  stone:'#858784', stoneLight:'#a6aba7', stoneDark:'#5c6667', mortar:'#68716c',
  wood:'#926135', woodLight:'#c08b50', woodDark:'#553c2a', straw:'#cca65d',
  water:'#246984', waterLight:'#43a4b2', foam:'#9ad8ce',
  blue:'#3c6083', blueLight:'#638bb1', red:'#a64f39', redLight:'#ce744e',
  green:'#436b57', greenLight:'#689374', gold:'#d7af64', light:'#edd9a1',
};

function painter(ctx) {
  const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  // Scan-line polygon fill, so diagonals have real stepped pixel edges.
  function poly(points,color) {
    const ys=points.map(p=>p[1]); const lo=Math.min(...ys),hi=Math.max(...ys);
    for(let y=lo;y<hi;y++){
      const xs=[];
      for(let i=0;i<points.length;i++){
        const a=points[i],b=points[(i+1)%points.length];
        if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5)){
          xs.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));
        }
      }
      xs.sort((a,b)=>a-b);
      for(let j=0;j+1<xs.length;j+=2){const x=Math.ceil(xs[j]);rect(x,y,Math.max(0,Math.ceil(xs[j+1])-x),1,color);}
    }
  }
  return {rect,poly};
}
const noise=(x,y)=>((x*137+y*791+x*y*17)>>>0)%97;
function steppedCurve(y,points){
  for(let i=1;i<points.length;i++)if(y<=points[i][0]){
    const [a,x]=points[i-1],[b,z]=points[i];
    return Math.round((x+(z-x)*(y-a)/(b-a))/2)*2;
  }
  return points.at(-1)[1];
}
const riverX=y=>steppedCurve(y,[[0,186],[29,168],[65,163],[103,172],[143,164],[180,177],[215,167],[253,175],[282,158]]);
const roadX=y=>steppedCurve(y,[[0,102],[47,103],[68,104],[83,107],[108,98],[132,94],[159,106],[185,111],[219,99],[246,93],[266,101],[282,105]]);

function tree(p,x,y,shade=0){
  const {rect:r,poly:s}=p;
  r(x-5,y+9,15,3,C.shadow);r(x-2,y+3,4,9,C.woodDark);
  s([[x-2,y-10],[x+3,y-10],[x+3,y-7],[x+8,y-7],[x+8,y-3],[x+10,y-3],[x+10,y+5],[x+6,y+5],[x+6,y+8],[x-7,y+8],[x-7,y+5],[x-10,y+5],[x-10,y-3],[x-7,y-3],[x-7,y-7],[x-2,y-7]],C.ink);
  s([[x-2,y-8],[x+3,y-8],[x+3,y-5],[x+7,y-5],[x+7,y-1],[x+8,y-1],[x+8,y+4],[x+4,y+4],[x+4,y+6],[x-6,y+6],[x-6,y+3],[x-8,y+3],[x-8,y-2],[x-5,y-2],[x-5,y-5],[x-2,y-5]],shade?'#3b6949':'#4c7948');
  r(x-5,y-4,7,4,shade?'#658a58':'#83a959');r(x-6,y,4,2,'#a1bb6a');
  r(x+2,y+2,4,3,'#345942');r(x-2,y-8,3,2,'#a5bc71');
  r(x-7,y+2,2,2,'#5d864e');r(x+4,y-4,2,2,'#6f9858');
}
function brick(p,x,y,w,h,light=false){
  const {rect:r}=p;r(x,y,w,h,light?C.stoneLight:C.stone);
  for(let yy=2;yy<h;yy+=5){r(x, y+yy,w,1,C.stoneDark);for(let xx=(((yy/5)|0)%2)*4;xx<w;xx+=10)r(x+xx,y+yy+1,1,Math.min(4,h-yy-1),C.mortar);}
}
function woodWall(p,x,y,w,h){
  const {rect:r}=p;r(x,y,w,h,C.woodLight);
  for(let xx=2;xx<w;xx+=6)r(x+xx,y,1,h,C.wood);
  r(x,y,w,2,C.straw);r(x,y+h-2,w,2,C.woodDark);
}
function roadTile(p,x,y,w,era){
  const {rect:r}=p,rim=era>=3?C.stoneDark:C.earthDark,mid=era>=3?C.stone:C.earth,light=era>=3?C.stoneLight:C.earthLight;
  r(x,y,w,4,rim);r(x+2,y,w-4,4,mid);
  if(era>=3){for(let d=2;d<w-3;d+=6){r(x+d,y+1,4,1,light);r(x+d+4,y,1,3,C.stoneDark);}}
  else if(noise(x,y)%3===0)r(x+3+noise(x,y)%Math.max(1,w-7),y+1,2,1,light);
}
function terrace(p,era){
  const {rect:r,poly:s}=p;
  s([[0,0],[164,0],[164,45],[143,45],[143,53],[112,53],[112,58],[87,58],[87,51],[54,51],[54,57],[0,57]],C.stoneDark);
  s([[0,0],[164,0],[164,35],[142,35],[142,43],[112,43],[112,49],[86,49],[86,41],[54,41],[54,47],[0,47]],C.grassDark);
  for(let y=3;y<37;y+=5)for(let x=3;x<159;x+=5){
    const n=noise(x,y);if(n<28)r(x,y,5,5,C.grass);else if(n>85)r(x,y,3,2,C.grassLight);
  }
  for(let x=0;x<163;x+=9){const y=x<54?47:x<86?41:x<112?49:x<143?43:35;
    r(x,y+1,8,9,C.stone);r(x+1,y+1,3,7,C.stoneLight);r(x+6,y+5,2,5,C.ink);r(x+2,y+5,3,1,C.mortar);
  }
  for(let y=42;y<67;y+=4){r(94,y,20,4,C.stoneDark);r(96,y,16,2,C.stoneLight);r(96,y+2,2,2,C.stone);}
  if(era>=3){
    // Defensive district grows on the high terrace, never blocks the route.
    for(let x=5;x<90;x+=12){brick(p,x,38,12,10);r(x,35,6,4,C.stone);r(x,35,6,1,C.stoneLight);}
    for(let x=118;x<159;x+=10){brick(p,x,36,10,8);r(x,33,5,4,C.stone);r(x,33,5,1,C.stoneLight);}
  }
}
function terrain(p,era,plots){
  const {rect:r}=p;
  r(0,0,VILLAGE_WIDTH,VILLAGE_HEIGHT,C.grass);
  for(let y=0;y<VILLAGE_HEIGHT;y+=4)for(let x=0;x<VILLAGE_WIDTH;x+=4){const n=noise(x,y);if(n<24)r(x,y,4,4,C.grassLight);else if(n>74)r(x,y,4,4,C.grassDark);else if(n%13===0)r(x+1,y+2,1,2,'#a0bb68');}
  terrace(p,era);
  for(let y=70;y<265;y+=13)for(let x=5;x<158;x+=13){
    const n=noise(x,y);
    if(n<16){r(x,y,4,3,C.grassDark);r(x+1,y-1,2,2,C.grassLight);}
    if(n===21||n===35){r(x,y,4,3,C.stoneDark);r(x,y,3,1,C.stoneLight);}
    if(n===47){r(x,y,1,1,C.light);r(x+2,y+1,1,1,C.light);}
  }
  // Fixed, irregular riverbank; repeated water tiles are independent of buildings.
  for(let y=0;y<VILLAGE_HEIGHT;y+=4){
    const x=riverX(y);r(x-4,y,VILLAGE_WIDTH-x+4,4,C.earthDark);r(x-2,y,VILLAGE_WIDTH-x+2,4,C.earthLight);
    r(x,y,VILLAGE_WIDTH-x,4,C.water);r(x+1,y,3,4,C.waterLight);
    if(noise(x,y)%4===0)r(x+10+(y%9),y+1,8,1,C.waterLight);
    if(y%16===0)r(x+2,y,3,1,C.foam);
    if(y%12===0)r(x+16,y+2,Math.min(8,VILLAGE_WIDTH-x-16),1,'#1d586f');
    if(y%28===0){r(x-5,y-1,4,4,C.stoneDark);r(x-5,y-1,3,1,C.stoneLight);}
  }
  // Main street, widened and paved at the existing city milestone.
  for(let y=0;y<VILLAGE_HEIGHT;y+=4){if(y>=43&&y<67)continue;roadTile(p,roadX(y)-8,y,16,era);}
  // Connect facilities to the same street. Do not reveal inaccessible secret sites.
  for(const plot of plots){
    if(plot.y<55)continue;
    const y=plot.y+11,rx=roadX(y),a=Math.min(rx,plot.x),b=Math.max(rx,plot.x);
    for(let yy=y;yy<y+8;yy+=4)roadTile(p,a-2,Math.max(0,yy),Math.max(6,b-a+5),era);
  }
  // Stepped retaining wall and stone trim. Always leave the road entry open.
  if(era>=3){
    for(let x=3;x<83;x+=10){brick(p,x,265,10,10);r(x,262,5,4,C.stoneLight);}
    for(let x=116;x<164;x+=10){brick(p,x,265,10,10);r(x,262,5,4,C.stoneLight);}
    brick(p,82,255,10,20);brick(p,108,255,10,20);r(82,251,10,4,C.stoneLight);r(108,251,10,4,C.stoneLight);
  }
  if(era>=2){
    // River crossing and wharf are fixed parts of the district, not a new transport mechanic.
    const bx=riverX(119)-7;
    for(let x=bx;x<208;x+=5){r(x,118,5,13,C.woodDark);r(x,119,4,11,C.woodLight);r(x,119,1,11,C.straw);}
    r(bx,116,208-bx,2,C.woodDark);r(bx,132,208-bx,2,C.woodDark);
  }
  for(const [x,y,d] of [[11,17,1],[147,11,0],[13,67,1],[15,120,0],[10,171,1],[13,229,0],[19,257,1],[158,229,0],[152,267,1],[145,165,1],[162,72,0]])tree(p,x,y,d);
  for(const [x,y] of [[5,89],[4,142],[5,198],[157,93]]){r(x,y,7,4,C.stoneDark);r(x+1,y-2,5,4,C.stone);r(x+1,y-2,3,1,C.stoneLight);}
  if(era>=4){for(const [x,y] of [[18,58],[158,58],[19,258],[153,258]]){r(x-2,y,4,7,C.woodDark);r(x-3,y-5,6,5,C.gold);r(x-1,y-4,2,3,C.light);}}
}
function roof(p,x,y,w,h,color,highlight){
  const {rect:r,poly:s}=p;
  s([[x-2,y+h],[x+w/2,y-1],[x+w+2,y+h],[x+w+2,y+h+3],[x-2,y+h+3]],C.ink);
  s([[x,y+h],[x+w/2,y+1],[x+w,y+h]],color);
  for(let yy=3;yy<h;yy+=4){
    const half=Math.floor((w/2)*yy/h);
    r(x+w/2-half,y+yy,half*2,1,highlight);
    for(let dx=-half+3+(yy%8===3?0:2);dx<half;dx+=7)r(x+w/2+dx,y+yy+1,1,Math.min(2,h-yy-1),C.woodDark);
  }
  r(x-1,y+h,w+2,2,highlight);r(x-2,y+h+2,w+4,1,C.ink);
}
function window(p,x,y,lit=false){
  const {rect:r}=p;r(x,y,6,7,C.ink);r(x+1,y+1,4,5,lit?C.gold:C.blue);r(x+1,y+1,2,2,lit?C.light:C.blueLight);r(x+3,y+1,1,5,C.ink);r(x,y+6,6,1,C.woodDark);
}
function door(p,x,y,w=7,h=10){const {rect:r}=p;r(x,y,w,h,C.ink);r(x+1,y+1,w-2,h-1,C.woodDark);r(x+1,y+1,2,h-2,C.wood);r(x+w-3,y+5,1,1,C.gold);}
function house(p,x,y,rank,style='hall'){
  const {rect:r}=p,w=rank===1?30:rank===2?36:rank===3?40:rank===4?44:48,h=rank<3?15:18;
  const bx=x-Math.floor(w/2),top=y-h-5,roofH=rank>=3?13:10;
  const palette={hall:[C.blue,C.blueLight],inn:[C.straw,C.light],tavern:[C.red,C.redLight],production:[C.straw,C.light],smith:[C.red,C.redLight],market:[C.green,C.greenLight],research:[C.blue,C.blueLight],expedition:[C.straw,C.light]}[style]||[C.red,C.redLight];
  r(bx-4,y-5,w+8,9,C.shadow);
  r(bx,top,w,h+5,C.ink);
  if(rank>=3)brick(p,bx+1,top+1,w-2,h+3,true);else woodWall(p,bx+1,top+1,w-2,h+3);
  if(style==='smith'){r(bx+w-10,top-roofH-5,7,15,C.stoneDark);r(bx+w-9,top-roofH-5,5,3,C.stoneLight);}
  roof(p,bx,top-roofH+1,w,roofH,palette[0],palette[1]);
  door(p,x-4,y-10,8,11);window(p,bx+4,y-13,style==='inn'||style==='tavern');window(p,bx+w-10,y-13,style==='smith');
  if(rank>=3){r(bx+2,y-2,w-4,2,C.stoneDark);}
  if(rank>=4){
    const ax=bx+w-6,ay=y-14;brick(p,ax,ay,10,14,rank===5);
    roof(p,ax-1,ay-7,12,7,palette[0],palette[1]);door(p,ax+2,y-8,6,8);
    if(rank>=5){r(bx+1,top+3,3,10,C.red);r(bx+1,top+3,3,1,C.gold);r(bx+w-4,top+3,3,10,C.red);r(bx+w-4,top+3,3,1,C.gold);}
  }
  if(style==='hall'&&rank>=3){
    const tw=12,tx=x-6,ty=top-roofH-10;
    brick(p,tx,ty,tw,14,true);r(tx-1,ty-2,tw+2,3,C.stoneDark);window(p,tx+3,ty+3,true);
    r(x,ty-7,1,7,C.woodDark);r(x+1,ty-7,8,4,C.redLight);
    if(rank>=4){const sx=bx-3,sy=top-5;brick(p,sx,sy,10,19,true);r(sx-1,sy-3,12,5,C.stoneDark);r(sx,sy-5,4,4,C.stoneLight);r(sx+7,sy-5,4,4,C.stoneLight);window(p,sx+2,sy+5,true);}
    if(rank===5){r(x-4,ty-2,8,2,C.gold);r(x-6,ty,1,6,C.gold);}
  
  }
  if(style==='smith'){
    r(x-5,y-9,10,9,C.ink);r(x-4,y-6,8,5,'#f3a045');r(x-2,y-8,4,6,'#ffe690');r(bx+w-8,y-3,5,3,C.stoneDark);
    r(bx+w-9,top-roofH-11,6,3,'#a4aaa1');r(bx+w-6,top-roofH-14,7,3,'#c4c8ba');
  }
  if(style==='production'){
    r(bx-5,y-3,10,5,C.woodDark);r(bx-4,y-3,8,2,C.straw);
    r(bx+w-1,y-5,7,6,C.woodDark);r(bx+w,y-4,5,4,C.woodLight);r(bx+w+1,y-3,3,1,C.straw);
  }
  if(style==='market'){
    const aw=rank>=2?w+4:w;
    r(x-aw/2,y-10,aw,5,C.ink);
    for(let i=0;i<aw;i+=5)r(x-aw/2+i,y-10,Math.min(5,aw-i),4,i%10===0?C.light:C.redLight);
    r(bx+1,y-3,7,6,C.wood);r(bx+2,y-2,5,1,C.straw);
  }
  if(style==='research'){r(x-5,y-8,10,7,C.ink);r(x-4,y-7,8,5,C.blueLight);r(x,y-7,1,5,C.ink);}
  if(style==='tavern'){r(bx+w-4,y-15,7,9,C.woodDark);r(bx+w-3,y-14,5,6,C.gold);}
}
function plot(p,x,y){
  const {rect:r}=p;r(x-19,y-10,38,14,C.earthDark);r(x-17,y-9,34,12,C.earth);
  for(let dx=-18;dx<=18;dx+=12){r(x+dx,y-12,2,5,C.woodDark);r(x+dx,y-12,2,1,C.light);}
  r(x-5,y-5,10,1,C.earthLight);r(x-5,y-3,6,1,C.earthLight);
}
function tower(p,x,y,rank){
  const {rect:r}=p,w=rank>=3?20:16,top=y-(rank>=3?33:27),bx=x-w/2;
  r(bx-4,y-5,w+8,8,C.shadow);r(bx,top,w,y-top+1,C.ink);
  if(rank>=3)brick(p,bx+1,top+2,w-2,y-top-2,true);else woodWall(p,bx+1,top+2,w-2,y-top-2);
  door(p,x-3,y-9,6,9);window(p,x-3,top+6,true);
  if(rank>=3){r(bx-2,top-3,w+4,5,C.stone);for(let i=0;i<w+4;i+=7)r(bx-2+i,top-6,4,4,C.stoneLight);}
  else roof(p,bx-2,top-8,w+4,9,C.blue,C.blueLight);
  r(x,top-13,1,10,C.woodDark);r(x+1,top-13,9,5,C.redLight);r(x+7,top-10,3,2,C.red);
}
function ranch(p,x,y,rank,count){
  const {rect:r}=p,w=rank>=3?46:40;
  r(x-w/2-2,y-15,w+4,20,C.shadow);r(x-w/2,y-15,w,18,'#83a95c');
  for(let xx=x-w/2;xx<x+w/2;xx+=7){r(xx,y-13,2,5,C.woodDark);r(xx,y+2,2,5,C.woodDark);}
  r(x-w/2,y-11,w,2,C.woodLight);r(x-w/2,y+4,w,2,C.woodLight);
  r(x-w/2,y-11,2,15,C.woodDark);r(x+w/2-2,y-11,2,15,C.woodDark);
  // Barn stays on its plot as the pen grows.
  const bx=x-w/2+3;woodWall(p,bx,y-25,20,14);roof(p,bx,y-33,20,9,C.red,C.redLight);door(p,bx+7,y-19,6,8);
  for(let n=0;n<Math.min(count,rank>=3?3:2);n++){
    const mx=x-5+n*10,my=y-2-(n%2)*5;
    r(mx-2,my-4,7,5,C.ink);r(mx-1,my-5,5,5,n%2?'#a3c8c0':'#b3c95d');r(mx,my-4,1,1,C.light);r(mx+3,my-2,1,1,C.ink);
  }
}
function tent(p,x,y,rank){
  const {rect:r,poly:s}=p;r(x-18,y-4,36,8,C.shadow);
  s([[x-19,y],[x-8,y-18],[x+14,y-18],[x+22,y],[x-19,y]],C.ink);
  s([[x-17,y-1],[x-7,y-16],[x+12,y-16],[x+20,y-1]],C.light);
  s([[x-17,y-1],[x-7,y-16],[x+3,y-1]],C.straw);s([[x-12,y-1],[x-7,y-10],[x-2,y-1]],C.woodDark);
  r(x+8,y-5,8,4,C.straw);r(x+17,y-9,1,11,C.woodDark);
  if(rank>=3){r(x-19,y-5,4,8,C.wood);r(x+18,y-3,5,6,C.wood);}
}
function person(p,x,y,color){
  const {rect:r}=p;r(x-3,y+4,8,2,C.shadow);r(x-2,y-6,5,2,C.woodDark);r(x-2,y-4,5,4,C.light);r(x-3,y,7,4,C.ink);r(x-2,y,5,3,color);r(x-2,y+4,2,2,C.ink);r(x+1,y+4,2,2,C.ink);
}
export function drawSettlementVillage(ctx,model){
  if(!ctx)return;
  ctx.imageSmoothingEnabled=false;
  const p=painter(ctx);
  terrain(p,model.eraIndex,model.plots);
  for(const b of [...model.plots].sort((a,b)=>a.y-b.y)){
    if(!b.built){plot(p,b.x,b.y);continue;}
    if(b.id==='watch')tower(p,b.x,b.y,b.rank);
    else if(b.id==='ranch')ranch(p,b.x,b.y,b.rank,model.monsters);
    else if(b.id==='expedition'&&b.rank<4)tent(p,b.x,b.y,b.rank);
    else house(p,b.x,b.y,b.rank,b.id);
  }
  const residents=[[104,67],[102,137],[97,235]];
  for(let i=0;i<Math.min(model.residents,residents.length);i++)person(p,...residents[i],[C.blue,C.red,C.green][i]);
  if(model.eraIndex===0){const {rect:r}=p;r(107,248,8,2,C.woodDark);r(109,244,4,5,C.redLight);r(110,243,2,5,C.gold);r(111,245,1,3,C.light);}
}
