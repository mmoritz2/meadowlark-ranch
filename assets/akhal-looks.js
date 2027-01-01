/* How a proud horse looks: his breed's own painting, a colour or marking chosen for him, or a magic coat with its horn,
 * wings, coloured mane and eyes.
 *
 * What a saved horse wears is read as native-horse-fantasy.js and native-horse-customization.js read it for the other
 * horses. The magic itself is theirs too; only markings are painted anew here, in metres on the standing horse, so that
 * no spot is cut by a seam of the picture. Metres, +Z forward, +Y up. */
import {equineAppearance} from './native-horse-fantasy.js?v=equestrian-style-20261012';
import {pearlShade} from './native-horse-customization.js?v=horse-surface-1';
import {FANTASY_PAINT,FANTASY_PAINT_GLSL,paintName} from './fantasy-coat-paint.js?v=goldseam-1';
import {naturalPointStrength} from './horse-coat-surface.js?v=coat-surface-1';
import {naturalCoat,ownShade,laidOver,grownHair} from './akhal-coats.js?v=sky-flights-1';

/** Markings that a breed's own picture already shows. */
const PATTERNED=new Set(['pinto','appaloosa','leopard','dapple']);
const MARKS={dapple:1,appaloosa:2,pinto:3,roan:4,points:5,leopard:6,sooty:7,dun:8,metal:9},MARKS2={blaze:1,snip:2,socks:3,stockings:4,star:5};
const hex=v=>typeof v==='string'&&/^#[\da-f]{6}$/i.test(v)?v.toLowerCase():null,light=c=>.2126*c.r+.7152*c.g+.0722*c.b;
/** Manes that are more than one colour: [roots, tips, own light at the tips]. */
const MANES={emberfriesian:{root:[.23,.047,.015],tip:[1.0,.42,.10],glow:.10},alicorn:{root:[.66,.46,.95],tip:[1.0,.70,.86],glow:0}};

/** Colour of the lower legs in each magic coat (fantasy-coat-paint.js): the long hair over the hooves grows out of it. And how much of
 * the paint's strength suits this body, which has no darker shading of its own. */
