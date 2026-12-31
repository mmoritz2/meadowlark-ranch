/* A house to live in: how large the room is, what can stand in it, what it costs, and what fits where. Nothing here needs a
   picture or a browser, so the tests can ask it everything. Lengths of the room in metres; what is kept of a piece in whole
   centimetres from the middle of the floor, its turn in steps of fifteen degrees. */
export const OFFSET=Object.freeze([-2600,0,-2600]);
export const ROOM=Object.freeze({w:9.6,d:6.4,h:2.86,wall:.24});
/** openings of each wall, seen from inside: `at` along the wall (x for back and front, z for the sides), `y` lower edge */
export const OPEN=Object.freeze({
 back:[{kind:'window',at:-3.0,y:.92,w:1.35,h:1.30},{kind:'window',at:3.0,y:.92,w:1.35,h:1.30}],
 left:[{kind:'window',at:-.35,y:.92,w:1.35,h:1.30}],
 right:[{kind:'window',at:-.35,y:.92,w:1.35,h:1.30}],
 front:[{kind:'door',at:-3.0,y:0,w:1.0,h:2.10},{kind:'window',at:.4,y:.92,w:1.35,h:1.30},{kind:'window',at:3.0,y:.92,w:1.35,h:1.30}],
});
/** the chimney at the back wall: breast, hearth and the shelf over the fire */
export const HEARTH=Object.freeze({x:0,w:1.90,deep:.46,open:.96,high:.86,shelf:1.28,lip:.60,apron:.42});
export const DOOR=Object.freeze({x:-3.0,z:ROOM.d/2,in:{x:-3.0,z:ROOM.d/2-1.9,h:Math.PI}});
export const MOST=70,STEP=Math.PI/12,TURNS=24;

export const WALLS=Object.freeze([
 {id:'cream',name:'Cream plaster',price:0,kind:'plaster',color:'#efe3c8',low:'#e9e4d6'},
 {id:'sage',name:'Sage and cream',price:180,kind:'plaster',color:'#efe6d0',low:'#93a084'},
 {id:'sprig',name:'Clover sprigs',price:320,kind:'paper',paper:'sprig',color:'#f0ead6',ink:'#7f9a6a',ink2:'#c98f86',low:'#f1ede2'},
 {id:'swallow',name:'Swallow paper',price:380,kind:'paper',paper:'swallow',color:'#cfdbe0',ink:'#40566b',ink2:'#f4efe2',low:'#f1ede2'},
 {id:'butter',name:'Butter stripes',price:260,kind:'paper',paper:'stripe',color:'#f3e2b0',ink:'#ecd08a',ink2:'#fbf3d8',low:'#f4eedd'},
 {id:'night',name:'Night sky paper',price:520,kind:'paper',paper:'star',color:'#2b3a55',ink:'#e4c987',ink2:'#8fa3c4',low:'#3a4b66'},
 {id:'shiplap',name:'White boards',price:300,kind:'boards',color:'#f1ede4'},
 {id:'logs',name:'Log wall',price:420,kind:'logs',color:'#b8936a'},
 {id:'clay',name:'Warm clay',price:240,kind:'plaster',color:'#d6b8a2',low:null},
 {id:'dusty',name:'Dusty rose',price:240,kind:'plaster',color:'#dcbcb0',low:'#f1ede2'},
]);
export const FLOORS=Object.freeze([
 {id:'oak',name:'Oak boards',price:0,tex:'wood_floor',size:2.2,rough:.62,color:'#988270'},
 {id:'pale',name:'Pale boards',price:220,tex:'laminate_floor_02',size:2.4,rough:.6,color:'#c4b6a0'},
 {id:'honey',name:'Honey boards',price:260,tex:'wooden_floor_02',size:2.2,rough:.55,color:'#ab9175'},
 {id:'zigzag',name:'Herringbone oak',price:480,tex:'herringbone_parquet',size:2.0,rough:.5,color:'#947e69'},
 {id:'dark',name:'Old dark boards',price:320,tex:'dark_wooden_planks',size:2.2,rough:.7,color:'#746455'},
 {id:'clay',name:'Clay tiles',price:360,tex:'terracotta_floor_tiles',size:2.4,rough:.7,color:'#aa8a75'},
 {id:'sand',name:'Sand tiles',price:360,tex:'interior_tiles',size:2.0,rough:.45,color:'#c4b59e'},
 {id:'stone',name:'Field stone',price:420,tex:'stone_tiles_02',size:2.4,rough:.8,color:'#a59d90'},
]);
export const CATS=Object.freeze([['seat','Seats'],['bed','Beds'],['table','Tables'],['store','Cupboards'],['light','Light & warmth'],['rug','Rugs'],['green','Plants'],['wall','On the wall'],['small','Little things']]);

