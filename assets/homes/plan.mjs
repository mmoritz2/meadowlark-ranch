/* The five ranches to live on besides Meadowlark, each in its own land: where they lie and what belongs to them. Numbers only, no pictures
   (the buildings: assets/homes/{windfall,sundown,firelight,loon,barleyfold}.js).
     windfall   an orchard on the round hill between Loon Lake and Barleyfold: stone, dark timber and thatch
     sundown    a clay house with an arcade in the flat red land behind Dry Gulch
     firelight  a log lodge under the rock wall of Frostpine, beside the frozen pond
     loon       a lake house of boards and a white stable on the east shore of Loon Lake
     barleyfold the big red barn of the farm village on the east road, with a silo and a butter-coloured farmhouse
   They stand in the world from the first day, with a board at the gate. features/ranch.js reads the rows (HOME_RANCHES), the land is
   made level before anything grows on it (levelHomes), and trees, rocks and bushes step aside (HOME_GLADES, assets/make-room.mjs).
   A stable is a row along z whose horses look towards -x; the place of each stall is barn.z0 + k * barn.step. */
const f=Object.freeze,row=(...l)=>f(l.map(f));
export const HOMES=f({
 windfall:f({id:'windfall',at:f([190,52]),
  barn:f({x:205.2,z0:41.6,step:3.3,n:8,post:1.68}),pasture:f({x1:209.6,x2:222.4,z1:39,z2:66}),
  house:f({x:172.4,z:54,turn:Math.PI/2}),spot:f([190,47.5,0]),sign:f([193.6,34.2,Math.PI]),gate:f({x:190,z:37.6,turn:Math.PI}),
  plots:row(['o1',176,0],['o2',163,0],['o3',150,-1],['o4',204,0],['o5',217,1],['o6',206,13])}),
 sundown:f({id:'sundown',at:f([-349,212]),
  barn:f({x:-333.4,z0:196.6,step:3.3,n:8,post:1.66}),pasture:f({x1:-391,x2:-368,z1:197,z2:221}),
  house:f({x:-351,z:188.6,turn:0}),spot:f([-347,219.5,Math.PI]),sign:f([-342.6,229.6,0]),gate:f({x:-347,z:225.5,turn:0}),
  plots:row(['s1',-318,192],['s2',-318,205],['s3',-318,218],['s4',-384,231.5],['s5',-370,231.5],['s6',-384,187])}),
 firelight:f({id:'firelight',at:f([-269,-300]),
  barn:f({x:-255.4,z0:-311.4,step:3.3,n:8,post:1.62}),pasture:f({x1:-285,x2:-263.4,z1:-283,z2:-267}),
  house:f({x:-266.6,z:-317.6,turn:0}),spot:f([-277,-299,Math.PI/2]),sign:f([-284.4,-303.8,-Math.PI/2]),gate:f({x:-281,z:-299,turn:-Math.PI/2}),
  plots:row(['f1',-257,-259],['f2',-243.5,-256],['f3',-246,-243.8],['f4',-292,-264],['f5',-306,-264],['f6',-318,-262])}),
 loon:f({id:'loon',name:'Loon Lake Shore',at:f([68,20]),
  barn:f({x:82,z0:2,step:3.3,n:8,post:1.57}),pasture:f({x1:67,x2:76,z1:1,z2:30}),
  house:f({x:61,z:15,turn:-Math.PI/2}),spot:f([61.6,32.6,2.7]),sign:f([54.6,29.6,-Math.PI/2]),gate:f({x:57.6,z:32.6,turn:-Math.PI/2}),
  plots:row(['k1',76,42],['k2',76,54],['k3',76,66],['k4',90,6],['k5',31,36],['k6',46,45]),
  fences:row([76,17.4],[76,30],[67,30],[67,1],[76,1],[76,13.6]),more:f([row([57.6,30.0],[57.6,24.4],[60.2,22.2]),row([57.6,35.2],[69.4,35.4]),row([84.6,28.2],[84.6,35.4],[82.6,35.4]),row([84.6,-1.2],[84.6,-4.4],[67,-4.4],[63.2,-1.6],[62.6,6.6])]),
  props:row(['trough',74.8,23,Math.PI/2,1],['haybale',69.4,5.4,.5,1],['bench',55.6,24.4,-Math.PI/2,1],['barrel',80.2,-1.5,.3,1],['haybale',79.6,30.4,.2,1]),
  boat:f([53.6,27.4,.75]),bell:f([64.6,24.6,-.6]),step:f([79.4,28.2]),
  ground:f([f({box:f([51,-5,85,37]),on:row([59,31.6,79.6,33.6],[77.4,-2.6,79.9,33.2],[65.2,-2.4,78,-1.7],[65.1,-1.8,65.6,31.8],[54.3,13.9,55.2,32.2],[52.6,31.8,60,33.4])})])}),
 barleyfold:f({id:'barleyfold',name:'Barleyfold Homestead',at:f([212,-90]),
  barn:f({x:218,z0:-97,step:3.3,n:10,post:1.60}),pasture:f({x1:184.5,x2:212.5,z1:-143.6,z2:-126.4}),
  house:f({x:205.4,z:-74.5,turn:Math.PI/2}),spot:f([213.8,-91.5,0]),sign:f([209.4,-105.4,-2.5]),gate:f({x:213.6,z:-100.2,turn:Math.PI}),silo:f([218.7,-102.5,1.5,7.4]),
  plots:row(['b1',230,-106],['b2',230,-94],['b3',230,-82],['b4',230,-70],['b5',242,-106],['b6',242,-94],['b7',242,-82],['b8',242,-70]),
  fences:row([200.4,-126.4],[212.5,-126.4],[212.5,-143.6],[184.5,-143.6],[184.5,-126.4],[196.6,-126.4]),more:f([row([211.2,-100.2],[208.2,-100.2]),row([212.0,-82.6],[212.0,-77.0]),row([212.0,-72.0],[212.0,-66.2],[201.4,-66.2],[200.6,-80.6])]),
  props:row(['trough',204,-141.8,0,1],['haybale',188,-129,.5,1],['haybale',189.8,-129.6,-.3,1],['barrel',216.0,-65.6,.3,1],['bench',213.0,-67.4,-Math.PI/2,1]),
  sacks:row([216.7,-104.6,.3,1],[217.2,-105.0,1.2,0],[216.5,-105.3,2,0]),step:f([215.4,-66.6]),
  ground:f([f({box:f([203,-109,221,-63]),on:row([212.6,-104.5,215.6,-66],[211.2,-75.6,213,-73.4],[212,-108,215,-103])})])})});