const LEGS={fire:[.020,.015,.013],galaxy:[.010,.010,.020],shadow:[.009,.008,.013],ice:[.25,.35,.45],aurora:[.020,.050,.048],eclipse:[.010,.008,.008],moonlit:[.060,.066,.080],tide:[.015,.050,.068],glimmer:[.115,.055,.020],thorn:[.040,.030,.016],gloom:[.012,.010,.017],petal:[.36,.18,.21],solar:[.070,.024,.010],opal:[.48,.46,.53],firefly:[.012,.016,.012],dawn:[.245,.095,.115],seaglass:[.022,.066,.066],starweave:[.018,.012,.024],pearl:[.46,.45,.47]};
const GAIN={kilnfriesian:.40,phoenix:.56,emberfriesian:1};
/** What the horse with the empty page remembers, '145': mane, coat, legs (own-magic-coats.js). */
const pageOf=v=>/^[0-6]{3}$/.test(v||'')?[...v].map(Number):[0,0,0];
/** What this horse wears. `horse` is his row in the save (null: as his breed is shown), `row` the row of his breed. */
export function proudLook({THREE,key,profile,horse=null,row=null}){
 const kind=profile.proud,flags=row?.[7]||profile.nativeRosterAppearance||{},own={body:hex(row?.[5])||hex(profile.nativeRosterColors?.body)||'#26262e',mane:hex(flags.maneCol)||hex(row?.[6])||hex(profile.nativeRosterColors?.mane)||'#101015'};
 const over={};if(horse){for(const trait of ['horn','wings','dragon'])if(horse[trait]!==undefined)over[trait]=!!horse[trait];if(horse.coat!==undefined)over.theme=horse.coat||null;}
 const magic=equineAppearance({nativeRosterAppearance:{...flags,body:own.body,mane:own.mane}},key,over),same=(a,b)=>!a||a===b;
 const want={body:hex(horse?.colors?.body),mane:hex(horse?.colors?.mane),tail:hex(horse?.tailCol)},color=v=>new THREE.Color(v);
 const mark=horse?.mark!=null&&horse.mark!==(flags.mark||'none')?horse.mark:null,markColor=hex(horse?.markCol),recolored=!!markColor&&!same(markColor,hex(flags.markCol)||'#f2ece0');
 const dyed=!same(want.body,own.body),marked=!!(MARKS[mark??(recolored?flags.mark:'')]);
 const out={theme:null,ember:false,horn:!!magic.horn,wings:!!magic.wings,dragon:!!magic.dragon,...(magic.wings&&!magic.dragon&&flags.bird?{bird:flags.bird}:{}),...(flags.crown&&!magic.dragon&&(magic.horn||!flags.horn)?{crown:flags.crown}:{}),paint:kind.coat,tint:[1,1,1],dye:null,mark:0,markColor:markColor||(mark&&!['points','sooty','dun'].includes(mark)&&flags.mark!==mark?null:hex(flags.markCol))||'#f2ece0',mark2:MARKS2[horse?.mark2]||0,seed:Array.from(String(horse?.id||1)).reduce((n,c)=>(n*31+c.charCodeAt(0))%97,0),over};
 // A chosen colour or marking goes over the plain horse, as on every other horse; without one the magic coat stays.
 if((magic.theme||magic.ember)&&!dyed&&mark===null&&!recolored){out.theme=magic.ember?null:magic.theme;out.ember=!!magic.ember;out.paint='white';const name=magic.ember?null:paintName(magic.theme,key);if(FANTASY_PAINT[name]?.of)out.own=name;if(FANTASY_PAINT[name]?.page)out.page=pageOf(horse?.colors?.page);out.gain=out.own?1:GAIN[key]??(magic.theme==='fire'?.6:1);}
 else{
  // His own picture, if he has the colour of his breed: with the marking it shows, or with none where it shows none. On a picture
  // without a pattern another marking is laid over it. Any other natural colour is one of the coats all breeds share.
  out.mark=marked?MARKS[mark??flags.mark]:0;const body=want.body||own.body,sign=horse?.mark??flags.mark??'none',mild=!PATTERNED.has(sign)&&sign!=='roan'&&sign!=='dun',patterned=PATTERNED.has(flags.mark)||PATTERNED.has(kind.mark);
  const c=color(body),mane=want.mane||own.mane,other=kind.breed||dyed||marked?naturalCoat({body,mane,mark:sign,markColor:markColor||(flags.mark===sign?hex(flags.markCol):null)}):null;
  const near=kind.plain&&kind.breed?ownShade(kind.colors[0],body,kind.colors[1],mane):null,shows=near&&(sign===kind.mark&&!recolored||!kind.mark&&mild||sign===(flags.mark||'none')&&!recolored)&&!(other&&other.far+.35<near.far),plain=kind.breed?!!near&&(shows||!patterned&&!other):kind.plain&&!dyed;
  const pearl=!plain&&!(other&&sign==='dapple')&&kind.coat==='white'&&kind.plain&&!kind.breed?pearlShade(THREE,{finish:{tone:true}},body,own.body):null,grown=plain||pearl?null:other;
  // What makes the breed what it is stays under every colour and every marking.
  if(kind.keep){out.paint='breed:'+kind.shape;out.tint=near?.far===0?near.shade:laidOver(kind.colors[0],body);out.keep=true;out.whites=!!kind.whites;if(mild||sign===flags.mark)out.mark=0;}
  else if(plain&&kind.breed){out.paint='breed:'+kind.shape;out.tint=near.shade;if(shows)out.mark=0;}
  if(!plain&&!kind.keep){
   if(pearl)out.tint=[pearl,pearl,pearl];
   else if(grown){out.paint=grown.paint;out.tint=grown.tint;out.mark=0;out.grown=true;out.leg=grown.leg;}
   // Nearly black: the painted black coat in that shade keeps its muscles and its gleam.
   else if(Math.max(c.r,c.g,c.b)<.036){out.paint='black';if(sign==='metal'||sign==='sooty')out.mark=0;const b=color('#26262e'),part=(v,w)=>Math.min(2.4,Math.max(.6,(v+.004)/(w+.004)));out.tint=[part(c.r,b.r),part(c.g,b.g),part(c.b,b.b)];}
   else{out.paint=light(c)<.09?'dark':'white';out.dye=want.body||own.body;if(!out.mark&&kind.breed&&['pinto','appaloosa','leopard'].includes(sign))out.mark=MARKS[sign];const mane=want.mane||own.mane;out.points=out.mark?0:naturalPointStrength(THREE,out.dye,mane)*.92;out.pointColor='#'+color(mane).lerp(color('#1b1410'),.5).getHexString();}
  }else if(kind.tint)out.tint=kind.tint;
 }
 out.hair=hairOf({THREE,key,out,kind,own,want,magic,light,born:horse?.maneAppearance?.source!=='dyed'});out.eye=(FANTASY_PAINT[out.own||out.theme]||(out.ember?FANTASY_PAINT.fire:null))?.eye||(kind.eye&&out.paint==='breed:'+kind.shape?kind.eye:null);
 // White socks run down into the long hair over the hoof.
 if(out.mark2===3||out.mark2===4)out.hair.feather=[.80,.77,.70];
 return out;
}
/** Mane, tail and the hair over the hooves: colour, how it gets lighter to the points, own light. */
function hairOf({THREE,key,out,kind,own,want,magic,born}){
 const rgb=v=>{const c=new THREE.Color(v);return [c.r,c.g,c.b];},maneDyed=!!want.mane&&want.mane!==own.mane&&!(kind.breed&&kind.plain&&born&&out.paint==='breed:'+kind.shape&&ownShade(own.mane,want.mane)),times=(a,k)=>a.map(v=>v*k),paint=out.theme?FANTASY_PAINT[out.own||out.theme]:out.ember?FANTASY_PAINT.fire:null;
 const grown=a=>a.map((v,i)=>out.keep?Math.min(.74,v*out.tint[i]):v),fringe=kind.feather?grown(kind.feather):null;let hair=null;
 if(!maneDyed&&(paint||key==='alicorn'&&!out.dye)&&(MANES[key]&&(out.ember||key==='alicorn')))hair={...MANES[key],pale:true};
 else if(paint?.strands&&!maneDyed)hair={...(paint.hairs?.[out.page?.[0]]||paint.strands),pale:true};
 else if(paint){const [root,tip,glow]=paint.hair,m=rgb(maneDyed?want.mane:hex(magic.mane)||own.mane);hair={root:times(m,.20+.62*root),tip:times(m,1.02*tip),glow:maneDyed?0:glow,pale:true};}
 else{if(kind.breed&&!maneDyed&&kind.plain)return {root:grown(kind.hair),tip:kind.tip?grown(kind.tip):null,glow:0,pale:!!kind.tip,...(kind.core?{core:grown(kind.core)}:{}),...(kind.bars?{bars:grown(kind.bars)}:{}),...(out.grown?{feather:out.leg}:kind.feather&&!out.dye&&out.paint!=='black'?{feather:fringe}:{}),...(want.tail?{tail:natural(THREE,want.tail).root}:{})};
 const kept=!maneDyed||kind.coat==='white'&&!!pearlShade(THREE,{finish:{tone:true}},want.mane,own.mane);hair=kept&&kind.plain?{own:kind.coat}:natural(THREE,want.mane||own.mane,born&&!paint&&(out.grown||out.paint.startsWith('breed:')));}
 if(paint)hair.leg=out.ember?[.024,.021,.022]:paint.feet?.[out.page?.[2]]||paint.legs||LEGS[out.theme]||null;else if(out.grown)hair.feather=out.leg;else if(kind.feather&&!out.dye&&out.paint==='breed:'+kind.shape)hair.feather=out.keep&&maneDyed?[...hair.root]:fringe;else if(out.points>.3)hair.leg=times(rgb(out.pointColor),.9);else if(out.dye&&!hair.own)hair.leg=times(rgb(out.dye),.42);
 if(want.tail)hair.tail=natural(THREE,want.tail).root;return hair;
}
function natural(THREE,v,grown=false){
 const c=new THREE.Color(v);if(grown)c.setRGB(...grownHair(v),'srgb-linear');const l=light(c);if(l<.013)return {root:[c.r*1.35+.002,c.g*1.35+.002,c.b*1.35+.002],tip:null,glow:0,pale:false};
 // A deep strong colour is not lit up as a pale one is: dark red hair stays dark red.
 const deep=l<.12?Math.min(1,(Math.max(c.r,c.g,c.b)-Math.min(c.r,c.g,c.b))/Math.max(c.r,c.g,c.b,.01)):0;c.r+=(l-c.r)*.22*deep;c.g+=(l-c.g)*.22*deep;c.b+=(l-c.b)*.22*deep;
 const k=(l>.5?1.28:1.42)*(1-.42*deep),lift=l>.5?.80:1.12;return {root:[c.r*k,c.g*k,c.b*k],tip:[c.r*k*lift,c.g*k*lift,c.b*k*lift],glow:0,pale:true};
}

