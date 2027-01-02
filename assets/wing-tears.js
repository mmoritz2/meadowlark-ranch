/* Small tears in a dragon's wings: the marks of an old animal that has lived through adventures.
 *
 * Three kinds: a frayed notch in the hem, a little hole in the skin, and an old tear that has healed to a pale raised
 * seam. They are real openings, cut out of the skin and out of its shadow while the picture is drawn, so the wing's shape
 * and its number of triangles stay what they were. Every dragon has a list of its own for each wing and keeps it always.
 * Sizes are metres on the spread wing. How a metre lies on a panel is measured on the wing itself (`wingTears`), so the
 * lists stay right when the wing is given another shape. */
import {leatherWingPose,leatherWingShape} from './leather-wings.js?v=dragon-akhal-1';
export const TEAR={notch:0,hole:1,seam:2};
export const TEAR_SLOTS=3,TEAR_PANELS=4,TEAR_ROWS=2*TEAR_PANELS*TEAR_SLOTS*3;       // two wings, four panels, three tears each, three rows of four numbers
/* One tear: [kind, panel (0 the outermost, 3 beside the body), across (0 the panel's front bone, 1 the next one; on panel 3 the
   ribs, so nothing there goes past the middle: a rider sits beside it), along (0 the wrist, 1 the hem), length, width, lean
   (how far its upper end wanders sideways, parts of its length), seed].
   In a glide the rider looks along the wings, almost flat. From there a notch shows best past the middle of the two outer
   panels (across .5 to .7) or at .7 of the third one, a hole near the panel's front bone (.3 to .4). */