/* place: f stands on the floor, r lies on it, w hangs on a wall, c hangs from the ceiling, t stands on something (or on the floor).
   size: width, height, depth. seat: [forward of the middle, height, width for sitting]. top: rows of [height, x0, z0, x1, z1] where little things can stand.
   nice: how much it adds to the comfort of a room. model: a scan of its own in assets/models/house. */
const p=(id,name,cat,place,price,size,nice,more={})=>Object.freeze({id,name,cat,place,price,size,nice,model:true,...more});
const slab=(y,w,d)=>[y,-w/2,-d/2,w/2,d/2];
export const PIECES=Object.freeze([
 p('sofa','Cream sofa','seat','f',620,[1.571,.797,.658],5,{seat:[.05,.375,1.1]}),
 p('sofa_big','Grand sofa','seat','f',1400,[2.731,1.118,.925],8,{seat:[.12,.55,1.7]}),
 p('armchair','Armchair','seat','f',380,[.848,1.065,.766],4,{seat:[.10,.48,0]}),
 p('chair_green','Green velvet chair','seat','f',420,[.673,1.059,.664],4,{seat:[.08,.45,0]}),
 p('lounge','Leather lounge chair','seat','f',760,[1.009,1.169,1.19],5,{seat:[.18,.42,0]}),
 p('rocker','Rocking chair','seat','f',340,[.708,.995,.833],4,{seat:[.10,.43,0],rock:true}),
 p('chair_white','White kitchen chair','seat','f',90,[.432,.956,.54],2,{seat:[.05,.446,0]}),
 p('chair_leather','Leather chair','seat','f',220,[.434,.973,.576],3,{seat:[.10,.45,0]}),
 p('bench_red','Red bench','seat','f',260,[1.165,.889,.497],3,{seat:[.02,.651,.5],top:[[.207,-.5,-.2,.5,.22]]}),
 p('ottoman','Leather footstool','seat','f',240,[.885,.624,.621],2,{seat:[.05,.61,0],top:[slab(.615,.7,.42)]}),
 p('stool_round','Milking stool','seat','f',70,[.425,.437,.442],1,{seat:[0,.43,0]}),
 p('stool_white','White stool','seat','f',80,[.385,.579,.406],1,{seat:[.02,.579,0],top:[slab(.579,.36,.38)]}),
 p('bench_low','Little log bench','seat','f',90,[.464,.318,.32],1,{seat:[0,.318,0],top:[slab(.317,.4,.2)]}),
 p('bed_carved','Carved oak bed','bed','f',1500,[1.494,1.534,2.04],9,{bed:[.44,.1]}),
 p('bed_day','Quilted day bed','bed','f',680,[1.973,1.127,.855],6,{seat:[.12,.50,1.1],bed:[.52,0]}),
 p('table_round','Round table','table','f',420,[1.203,.864,1.203],4,{top:[slab(.864,1.0,1.0)],round:true}),
 p('table_blue','Long blue table','table','f',460,[2.021,.805,.955],4,{top:[slab(.805,1.96,.9)]}),
 p('table_low','Turquoise low table','table','f',560,[1.263,.429,.798],4,{top:[slab(.429,1.14,.68)]}),
 p('table_marble','Marble low table','table','f',480,[1.041,.393,1.041],4,{top:[slab(.393,.76,.76)],round:true}),
 p('table_side','Side table','table','f',140,[.55,.551,.45],2,{top:[slab(.551,.5,.4),slab(.353,.46,.36),slab(.053,.46,.36)]}),
 p('table_plant','Flower stand','table','f',160,[.384,.761,.384],2,{top:[slab(.761,.26,.26)],round:true}),
 p('night_blue','Blue night table','table','f',120,[.505,.616,.509],2,{top:[slab(.616,.44,.44)]}),
 p('night_dark','Dark night table','table','f',210,[.568,.70,.424],2,{top:[slab(.699,.5,.36),[.217,-.25,-.18,.25,.18]]}),
 p('console','Swan leg table','table','f',640,[1.543,.949,.589],5,{top:[slab(.948,1.4,.46)],wallish:true}),
 p('dresser_oak','Oak dresser','store','f',520,[1.327,.83,.575],4,{top:[slab(.83,1.24,.46)],wallish:true}),
 p('cupboard_white','White cupboard','store','f',480,[1.195,1.182,.617],4,{top:[slab(1.182,1.1,.48)],wallish:true}),
 p('cupboard_blue','Blue kitchen dresser','store','f',720,[.857,2.209,.621],5,{top:[[1.004,-.38,-.2,.38,.22],[1.359,-.36,-.26,.36,-.06],[1.629,-.36,-.26,.36,-.06],[1.883,-.36,-.26,.36,-.06]],wallish:true}),
 p('drawers','Seed drawers','store','f',560,[1.372,.873,.806],4,{top:[slab(.87,1.24,.62)],wallish:true}),
 p('commode','Chest of drawers','store','f',640,[1.201,1.212,.581],5,{top:[slab(1.212,1.1,.48)],wallish:true}),
 p('cabinet_carved','Carved cabinet','store','f',1250,[1.478,2.03,.96],8,{top:[[2.03,-.6,-.4,.6,.24]],wallish:true}),
 p('cabinet_glass','Glass front cabinet','store','f',1350,[1.86,2.056,.616],8,{top:[[.839,-.86,.06,.86,.24]],wallish:true}),
 p('shelf_big','Big book shelf','store','f',420,[1.264,1.898,.535],4,{top:[1.898,1.53,1.174,.884,.618,.361,.099].map(y=>slab(y,1.08,.44)),wallish:true}),
 p('shelf_light','Cubby shelf','store','f',360,[1.078,1.556,.372],3,{top:[1.542,1.165,.79,.413].map(y=>slab(y,1.0,.3)),wallish:true}),
 p('shelf_steel','Tall drawer shelf','store','f',460,[1.141,1.881,.488],4,{top:[1.755,1.451,1.13].map(y=>slab(y,1.0,.38)),wallish:true}),
 p('chest','Travel chest','store','f',380,[.959,.619,.523],4,{wallish:true}),
 p('suitcases','Two old suitcases','store','f',180,[1.608,.568,.239],2,{wallish:true}),
 p('basket_lid','Basket with a lid','store','f',60,[.347,.20,.254],1),
 p('stove_tall','Tall iron stove','light','f',980,[1.098,2.219,1.255],7,{fire:[.12,.52,.36],wallish:true}),
 p('cooker','Kitchen cooker','light','f',520,[.503,.859,.648],3,{top:[slab(.857,.44,.5)],wallish:true}),
 p('chandelier','Brass chandelier','light','c',1100,[.746,.798,.816],7,{glow:[0,-.52,0,'#ffd9a0',9]}),
 p('lantern_big','Copper hall lantern','light','c',760,[.579,.878,.575],5,{glow:[0,-.62,0,'#ffc27a',7]}),
 p('lamp_oil','Rose oil lamp','light','t',220,[.22,.802,.22],3,{glow:[0,.52,0,'#ffcf92',5]}),
 p('plant_tall','Tall ivy pot','green','f',190,[.583,1.352,.566],3),
 p('plant_leaf','Arrow leaf pot','green','f',170,[.701,.841,.657],3),
 p('plant_small','Little aloe','green','t',40,[.168,.267,.185],1),
 p('vase_white','White vase','small','t',60,[.204,.40,.204],1),
 p('vase_brass','Brass jug','small','t',150,[.21,.529,.21],2),
 p('clock_mantel','Mantel clock','small','t',260,[.342,.16,.126],2,{does:'clock'}),
 p('horse_white','Rearing horse','small','t',300,[.244,.33,.162],3),
 p('horse_bronze','Bronze horse head','small','t',480,[.215,.419,.334],4),
 p('books','Old book set','small','t',140,[.551,.237,.163],2),
 p('chess','Chess board','small','t',240,[.476,.097,.476],2),
 p('cake_carrot','Carrot cake','small','t',45,[.225,.098,.225],1),
 p('cake_berry','Berry cake','small','t',55,[.244,.079,.24],1),
 p('tea','Tea for three','small','t',130,[.918,.165,.484],2),
 p('goblets','Brass cups','small','t',120,[.453,.273,.298],1),
 p('pot','Red cooking pot','small','t',70,[.263,.178,.18],1),
 p('bowl','Root wood bowl','small','t',70,[.313,.094,.309],1),
 p('basket','Willow basket','small','t',50,[.383,.117,.295],1),
 p('pillows','Zigzag pillows','small','t',90,[.94,.45,.452],2),
 p('clock_tall','Grandfather clock','store','f',1200,[.626,2.191,.427],7,{does:'clock',wallish:true}),
 p('spinning','Spinning wheel','small','f',540,[.489,.966,1.025],4),
 p('mirror_gold','Gold mirror','wall','w',420,[.73,1.116,.039],4,{at:1.35,does:'look'}),
 p('shelf_wall','Red wall shelf','wall','w',150,[.511,1.125,.367],2,{at:1.45,top:[[-.06,-.2,.06,.2,.3],[.21,-.2,.05,.2,.26],[-.48,-.2,.08,.2,.33]]}),
 p('ukulele','Ukulele','wall','w',210,[.178,.527,.051],2,{at:1.45,does:'tune'}),
 p('darts','Dart board','wall','w',110,[.451,.451,.04],1,{at:1.62}),
 p('frame_gold','Gold picture frame','wall','w',360,[.826,.964,.111],4,{at:1.55,pic:true}),
 p('frame_oval','Oval picture frame','wall','w',240,[.539,.703,.044],3,{at:1.55,pic:true}),
 p('frame_white','White picture frame','wall','w',160,[1.09,.725,.048],3,{at:1.55,pic:true}),
 p('frame_thin','Thin gold frame','wall','w',200,[.965,.743,.032],3,{at:1.55,pic:true}),
 p('rug_braid','Braided rug','rug','r',180,[1.9,.02,1.9],3,{model:false,rug:'braid',round:true}),
 p('rug_star','Red star rug','rug','r',320,[2.7,.02,1.8],4,{model:false,rug:'star'}),
 p('rug_meadow','Meadow rug','rug','r',360,[2.7,.02,1.8],4,{model:false,rug:'meadow'}),
 p('rug_blue','Blue border rug','rug','r',340,[2.9,.02,2.0],4,{model:false,rug:'blue'}),
 p('rug_horse','Running horses rug','rug','r',520,[2.9,.02,1.9],5,{model:false,rug:'horse'}),
 p('rug_stripe','Striped runner','rug','r',160,[2.2,.02,.8],2,{model:false,rug:'stripe'}),
 p('rug_wool','Wool fleece','rug','r',210,[1.25,.05,.85],2,{model:false,rug:'wool'}),
]);
const BY=new Map(PIECES.map(q=>[q.id,q]));
export const pieceOf=id=>BY.get(id)||null,wallOf=id=>WALLS.find(q=>q.id===id)||WALLS[0],floorOf=id=>FLOORS.find(q=>q.id===id)||FLOORS[0];