const NOISE=FANTASY_PAINT_GLSL.replace(/\bfc(?=[A-Z])/g,'ak');
const PARS=`uniform vec3 akDye,akTint,akMarkColor;uniform vec3 akPointColor;uniform float akDyed,akMark,akMark2,akSeed,akPoints,akSheer;varying vec3 akPlace;
${NOISE}
float akSpots(vec3 p,float n,float size,float soft){return 1.0-smoothstep(size-soft,size+soft,akDap(p,n)+.10*(akN(p*n*2.7)-.5));}
`;
/* akP: metres on a horse of 1.6 m; the face runs from the ears (y 2.10) down to the nostrils (y 1.62). */
const PAINT=`
 {
  vec3 akP=akPlace,akS=akP+vec3(akSeed*.37,akSeed*.19,akSeed*.53);float akL=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)),akPx=length(fwidth(akP));
  // Bare skin and horn are dark in the picture and stay as they are.
  float akHair=smoothstep(.05,.17,akL);
  if(akDyed>.5){akHair=smoothstep(.05,.17,akL)*smoothstep(.045,.085,akP.y);diffuseColor.rgb=mix(diffuseColor.rgb*.55,akDye*min(akL*1.04,1.0),akHair);}else akHair=1.0-smoothstep(.04,.0,akP.y-.05);
  // Every horse has a shade of its own, but white hair is white: there it only gets lighter or darker.
  float akLo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)),akHi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));vec3 akGrey=vec3(dot(akTint,vec3(.2126,.7152,.0722)));
  // A bird's plumage: only what has a colour takes another one; grey gets lighter or darker, and white stays white.
  if(akSheer>1.5)diffuseColor.rgb=min(diffuseColor.rgb*mix(mix(akGrey,akTint,smoothstep(.30,.72,1.0-akLo/max(akHi,.0001))),vec3(1.0),smoothstep(.28,.44,akLo)),vec3(max(.74,akHi)));
  else diffuseColor.rgb*=mix(akTint,akGrey,akSheer*smoothstep(.28,.44,akLo));
  float akTrunk=smoothstep(.80,1.12,akP.y)*(1.0-smoothstep(.62,.98,akP.z)),akHead=smoothstep(1.48,1.62,akP.y)*smoothstep(.94,1.06,akP.z);
  float akFront=akP.z-(1.194+(2.074-akP.y)*.43);vec3 akBase=diffuseColor.rgb;
  // A bay by his colours: legs, muzzle and the tips of his ears are black.
  if(akPoints>.01){float akLeg=1.0-smoothstep(.40,.74,akP.y+(akN(akS*6.0)-.5)*.16),akNose=akHead*(1.0-smoothstep(1.62,1.78,akP.y+(akN(akS*9.0)-.5)*.05)),akTip=smoothstep(2.17,2.27,akP.y);diffuseColor.rgb=mix(diffuseColor.rgb,akPointColor*(.35+akL),max(max(akLeg,akNose*.8),akTip*.8)*akPoints*smoothstep(.045,.085,akP.y));akBase=diffuseColor.rgb;}
  if(akMark>.5){
   if(akMark<1.5){float d=akDap(akS+.02*akN(akS*9.0),15.0),area=smoothstep(.24,.58,akN(akS*2.4))*akTrunk;diffuseColor.rgb*=1.0-.42*smoothstep(.36,.72,d)*area;diffuseColor.rgb+=(akBase*.55+.012)*(1.0-smoothstep(.12,.42,d))*area;}
   else if(akMark<2.5){float edge=akP.z+(akF(akS*5.0)-.5)*.42,blanket=(1.0-smoothstep(-.34,-.24,edge))*smoothstep(.72,.92,akP.y+(akN(akS*7.0)-.5)*.2);diffuseColor.rgb=mix(akBase,mix(akMarkColor*.86,akBase*.62,akSpots(akS,13.0,.30,.06)*step(.30,akN(akS*6.0))),blanket);}
   else if(akMark<3.5){float f=akF(akS*vec3(2.1,1.7,1.9))+.05*(akN(akS*17.0)-.5);diffuseColor.rgb=mix(akBase,akMarkColor*.86,smoothstep(.505,.525,f)*(1.0-akHead*.7));}
   else if(akMark<4.5){float tick=mix(akN(akP*vec3(640.0,260.0,640.0)),.5,smoothstep(.0008,.0026,akPx)),area=smoothstep(.55,.95,akP.y)*(1.0-akHead);diffuseColor.rgb=mix(akBase,akMarkColor*.8,(.30+.34*tick+.22*(akF(akS*7.0)-.5))*area*.80);diffuseColor.rgb*=1.0-.42*(1.0-area);}
   else if(akMark<5.5){float low=1.0-smoothstep(.42,.86,akP.y+(akN(akS*8.0)-.5)*.16),nose=akHead*smoothstep(1.80,1.62,akP.y);diffuseColor.rgb=mix(akBase,akMarkColor*max(.25,akL),max(low,nose)*.92);}
   else if(akMark<6.5)diffuseColor.rgb=mix(akMarkColor*.86,akBase*.62,max(akSpots(akS,11.0,.30,.05)*step(.24,akN(akS*5.0)),akSpots(akS+3.1,19.0,.24,.06)*step(.55,akN(akS*7.0))));
   else if(akMark<7.5)diffuseColor.rgb*=1.0-.55*smoothstep(1.05,1.50,akP.y+(akF(akS*4.0)-.5)*.3)*(1.0-akHead);
   else if(akMark<8.5){float line=(1.0-smoothstep(.018,.034,abs(akP.x)+.012*(akN(akS*30.0)-.5)))*smoothstep(1.30,1.42,akP.y)*(1.0-smoothstep(.50,.62,akP.z)),bars=smoothstep(.10,.55,sin(akP.y*62.0+akN(akS*14.0)*2.6))*smoothstep(.40,.52,akP.y)*(1.0-smoothstep(.72,.90,akP.y));diffuseColor.rgb=mix(akBase,akMarkColor*max(.3,akL),clamp(line+bars*.6,0.0,1.0)*.85);}
   else {float turn=pow(1.0-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.0);diffuseColor.rgb=mix(akBase,akMarkColor*.8,turn*.5)*(1.0+.25*akF(akS*9.0));}
   diffuseColor.rgb=mix(akBase,diffuseColor.rgb,akHair);
  }
  if(akMark2>.5){
   float white=0.0,wave=(akN(akS*21.0)-.5)*.022,x=abs(akP.x+.006*sin(akP.y*9.0+akSeed));
   if(akMark2<1.5)white=(1.0-smoothstep(.024,.031,x+wave))*smoothstep(-.050,-.032,akFront)*smoothstep(1.585,1.62,akP.y)*(1.0-smoothstep(2.03,2.06,akP.y+wave));
   else if(akMark2<2.5)white=(1.0-smoothstep(.013,.021,length(vec2(x*(1.0+.5*sin(akSeed)),(akP.y-1.655)*.55))+wave*1.1))*smoothstep(-.06,-.03,akFront);
   else if(akMark2<3.5)white=1.0-smoothstep(.235,.250,akP.y+wave*1.6);
   else if(akMark2<4.5)white=1.0-smoothstep(.455,.475,akP.y+wave*2.4);
   else white=(1.0-smoothstep(.70,.84,abs(x/.030)*.8+abs((akP.y-1.985)/.040)+wave*9.0))*smoothstep(-.05,-.03,akFront);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.63,.59)*(akDyed<-.5?1.0:akDyed>.5||akL>.2?clamp(.40+akL*1.25,.45,1.0):1.0),white*step(.052,akP.y+wave*.3));
  }
 }`;