/** Meadowlark itself (assets/homes/meadowlark.js). Its stable row looks the other way, into the yard: face 1. */
export const MEADOW=f({barn:f({x:-29.9,z0:-31.5,step:3.3,n:6,face:1,post:1.57}),hall:f({x:-16.6,z:-15.9,turn:0}),house:f({x:10.6,z:-26.6,turn:0})});

/* ---- the lie of the land ---- */
const clamp=v=>Math.max(0,Math.min(1,v)),soft=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
/* metres outside a rectangle, nothing inside it */
const off=(x,z,r)=>Math.hypot(Math.max(r[0]-x,0,x-r[2]),Math.max(r[1]-z,0,z-r[3]));
/* under a stable the floor is as flat as a table: [ground it covers, how high] */
const FLOORS=[[[201.2,37.6,209.4,68.4],12.95],[[-259.8,-315.6,-251.6,-284.8],4.45],[[80.0,-.6,84.6,27.8],-1.18],[[56.4,9,64.6,21],.44],[[215.2,-99.6,221,-64.6],1.12],[[201.7,-80.2,211.7,-68.8],1.48],[[-32.5,-34,-27.6,-12.6],.9]];
/** the height the ground gets, told from the one it had */
export function levelled(x,z,old){const h=shaped(x,z,old);for(const [r,y]of FLOORS){const d=off(x,z,r);if(d<3)return h+(y-h)*(1-soft(.6,3,d));}return h;}
function shaped(x,z,old){
 /* the hill keeps a quarter of its roundness where the yard is, and most of it where the horses graze */
 let d=off(x,z,[167,40,222,67]);
 if(d<(z>67?15:10)){const keep=.25+.45*soft(206,222,x),h=12.9+(old-12.9)*keep;return old+(h-old)*(1-soft(0,z>67?15:10,d));}
 /* under the rock wall: level along the stable, falling gently towards the station */
 d=off(x,z,[-280,-321,-252.5,-285]);
 if(d<7&&!(x<-271&&z<-317)){const h=4.45+.082*(Math.min(x,-253)+255.4),h1=h+(old-h)*.12;return old+(h1-old)*(1-soft(0,x>-252.5?4.5:7,d))*(1-soft(-272.5,-277,-Math.min(0,z+314)>0?x:-272)*soft(-314,-318,z));}
 return old;
}
/* the plots of Meadowlark itself lie on a slope too (their rows: features/ranch.js) */
const HOME_PLOTS=row(['l1',-40,56],['l2',-40,68],['l3',-52,56],['l4',-52,68],['l5',-34,80],['l6',-22,80],['l7',-82,44],['l8',-82,56]);
/** a plot is nearly level, so that a building stands on it with both feet: `mid` = the height in its middle, d = metres outside it */
export const padded=(old,mid,d)=>d>=5?old:old+(mid+(old-mid)*.14-old)*(1-soft(0,5,d));
/** heights: the grid of the whole land, (segments+1) squared, from -500,-500 on */
export function levelHomes(heights,segments,step){
 let changed=0;
 for(const [x0,z0,x1,z1]of[[156,29,233,83],[-288,-329,-247,-277],[52,-5,89,33],[197,-104,225,-60],[-37,-38,-23,-8]])
  for(let iz=Math.floor((z0+500)/step);iz<=Math.ceil((z1+500)/step);iz++)for(let ix=Math.floor((x0+500)/step);ix<=Math.ceil((x1+500)/step);ix++){
   const i=iz*(segments+1)+ix,h=levelled(ix*step-500,iz*step-500,heights[i]);if(h!==heights[i]){heights[i]=h;changed++;}}
 for(const plots of[...Object.values(HOMES).map(h=>h.plots),HOME_PLOTS])for(const [,px,pz]of plots){const n=segments+1,at=(x,z)=>{const gx=(x+500)/step,gz=(z+500)/step,i=Math.floor(gx),j=Math.floor(gz),u=gx-i,v=gz-j,h=(a,b)=>heights[(j+b)*n+i+a];return (h(0,0)*(1-u)+h(1,0)*u)*(1-v)+(h(0,1)*(1-u)+h(1,1)*u)*v;},mid=at(px,pz),R=11;
  for(let iz=Math.floor((pz-R+500)/step);iz<=Math.ceil((pz+R+500)/step);iz++)for(let ix=Math.floor((px-R+500)/step);ix<=Math.ceil((px+R+500)/step);ix++){
   const x=ix*step-500,z=iz*step-500;if(plots.some(([,a,b])=>(a!==px||b!==pz)&&Math.max(Math.abs(x-a),Math.abs(z-b))<5.6))continue;   // the neighbour looks after its own ground
   const i=iz*n+ix,h=padded(heights[i],mid,off(x,z,[px-5.6,pz-5.6,px+5.6,pz+5.6]));if(h!==heights[i]){heights[i]=h;changed++;}}}
 return changed;
}