/* ---- places ---- */
const num=(v,lo,hi)=>{v=Math.round(Number(v));return Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):0;};
export const angle=t=>((t%TURNS)+TURNS)%TURNS*STEP;
/** half width and half depth of the upright box round a turned piece */
export function reach(q,t){const a=angle(t),c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),w=q.size[0]/2,d=q.size[2]/2;return q.round?[w,d]:[w*c+d*s,w*s+d*c];}
/** the four corners of a piece on the floor, a little smaller than it is, so that things may touch */
export function corners(q,x,z,t,less=.02){const a=angle(t),c=Math.cos(a),s=Math.sin(a),w=q.size[0]/2-less,d=q.size[2]/2-less;return [[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+u*c+v*s,z-u*s+v*c]);}
/** do two turned boxes overlap (the axes of both are tried) */
export function overlap(A,B){for(const P of[A,B])for(let i=0;i<2;i++){const nx=P[i+1][1]-P[i][1],nz=P[i][0]-P[i+1][0];let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const [x,z] of A){const v=x*nx+z*nz;a0=Math.min(a0,v);a1=Math.max(a1,v);}for(const [x,z] of B){const v=x*nx+z*nz;b0=Math.min(b0,v);b1=Math.max(b1,v);}if(a1<=b0||b1<=a0)return false;}return true;}
const box=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
/** where nothing may stand: the chimney with its warm stones, and the way in at the door */
export const KEEP=Object.freeze([box(HEARTH.x-HEARTH.w/2,-ROOM.d/2,HEARTH.x+HEARTH.w/2,-ROOM.d/2+HEARTH.deep+HEARTH.apron),box(DOOR.x-.6,ROOM.d/2-1.05,DOOR.x+.6,ROOM.d/2)]);
/** the wall a hanging piece belongs to, by its turn: 0 back, 6 left, 12 front, 18 right */
export const SIDES=Object.freeze({0:'back',6:'left',12:'front',18:'right'});
export function onWall(side,u,y,q){const W=ROOM.w/2,D=ROOM.d/2;return side==='back'?{x:u,z:-D,t:0}:side==='front'?{x:u,z:D,t:12}:side==='left'?{x:-W,z:u,t:6}:{x:W,z:u,t:18};}
/** why a piece may not be there: '' when it may. `rows` are the other pieces of the room. */
export function wrong(q,r,rows){
 const x=r.x/100,z=r.z/100,W=ROOM.w/2,D=ROOM.d/2,[rx,rz]=reach(q,r.t);
 if(q.place==='w'){const side=SIDES[r.t];if(!side)return 'It hangs flat on a wall.';const u=side==='back'||side==='front'?x:z,most=side==='back'||side==='front'?W:D,y=r.y/100,w=q.size[0]/2,h=q.size[1]/2;
  if(Math.abs(u)+w>most-.05)return 'The wall ends there.';if(y-h<.3||y+h>ROOM.h-.08)return 'A little higher or lower, please.';
  for(const o of OPEN[side])if(Math.abs(u-o.at)<w+o.w/2+.12&&y+h>o.y-.12&&y-h<o.y+o.h+.12)return o.kind==='door'?'The door is there.':'The window is there.';
  if(side==='back'&&Math.abs(u-HEARTH.x)<HEARTH.w/2+w&&!(Math.abs(u-HEARTH.x)+w<HEARTH.w/2-.02&&y-h>HEARTH.shelf+.05))return 'The chimney is there.';
  for(const o of rows){const p=pieceOf(o.i);if(!p||p.place!=='w'||o.t!==r.t)continue;const v=side==='back'||side==='front'?o.x/100:o.z/100;if(Math.abs(v-u)<w+p.size[0]/2+.02&&Math.abs(o.y/100-y)<h+p.size[1]/2+.02)return 'Something hangs there already.';}
  return '';}
 if(Math.abs(x)+rx>W+.005||Math.abs(z)+rz>D+.005)return 'The wall is in the way.';
 if(q.place==='c'){for(const o of rows){const p=pieceOf(o.i);if(p?.place==='c'&&Math.hypot(o.x/100-x,o.z/100-z)<(p.size[0]+q.size[0])/2)return 'Two lamps would knock together.';}return z<-D+HEARTH.deep+.5&&Math.abs(x)<HEARTH.w/2+.4?'Too near to the chimney.':'';}
 const me=corners(q,x,z,r.t);
 if(q.place==='r'){return overlap(me,KEEP[0])?'Not into the fire.':'';}
 if(q.place==='t'&&r.y>0){for(const o of rows){const p=pieceOf(o.i);if(p?.place==='t'&&Math.abs(o.y-r.y)<4&&overlap(me,corners(p,o.x/100,o.z/100,o.t)))return 'Something stands there already.';}return '';}
 for(const k of KEEP)if(overlap(me,k))return k===KEEP[0]?'Keep the fire clear.':'Keep the way to the door free.';
 for(const o of rows){const p=pieceOf(o.i);if(!p||p.place!=='f'&&!(p.place==='t'&&o.y===0))continue;if(overlap(me,corners(p,o.x/100,o.z/100,o.t)))return 'Something stands there already.';}
 return '';}