/** No hair is as strongly coloured as a dye in a pot. Brown hair is never red: beside so much red it always holds two fifths as much
 * green and a sixth as much blue, whatever the pot says. */
const hairy=c=>{
 const l=light(c),h=c.getHSL({},'srgb'),up=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);},brown=up(.025,.05,h.h)*(1-up(.11,.14,h.h))*(1-up(.76,.9,h.s));
 c.r+=(l-c.r)*.10;c.g+=(l-c.g)*.10;c.b+=(l-c.b)*.10;
 if(brown){const g=Math.max(c.g,c.g+(.41*c.r-c.g)*.9*brown),b=Math.max(c.b,c.b+(.17*c.r-c.b)*.9*brown),k=Math.pow(light(c)/Math.max(1e-4,light({r:c.r,g,b})),.6);c.setRGB(c.r*k,g*k,b*k,'srgb-linear');}
 return c;};
/** Lays colour, shade and markings over `base` in a material of this horse alone. `scale`: metres in the game per metre of the model. */
export function markedCoat(THREE,base,look,scale,shared=false){
 const m=base.clone(),before=base.onBeforeCompile,key=base.customProgramCacheKey(),c=v=>new THREE.Color(v||'#ffffff');
 const u={akDye:{value:hairy(c(look.dye))},akTint:{value:new THREE.Vector3(...look.tint)},akMarkColor:{value:c(look.markColor)},akDyed:{value:look.dye?1:look.grown||look.paint.startsWith('breed:')?-1:0},akMark:{value:look.mark},akMark2:{value:look.mark2},akSeed:{value:look.seed},akPoints:{value:look.points||0},akSheer:{value:look.keep?look.whites?2:0:1},akPointColor:{value:c(look.pointColor||'#1b1410')}};
 m.onBeforeCompile=function(shader,...rest){before?.call(m,shader,...rest);Object.assign(shader.uniforms,u);
  shader.vertexShader=(shared?'attribute vec3 akAt;\n':'')+'varying vec3 akPlace;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nakPlace=${shared?'akAt':'position'}*${scale.toFixed(5)};`);
  shader.fragmentShader=PARS+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+PAINT);};
 m.customProgramCacheKey=()=>key+'|akhal-marks-8'+(shared?'b':'');m.userData=base.userData;m.needsUpdate=true;
 // On a dyed coat the sun shines in the colour of the coat, and softer than on deep black.
 if(look.dye){const d=c(look.dye),top=Math.max(d.r,d.g,d.b,.02);m.roughness=Math.max(m.roughness,.60);m.specularIntensity*=.62;m.specularColor.multiply(new THREE.Color(.45+.55*d.r/top,.45+.55*d.g/top,.45+.55*d.b/top));}
 return m;
}