/* ---- what steps aside: rings that lie over yard, buildings and pasture ---- */
const rings=(r,list)=>list.map(([x,z])=>f({x,z,r}));
/* a rectangle covered with rings */
const cover=(x0,z0,x1,z1,r)=>{const out=[],s=r*1.35,nx=Math.max(1,Math.ceil((x1-x0)/s)),nz=Math.max(1,Math.ceil((z1-z0)/s));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)out.push([x0+(i+.5)*(x1-x0)/nx,z0+(j+.5)*(z1-z0)/nz]);return rings(r,out);};
export const HOME_GLADES=f([
 ...cover(167,37,224,68,6),...cover(185,6,195,37,5),...cover(176,69,214,87,6),
 ...cover(-393,181,-364,222,6),...cover(-366,181,-329,229,6),...cover(-353,229,-341,240,5),
 ...cover(-281,-322,-250,-285,6),...cover(-286,-284,-262,-266,5),...cover(-296,-303,-283,-295,4),
 ...cover(56,8,85,34,6),...cover(65,-4,85,8,5),...cover(50,28,58,36,4),
 ...cover(202,-101,221,-65,5),...cover(184,-144,213,-126,5),f({x:209.8,z:-104.6,r:4}),
 ...cover(4,-31,19,-20,4),...cover(-33,-34,-26,-12,4),...cover(-21.5,-20,-12,-11,4)]);