/** the tops a little thing could stand on at (x,z), highest first: [height in cm, the row it stands on] ; the shelf over the fire counts too */
export function topsAt(x,z,rows,q=null){const out=[];for(const o of rows){const p=pieceOf(o.i);if(!p?.top)continue;const a=angle(o.t),c=Math.cos(a),s=Math.sin(a),dx=x-o.x/100,dz=z-o.z/100,u=dx*c-dz*s,v=dx*s+dz*c;for(const [y,x0,z0,x1,z1] of p.top)if(u>=x0&&u<=x1&&v>=z0&&v<=z1)out.push([Math.round(((p.place==='w'?o.y/100:0)+y)*100),o]);}
 if(Math.abs(x-HEARTH.x)<HEARTH.w/2&&z<-ROOM.d/2+HEARTH.lip&&z>-ROOM.d/2)out.push([Math.round(HEARTH.shelf*100),null]);return out.sort((a,b)=>b[0]-a[0]);}
/** a free place for a new piece, near the middle first */
export function freePlace(q,rows){const near=[];
 if(q.place==='w'){for(const [t,side] of[[0,'back'],[6,'left'],[18,'right'],[12,'front']]){const most=side==='back'||side==='front'?ROOM.w/2:ROOM.d/2;for(let k=0;k<=most*10;k++)for(const g of k?[1,-1]:[1]){const p=onWall(side,g*k/10),r={i:q.id,x:Math.round(p.x*100),z:Math.round(p.z*100),y:Math.round((q.at||1.5)*100),t};if(!wrong(q,r,rows))return r;}}return null;}
 if(q.place==='t')for(const o of [...rows,null]){const tops=o?pieceOf(o.i)?.top&&[pieceOf(o.i),o]:0;if(o&&!tops)continue;const at=o?tops[0].top.map(([y,x0,z0,x1,z1])=>[y,(x0+x1)/2,(z0+z1)/2,(x1-x0)/2]):[[HEARTH.shelf,0,0,HEARTH.w/2]];
   for(const [y,mx,mz,w] of at)for(const k of[0,.5,-.5,.85,-.85]){let x,z;if(o){const a=angle(o.t),c=Math.cos(a),s=Math.sin(a),u=mx+k*w*.8;x=o.x/100+u*c+mz*s;z=o.z/100-u*s+mz*c;}else{x=HEARTH.x+k*w*.8;z=-ROOM.d/2+HEARTH.lip/2;}const r={i:q.id,x:Math.round(x*100),z:Math.round(z*100),y:Math.round(((o&&tops[0].place==='w'?o.y/100:0)+y)*100),t:o?o.t%TURNS:0};if(!wrong(q,r,rows))return r;}}
 for(let k=0;k<64;k++)for(let j=0;j<41;j++)near.push([(k-32)*.15,(j-20)*.15]);near.sort((a,b)=>Math.hypot(a[0],a[1]-.6)-Math.hypot(b[0],b[1]-.6));
 for(const [x,z] of near){const r={i:q.id,x:Math.round(x*100),z:Math.round(z*100),y:0,t:0};if(!wrong(q,r,rows))return r;}return null;}