export const WING_TEARS=Object.freeze({
 emberdrake:{
  left:[[0,0,.37,1,.225,.112,.10,1],[0,0,.69,1,.060,.046,-.10,2],[1,0,.57,.70,.085,.026,.10,3],
   [0,1,.57,1,.245,.124,-.10,4],[0,1,.31,1,.045,.042,.10,5],[2,1,.44,.66,.300,0,.12,6],
   [0,2,.40,1,.200,.100,.12,7],[1,2,.62,.74,.120,.042,-.12,8],[1,2,.50,.80,.044,.018,.10,9],
   [0,3,.36,1,.105,.060,-.08,10],[2,3,.30,.66,.240,0,-.14,11]],
  right:[[0,0,.55,1,.210,.106,-.12,21],[1,0,.40,.76,.105,.036,.14,22],[2,0,.62,.62,.280,0,-.10,23],
   [0,1,.36,1,.240,.120,.10,24],[0,1,.66,1,.065,.050,.12,25],[1,1,.53,.72,.050,.020,-.10,26],
   [0,2,.60,1,.200,.096,-.10,27],[0,2,.33,1,.040,.040,-.10,28],[2,2,.42,.68,.220,0,.12,29],
   [0,3,.28,1,.145,.070,.08,30],[1,3,.34,.76,.075,.026,.10,31]]},
 verdant:{
  left:[[0,0,.50,1,.215,.118,-.14,41],[1,0,.62,.70,.055,.021,.12,42],
   [0,1,.67,1,.230,.124,.12,43],[1,1,.34,.70,.120,.044,-.10,44],[0,1,.34,1,.045,.042,-.10,48],
   [0,2,.40,1,.095,.058,.12,45],[2,2,.62,.62,.240,0,-.12,46],[0,3,.32,1,.060,.048,-.08,47]],
  right:[[0,0,.38,1,.100,.060,.10,51],[2,0,.60,.62,.250,0,.12,52],[1,0,.34,.70,.120,.044,.10,56],
   [0,1,.60,1,.230,.122,-.12,53],[1,1,.40,.76,.052,.020,-.12,54],
   [0,2,.69,1,.205,.114,-.08,55],[0,2,.36,1,.045,.042,.10,58],[0,3,.38,1,.070,.050,.08,57]]},
 frostdrake:{
  left:[[0,0,.65,1,.215,.112,.10,61],[1,0,.40,.76,.046,.019,-.10,65],[0,1,.44,1,.080,.052,-.12,62],
   [2,1,.62,.62,.220,0,.10,66],[0,2,.70,1,.200,.106,-.08,64],[1,2,.36,.66,.112,.042,.10,63],[0,3,.30,1,.045,.040,.08,67]],
  right:[[0,0,.43,1,.210,.110,-.12,71],[2,0,.62,.60,.230,0,.10,76],[0,1,.63,1,.220,.114,.10,74],
   [1,1,.35,.66,.115,.042,.10,73],[0,2,.42,1,.070,.050,.12,72],[1,2,.60,.74,.050,.020,.12,75],[0,3,.34,1,.050,.044,-.08,77]]},
 // the younger family
 coaldrake:{
  left:[[0,0,.41,1,.208,.102,-.12,201],[0,0,.71,1,.07,.05,.12,204],[1,0,.56,.7,.114,.044,.11,207],[0,1,.32,1,.237,.123,-.09,202],[0,1,.68,1,.087,.061,-.12,206],[1,1,.6,.74,.108,.042,.13,209],[0,2,.4,1,.235,.115,-.11,203],[1,2,.44,.75,.067,.023,.12,208],[2,2,.62,.63,.21,0,-.12,210],[0,3,.44,1,.094,.065,.11,205]],
  right:[[0,0,.72,1,.204,.095,.11,212],[1,0,.63,.72,.077,.026,.1,216],[2,0,.55,.59,.282,0,-.14,220],[0,1,.56,1,.239,.122,.1,211],[1,1,.38,.76,.064,.024,-.13,218],[2,1,.59,.65,.297,0,.1,219],[0,2,.4,1,.205,.099,.13,213],[0,2,.74,1,.074,.041,.11,214],[1,2,.3,.71,.1,.038,.14,217],[0,3,.48,1,.097,.058,.11,215]]},
 thunderdrake:{
  left:[[0,0,.46,1,.213,.112,.1,221],[2,0,.62,.59,.2,0,-.11,229],[0,1,.5,1,.192,.089,.13,222],[1,1,.62,.79,.08,.029,-.11,226],[1,1,.44,.71,.09,.033,-.12,227],[0,2,.31,1,.228,.118,.12,223],[0,2,.69,1,.086,.052,-.09,225],[2,2,.54,.61,.211,0,-.12,228],[0,3,.44,1,.072,.046,.09,224]],
  right:[[0,0,.5,1,.19,.099,.12,231],[1,0,.62,.75,.089,.031,-.13,237],[2,0,.42,.64,.212,0,-.11,238],[0,1,.38,1,.19,.09,-.1,230],[0,1,.71,1,.055,.041,-.11,234],[1,1,.65,.74,.094,.036,.14,236],[0,2,.53,1,.22,.105,.11,232],[1,2,.38,.77,.082,.032,-.13,235],[0,3,.44,1,.058,.038,.11,233]]},
 reefdrake:{
  left:[[0,0,.59,1,.225,.11,-.09,239],[0,0,.29,1,.098,.064,-.1,243],[1,0,.51,.74,.049,.018,-.12,245],[0,1,.49,1,.203,.099,.09,240],[0,2,.5,1,.07,.048,.08,241],[1,2,.41,.8,.057,.021,-.13,244],[2,2,.44,.68,.207,0,-.1,246],[0,3,.44,1,.055,.036,-.11,242]],
  right:[[0,0,.37,1,.193,.1,-.11,248],[1,0,.55,.72,.079,.029,.11,252],[2,0,.56,.59,.276,0,-.11,254],[0,1,.38,1,.187,.097,-.13,247],[0,1,.7,1,.074,.046,-.11,250],[1,1,.67,.7,.097,.036,.14,251],[0,2,.45,1,.222,.115,.1,249],[1,2,.57,.67,.082,.028,-.12,253]]},
 honeydrake:{
  left:[[0,0,.46,1,.164,.084,-.13,255],[1,0,.36,.8,.084,.032,-.13,259],[2,0,.63,.68,.262,0,-.12,261],[0,1,.32,1,.156,.084,-.09,256],[0,2,.63,1,.107,.073,.1,258],[1,2,.49,.69,.102,.034,-.11,260],[0,3,.45,1,.069,.05,-.09,257]],
  right:[[0,0,.25,1,.113,.083,-.11,264],[1,0,.43,.68,.068,.025,.1,268],[0,1,.59,1,.174,.086,.09,262],[0,1,.27,1,.08,.057,-.11,263],[1,1,.63,.74,.054,.018,-.14,267],[0,2,.58,1,.079,.044,-.11,265],[0,2,.26,1,.082,.061,.09,266],[2,2,.44,.59,.276,0,-.13,269]]},
 peonydrake:{
  left:[[0,0,.3,1,.16,.082,.12,270],[2,0,.54,.62,.233,0,-.12,276],[0,1,.59,1,.101,.063,.1,273],[1,2,.34,.78,.084,.029,.11,274],[1,2,.44,.7,.054,.018,-.1,275],[0,3,.26,1,.046,.036,-.11,271],[0,3,.43,1,.065,.038,.1,272]],
  right:[[0,0,.31,1,.159,.082,.14,278],[0,0,.58,1,.092,.055,-.09,280],[0,1,.53,1,.159,.078,-.12,277],[1,1,.67,.75,.052,.019,.12,282],[1,2,.55,.79,.082,.031,.11,281],[2,2,.53,.61,.299,0,-.12,283],[0,3,.29,1,.102,.073,-.11,279]]},
 moondrake:{
  left:[[0,0,.69,1,.19,.093,-.11,284],[1,0,.61,.71,.085,.028,-.12,289],[0,1,.3,1,.18,.088,-.11,285],[0,1,.69,1,.059,.036,-.09,287],[1,1,.68,.71,.092,.031,-.13,288],[0,2,.32,1,.112,.079,.09,286],[2,2,.44,.59,.27,0,-.11,290]],
  right:[[0,0,.6,1,.18,.09,-.11,292],[1,0,.51,.7,.106,.036,-.13,296],[0,1,.29,1,.185,.092,.13,291],[1,1,.45,.73,.051,.019,-.14,297],[2,1,.58,.59,.219,0,-.13,299],[0,2,.28,1,.062,.037,.08,293],[2,2,.53,.58,.214,0,.11,298],[0,3,.38,1,.099,.067,-.12,294],[0,3,.26,1,.075,.045,-.11,295]]},
});
/* Places on the panels of the spread wing, metres. */
let sheet=null;
function spread(){
 if(sheet)return sheet;const s=leatherWingShape('middle'),grids=[],size=[];
 s.solve({...leatherWingPose({open:1,glide:1,ride:1}),probe(q,r,c,u,v,g,k){(grids[q]||=[])[r]||=[];grids[q][r][c]=[g[k],g[k+1],g[k+2]];size[q]=[r+1,c+1];}},new Float32Array(s.count*3),new Float32Array(s.count*3));
 return sheet=(q,across,along)=>{const [R,C]=size[q],a=Math.max(0,Math.min(C-1.0001,across*(C-1))),b=Math.max(0,Math.min(R-1.0001,along*(R-1))),i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,G=grids[q];return [0,1,2].map(k=>(G[j][i][k]*(1-u)+G[j][i+1][k]*u)*(1-v)+(G[j+1][i][k]*(1-u)+G[j+1][i+1][k]*u)*v);};
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
/** The frame of one tear: [xs,xt,ys,yt,bend] turns a step across and along the panel into metres across the tear (x) and up it, toward the wrist (y).
    bend: a notch begins nearly square to the hem and turns into the pull of the fingers. */
export function tearFrame([kind,panel,across,along]){
 const P=spread(),da=.08,db=.05,t1=Math.min(1,along+db),t0=t1-2*db,diff=(a,b,h)=>a.map((v,i)=>(v-b[i])/h),S=diff(P(panel,across+da,along),P(panel,across-da,along),2*da),T=diff(P(panel,across,t1),P(panel,across,t0),2*db);
 const up=unit(T.map(v=>-v)),hem=unit(S),square=unit(up.map((v,i)=>v-hem[i]*dot(up,hem))),y=kind===TEAR.notch?unit(up.map((v,i)=>v*.35+square[i])):up,x=unit(S.map((v,i)=>v-y[i]*dot(S,y)));
 return [dot(S,x),dot(T,x),dot(S,y),dot(T,y),Math.max(-.5,Math.min(.5,.6*dot(up,x)/dot(up,y)))];
}
const made=new Map();
/** The numbers the wing's material reads, for both wings of one dragon (left first). */
export function wingTears(list){
 if(!list)return new Float32Array(TEAR_ROWS*4);if(made.has(list))return made.get(list);const out=new Float32Array(TEAR_ROWS*4);
 [list.left,list.right].forEach((rows,w)=>{const used=[0,0,0,0];for(const row of rows){const [kind,panel,across,along,long,wide,lean,seed]=row,slot=used[panel]++;if(slot>=TEAR_SLOTS)throw Error('Too many tears in one panel');
  const half=kind===TEAR.notch?1:.5,[a,b,c,d,bend]=tearFrame(row);out.set([across,along,long*half,wide*.5,a,b,c,d,kind,seed*.731%1*40+1,lean+bend,seed%2],((w*TEAR_PANELS+panel)*TEAR_SLOTS+slot)*12);}});
 made.set(list,out);return out;
}
/* For the drawing. dhRip: x = metres to the edge of the nearest opening on this panel (below nothing: inside it), y = the
   folds that run out from its closed end, z = the healed seam, w = the pucker of the skin beside it. st: across and along; own: which panel; w: how far
   st goes on from one dot of the screen to the next one beside it (xy) and above it (zw); loose: 1 in the spread wing, 0 in the shut one; in the air the lips of the long notches flutter a little. dhLip: how much of the coloured hem still runs along this edge, 1 at the mouth of a notch and nothing at its end; dhRim: how thick the edge has healed; dhTurn: on which side of a hole that edge is turned up and shaded, so that no closed ring is seen; dhDot: what one dot covers across a tear, in metres of the spread skin (measured across it, so that a notch seen from a flat angle stays open).
   An opening grows smaller by half a dot all round and is gone before it is smaller than a dot, so that nothing sparkles far away. */
export const TEAR_PARS=`uniform vec4 dhTear[${TEAR_ROWS}];varying float vDhWing;float dhLip,dhRim,dhDot,dhTurn;
float dhLot(float i,float k){vec2 p=fract(vec2(i,k)*vec2(.1031,.1130)+.17);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float dhRag(float y,float k){float i=floor(y),f=y-i;return mix(dhLot(i,k),dhLot(i+1.0,k),f*f*(3.0-2.0*f))-.5;}
vec4 dhRip(vec2 st,float own,vec4 w,float loose){
 dhLip=0.0;dhRim=1.0;dhDot=0.0;dhTurn=.6;vec4 o=vec4(9.0,0.0,0.0,0.0);int q=int(floor((own-.13)/.19+.5));if(q>${TEAR_PANELS-1}||q<0)return o;int at=(int(vDhWing+.5)*${TEAR_PANELS}+q)*${TEAR_SLOTS*3};
 for(int i=0;i<${TEAR_SLOTS};i++,at+=3){
  vec4 a=dhTear[at];if(a.z<=0.0)break;vec4 m=dhTear[at+1],c=dhTear[at+2];vec2 d=st-a.xy,p=vec2(dot(m.xy,d),dot(m.zw,d));if(abs(p.x)>a.w*1.5+a.z*.35+.10||abs(p.y)>a.z+.10)continue;
  bool notch=c.x<.5;float px=length(vec3(dot(m.xy,w.xy),dot(m.xy,w.zw),.3*length(vec2(dot(m.zw,w.xy),dot(m.zw,w.zw))))),y=notch?p.y:abs(p.y),u=clamp(y/a.z,0.0,1.0),over=max(0.0,y-a.z),near=loose*(1.0-smoothstep(.0008,.0030,px)),mid=(.35+.65*loose)*(1.0-smoothstep(.0030,.0100,px));dhDot=px;   // near: threads and fine fray can be seen; mid: the fray can. Farther away an opening is one clean taper, so no dots are left of its thin end
  float x=p.x-a.z*(c.z*u*u*(notch?1.0:sign(p.y))+(notch?.36:.42)*dhRag(p.y*(notch?15.0:21.0),c.y)*(notch?u*(1.6-u):c.x>1.5?.45:1.0-u*.6)),side=x<0.0?0.0:1.0;
  if(c.x>1.5){                                                                // healed: a ridge that thins out to both ends, the skin beside it drawn in small folds
   float end=1.0-smoothstep(.62,1.0,u),wide=.0078*(.55+.9*(dhRag(p.y*60.0,c.y+7.0)+.5))*sqrt(end)+.0004,far=length(vec2(x,over));o.z=max(o.z,(1.0-smoothstep(wide*.55,wide+px,far))*min(1.0,wide*2.4/max(px,1e-5))*end);
   o.w=max(o.w,exp(-far*42.0)*end*(.5+.5*sin(p.y*330.0+dhRag(p.y*40.0,c.y+side*5.0)*9.0)));continue;}
  // Notch: open like two lips at the hem, one side torn a little further, then narrow and running out to a point. Hole: long, pointed, uneven.
  if(!notch){float v=p.y/a.z,v0=.62*c.w-.31+.3*c.z;u=min(1.0,abs(v-v0)/(1.0+(v<v0?v0:-v0)));}                // a hole is widest nearer to one end
  float torn=side==c.w?1.0:0.0,wild=dhRag(p.y*19.0+side*7.0,c.y+3.0),rag=dhRag(p.y*(notch?47.0:36.0)+wild*3.4,c.y+side*5.0)*mid;
  float shape=a.w*(notch?pow(1.0-u,.85)*(.50+.50*exp(-u*3.6))+.18*smoothstep(.50,.38,u+wild*.16)*torn:pow(max(0.0,1.0-u*u),.80)*(.72+.42*torn));
  float half_=shape*(1.0+(notch?1.0:.85)*rag*(notch?smoothstep(.02,.34,u):1.0));if(near>0.0)half_+=min(shape,.010)*(.25+1.7*abs(wild))*dhRag(p.y*97.0+wild*23.0,c.y+side*5.0+11.0)*near*(notch?smoothstep(.10,.40,u):1.0);
  if(!notch)half_*=.45+.55*loose;                                             // in the shut wing the skin hangs slack and a hole draws together to a dark slit
  float steep=0.0;if(notch){float run=a.z*.13+.004,flare=(.007+a.w*.42)*exp(-max(p.y,0.0)/run);half_+=flare;steep=flare/run+a.w/a.z*(1.0-u);half_*=1.0+loose*.16*smoothstep(.05,.14,a.z)*(1.0-u)*sin(dhTime*10.0+c.y+p.y*24.0);}
  float e=over>0.0?length(vec2(x,over)):(abs(x)-half_)/sqrt(1.0+steep*steep);
  if(near>0.0&&e<.004&&over<=0.0){                                             // threads, only before the rider's own eyes: short ones that hang from the edge, a few that still hold
   float row=p.y*52.0+x*(side*2.0-1.0)*9.0+dhRag(x*90.0+7.0,c.y)*.8,r=dhLot(floor(row),side*3.0+c.y),long_=mix(-.016,.0085,r)*(r>.93?2.6:1.0)*step(.011,a.w)*(notch?step(.22,u):1.0),thin=.00030*(1.0-.6*clamp(-e/long_,0.0,1.0));
   float strand=abs(fract(row)-.5)/52.0-thin;if(-e<long_)e=max(e,mix(-9.0,-strand,step(px,.0011)));}
  e+=px*.5;if(e<o.x){o.x=e;dhLip=notch?(1.0-smoothstep(.0,.95,u))*min(1.0,a.z*7.0):0.0;dhRim=notch?1.0:1.0+.9*smoothstep(.006,.016,a.w);vec2 n=normalize(vec2(x,p.y)+1e-5);dhTurn=notch?.6:clamp(.42+.5*dot(n,vec2(sin(c.y*7.0),cos(c.y*7.0)))+.5*n.x*n.y,0.0,1.0);}
  float r=length(vec2(x,y-a.z*.96));o.y+=exp(-r*24.0)*smoothstep(.0,.012,r)*(1.0-smoothstep(.05,.095,max(e,r*.8)))*dhRag(atan(x,y-a.z*.96)*3.4+20.0,c.y)*2.0;
 }
 return o;
}
`;
/* Both ways of drawing a wing need to know which of the two it is: the right one is the left one mirrored. */
export const TEAR_VERTEX='varying float vDhWing;\n',TEAR_SIDE='\n vDhWing=determinant(mat3(modelMatrix))<0.0?1.0:0.0;';
/** Only a small part of a wing lies near a tear. To ask every dot of the whole wing whether the skin is still there would cost
    as much as drawing the wing once more, so the triangles round the tears are a mesh of their own under each wing, and all
    the rest is drawn as if there were no tears. Both use the same points; nothing is drawn twice. */
export function tearParts(THREE,pair,{tears,material,shadow}){
 const made=new Map(),ours=new Set(),cuts=new Map(),parts=pair.map(wing=>{const m=new THREE.Mesh(new THREE.BufferGeometry(),material);m.name=wing.name+'Torn';m.castShadow=m.receiveShadow=true;m.customDepthMaterial=shadow;m.userData.sgn=wing.userData.sgn;m.userData.dragonWing=true;m.matrixAutoUpdate=false;wing.add(m);return m;});
 const share=(g,index)=>{const o=new THREE.BufferGeometry();for(const [k,a] of Object.entries(g.attributes))o.setAttribute(k,a);o.setIndex(index);o.boundingSphere=g.boundingSphere;o.boundingBox=g.boundingBox;ours.add(o);return o;};
 function split(g,w){
  // In a trick one wing wears a second copy of its shape, built on the same list of parts: that is cut in two only once.
  let both=cuts.get(g.attributes.dhPart);if(!both)cuts.set(g.attributes.dhPart,both=[]);const c=both[w]||(both[w]=cut(g,w));return {whole:share(g,c.whole),torn:share(g,c.torn)};}
 function cut(g,w){
  const I=g.index.array,P=g.attributes.dhPart.array,whole=[],torn=[],list=l=>new THREE.BufferAttribute(new I.constructor(l),1);
  for(let i=0;i<I.length;i+=3)(nearTear(tears,w,P,I[i],I[i+1],I[i+2])?torn:whole).push(I[i],I[i+1],I[i+2]);
  return {whole:list(whole),torn:list(torn)};}
 return {parts,
  /** After the wing has taken another shape list (nearer or farther away, or in a trick its own a moment later): the same shape in its two parts. */
  follow(){pair.forEach((wing,w)=>{const g=wing.geometry;if(ours.has(g)||!g.index)return;let both=made.get(g);if(!both)made.set(g,both=[]);const s=both[w]||(both[w]=split(g,w));wing.geometry=s.whole;parts[w].geometry=s.torn;parts[w].visible=s.torn.index.count>0;});},
  dispose(){for(const m of parts)m.removeFromParent();for(const g of ours)g.dispose();ours.clear();made.clear();cuts.clear();}};
}
/* Does this triangle come into the reach of a tear? The same reach as in dhRip, a hair wider. a, b, c: its corners in part (kind, along, side, panel). */
export function nearTear(T,wing,part,a,b,c){
 const at=[a*4,b*4,c*4];if(at.some(i=>part[i]!==9))return false;const q=Math.floor((part[at[0]+3]/255-.13)/.19+.5);if(q<0||q>=TEAR_PANELS)return false;
 for(let k=0;k<TEAR_SLOTS;k++){const o=((wing*TEAR_PANELS+q)*TEAR_SLOTS+k)*12,long=T[o+2];if(long<=0)break;const X=[],Y=[];for(const i of at){const ds=part[i+2]/255-T[o],dt=part[i+1]/255-T[o+1];X.push(T[o+4]*ds+T[o+5]*dt);Y.push(T[o+6]*ds+T[o+7]*dt);}
  const x=T[o+3]*1.5+long*.35+.102,y=long+.102;if(Math.max(...X)>-x&&Math.min(...X)<x&&Math.max(...Y)>-y&&Math.min(...Y)<y)return true;}
 return false;
}
/** The wing as the sun sees it: the same openings let its light through. u: the wing's own numbers. */
export function tearShadow(THREE,u,noise){
 const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});m.name='DragonWingShadow';
 m.onBeforeCompile=s=>{
  for(const k of ['dhTear','dhTime','dhFold'])s.uniforms[k]=u[k];
  s.vertexShader='attribute vec4 dhPart;varying vec4 vDh;\n'+TEAR_VERTEX+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vDh=vec4(dhPart.x,dhPart.yzw/255.0);'+TEAR_SIDE);
  // A dot of the sun's picture is two centimetres wide: an opening is drawn a little larger there than it is, because the sun's edge is soft, and closes in the coarse picture of the distance.
  s.fragmentShader='uniform float dhTime,dhFold;varying vec4 vDh;\n'+noise+TEAR_PARS+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
 if(vDh.x>8.5){vec2 st=vDh.zy,w=fwidth(st);if(dhRip(st,vDh.w,vec4(max(0.0,w.x-.012),0.0,0.0,max(0.0,w.y-.012)),1.0-dhFold).x<.007)discard;}`);
 };
 m.customProgramCacheKey=()=>'dragon-wing-shadow-1';return m;
}