/** ground that belongs to one of the yards: no sapling is set there */
export const homeGround=(x,z)=>HOME_GLADES.some(g=>Math.hypot(x-g.x,z-g.z)<g.r+.8);

/* ---- the apple trees: x, z, height, turned by ---- */
const tree=(x,z,i)=>f([x+Math.sin(i*2.7)*.5,z+Math.cos(i*4.1)*.5,3.9+.9*(.5+.5*Math.sin(i*5.3)),i*2.4%6.28]);
export const APPLE_TREES=f([
 ...[10,17,24,31].flatMap((z,i)=>[tree(184.8,z,i*2),tree(195.2,z,i*2+1)]),
 ...[73,79.5,86].flatMap((z,j)=>[177,184.5,192,199.5,207].map((x,i)=>tree(x+(j%2)*3.4,z,j*5+i+11)))]);

/* ---- no grass where people and horses walk every day, nor inside a building ---- */
const inside=(x,z,x0,z0,x1,z1)=>x>x0&&x<x1&&z>z0&&z<z1;
export function bare(x,z){
 if(x>150&&z>4&&z<90&&x<230)return inside(x,z,176.5,40,208.4,66.5)&&!(x<199&&x>181&&z>47&&z<62&&Math.hypot(x-190,(z-54)*1.1)<6)||inside(x,z,168,47.5,177,60.5)||Math.abs(x-190)<1.7&&z<41&&z>6;
 if(x<-325&&z>178&&z<240)return inside(x,z,-366,183,-330,226)||Math.abs(x+347)<2.4&&z<236;
 if(x<-248&&z<-284&&z>-325&&x>-284)return inside(x,z,-279,-314,-251.6,-287)||inside(x,z,-273,-323,-260,-312);
 if(x>50&&x<86&&z>-6&&z<37)return inside(x,z,76.9,-2.2,84.4,33)||inside(x,z,58.6,31.4,80,33.8)||inside(x,z,55.4,10,64.3,20);
 if(x>-34&&x<18&&z>-35&&z<-9)return inside(x,z,-32.4,-33.6,-27.2,-12.8)||inside(x,z,-20.8,-19.8,-12.4,-10.6)||inside(x,z,5.4,-29.6,16.4,-20.9);
 if(x>200&&x<222&&z>-109&&z<-62)return inside(x,z,212.4,-104,220.9,-65.2)||inside(x,z,202,-79.8,211.2,-69.2);
 return false;
}

/* ---- the rows for features/ranch.js ---- */
const lies=h=>({own:true,x:h.at[0],z:h.at[1],spot:h.spot,barn:{...h.barn},past:{...h.pasture}});
/** where the two ranches lie that were for sale from the beginning; the rest of their rows stands in features/ranch.js */
export const OLD_HOMES={loon:lies(HOMES.loon),barleyfold:lies(HOMES.barleyfold)};
const rowOf=(h,more)=>({...more,id:h.id,...lies(h),slots:h.plots.map(([id,x,z],i)=>[id,x,z,more.land+i*50])});
export const HOME_RANCHES=[
 rowOf(HOMES.windfall,{label:'Windfall Orchard',emoji:'🌳',price:9000,land:900,pasture:9,perk:'forage',perkMul:.85,perkText:'What grows wild comes back 15% sooner',
  blurb:'A thatched farm on top of the round hill, with apple trees up both sides of the drive. From the bench by the wall you can see half the valley.'}),
 rowOf(HOMES.sundown,{label:'Sundown Hacienda',emoji:'🏠',price:12000,land:1000,pasture:10,perk:'board',perkMul:1.15,perkText:'Guest horses pay 15% more',
  blurb:'A clay house with a cool arcade round a courtyard, a fountain in the middle and red land on every side. It is loveliest when the sun goes down.'}),
 rowOf(HOMES.firelight,{label:'Firelight Lodge',emoji:'🏔️',price:16000,land:1100,pasture:8,perk:'stall',perkMul:1.15,perkText:'Horses in their stalls learn 15% faster',
  blurb:'A house of whole logs under the rock wall of Frostpine. There is always a fire in the hearth, and the frozen pond is right behind it.'})];