/* ---- what is kept ---- */
export function cleanRow(o){const q=pieceOf(o?.i);if(!q)return null;const r={i:q.id,x:num(o.x,-480,480),z:num(o.z,-320,320),y:q.place==='w'||q.place==='t'?num(o.y,0,280):0,t:num(o.t,0,TURNS-1)};if(q.pic&&o.p)r.p=num(o.p,0,999);if(o.off)r.off=1;return r;}
export function cleanRoom(o){const r={w:wallOf(o?.w).id,f:floorOf(o?.f).id,p:[]};for(const q of Array.isArray(o?.p)?o.p:[]){const k=cleanRow(q);if(k&&r.p.length<MOST)r.p.push(k);}return r;}
/** the whole of it: rooms by ranch, what was taken down again, papers and floors already bought, the last night slept through */
const ids=l=>Array.isArray(l)?l:[];
export function clean(o){const r={r:{},shed:{},walls:[],floors:[],slept:num(o?.slept,0,999)};for(const k of Object.keys(o?.r||{}))if(/^[a-z]{2,16}$/.test(k))r.r[k]=cleanRoom(o.r[k]);for(const k of Object.keys(o?.shed||{}))if(BY.has(k)){const n=num(o.shed[k],0,99);if(n)r.shed[k]=n;}
 r.walls=[...new Set(ids(o?.walls).filter(k=>WALLS.some(q=>q.id===k)))];r.floors=[...new Set(ids(o?.floors).filter(k=>FLOORS.some(q=>q.id===k)))];if(o?.seen)r.seen=1;return r;}

/* ---- how comfortable it is ---- */
export const HEARTS=Object.freeze([0,14,32,56,84]);          // comfort needed for one to five hearts
/** a second piece of the same kind adds half, a third nothing: a room full of one stool is no home */
export function comfort(rows){const n={},cats=new Set();let v=0;for(const o of rows){const q=pieceOf(o.i);if(!q)continue;const k=n[o.i]=(n[o.i]||0)+1;v+=k===1?q.nice:k===2?q.nice/2:0;cats.add(q.cat);}v+=cats.size*2;let h=0;for(const need of HEARTS)if(v>=need)h++;return {points:Math.round(v),hearts:rows.length?h:0,next:HEARTS[h]??null};}
/** what a night in the own bed brings, once a day of the calendar */
export const MORNING=Object.freeze([0,20,40,70,100,150]);

/* ---- how the rooms look when somebody moves in ---- */
const row=(i,x,z,t=0,y=0,p=0)=>({i,x,z,y,t,...(p?{p}:{})});
export const STARTS=Object.freeze({
 meadowlark:{w:'cream',f:'oak',p:[row('bed_day',-355,-95,6),row('table_round',215,45),row('chair_white',215,-40,0),row('chair_white',305,45,18),row('rug_braid',0,-60),row('rocker',115,-165,20),row('night_blue',-445,42,6)]},
 loon:{w:'shiplap',f:'pale',p:[row('bed_day',-355,-95,6),row('table_marble',0,20),row('chair_white',95,30,18),row('rug_blue',0,-20),row('shelf_light',230,-300)]},
 barleyfold:{w:'butter',f:'honey',p:[row('bed_day',-355,-95,6),row('table_blue',235,60),row('chair_white',195,-20,0),row('chair_white',275,-20,0),row('rug_stripe',0,-80),row('cupboard_white',-200,-285)]},
 windfall:{w:'sprig',f:'oak',p:[row('bed_day',-355,-95,6),row('table_round',215,45),row('chair_white',215,-40,0),row('bowl',215,45,0,86),row('rug_meadow',0,-20),row('basket_lid',-160,-290)]},
 sundown:{w:'clay',f:'clay',p:[row('bed_day',-355,-95,6),row('table_low',0,-20),row('bench_low',-80,40,18),row('rug_star',0,-10),row('drawers',215,-275)]},
 firelight:{w:'logs',f:'dark',p:[row('bed_day',-355,-95,6),row('table_side',110,-190),row('armchair',150,-70,20),row('rug_wool',0,-140),row('chest',-200,-290)]},
});
export const startRoom=id=>cleanRoom(STARTS[id]||STARTS.meadowlark);

/* ---- the key ---- */
export const LETTER=Object.freeze({id:'house-key',from:'Wren',title:'The key to your house',body:'I have found the key to the farmhouse! It was under the third flower pot, where nobody ever looks. I have swept the floor and lit the fire, and I put in a bed, a table and a rug so that you do not have to sit on the boards. The rest is up to you. Go up the steps of the porch and open the front door. Inside, press Furnish, and make it yours. And wipe your boots.'});
/** once somebody has been inside, nobody needs to be told where the key is */
export const letterDue=(s,k=clean(s?.rooms))=>k.seen?null:LETTER;
export const houseLetter=l=>l?.id===LETTER.id&&l.from===LETTER.from&&l.title===LETTER.title&&l.body===LETTER.body?LETTER:null;
/** the most hearts any of somebody's rooms has */
export const bestHearts=o=>Math.max(0,...Object.values(clean(o).r).map(r=>comfort(r.p).hearts));
