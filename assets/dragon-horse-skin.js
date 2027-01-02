/* What a horse-shaped dragon is made of: overlapping scales, ringed horn, copper plates, glowing wing skin, wet eyes.
 *
 * One material dresses the body and everything that grows on it, a second one the wings. Each vertex says what it is
 * (dhPart.x) and where on it it lies. The scales come from two pictures (tools/dragon-look draws them): which way the
 * surface leans, how far a dot is from the edge of its scale, and a tone of its own for every scale. Horn, plates and
 * skin are worked out here, so they stay sharp however near the camera comes. */
import {FIRE_PARS,fireTerm,fireUniforms} from './dragon-breath.js?v=dragon-family-1';
import {SHINE_PARS,SHINE_VERTEX_PARS,shineUniforms,shineVertex} from './coat-shine.mjs?v=1';
import {TEAR_PARS,TEAR_SIDE,TEAR_VERTEX,WING_TEARS,tearShadow,wingTears} from './wing-tears.js?v=dragon-family-1';
const NOISE=`float dhH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float dhN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(dhH(i),dhH(i+vec3(1,0,0)),f.x),mix(dhH(i+vec3(0,1,0)),dhH(i+vec3(1,1,0)),f.x),f.y),mix(mix(dhH(i+vec3(0,0,1)),dhH(i+vec3(1,0,1)),f.x),mix(dhH(i+vec3(0,1,1)),dhH(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
/* Our own colours. main: flanks and neck; dark: back, legs, hands; accent: plates and the tips of spines; hoof: hooves
   and their rim; web: skin of crest and fan; glow: the sun that comes through it; heat: what glows inside while it
   breathes; horn/root: tips and roots of the horns.
   wing: THE SECOND COLOUR, the skin of the wings. One number: its lighter hem, the light that shines through it and its
   veins are worked out from it (`wingSkin`); drift: how far its hue wanders toward the hem (parts of the colour circle).
   tears: the marks of its adventures, for each wing (wing-tears.js). */
export const DRAGON_HORSE_PALETTES=Object.freeze({
 emberdrake:{main:'#6a310b',dark:'#421d08',accent:'#a2683c',hoof:'#7d4f30',web:'#83430d',glow:'#ff7c1c',heat:'#ff8420',horn:'#8f8272',root:'#1d1615',eye:'#f08a1c',mouth:'#5e201a',wing:'#3c4b59',drift:-.006,storm:.33,tears:WING_TEARS.emberdrake},
 verdant:{main:'#335a38',dark:'#1d2f23',accent:'#5e4632',hoof:'#1d1816',web:'#47323a',glow:'#b0705a',heat:'#7fe0c4',horn:'#7c6a52',root:'#1c1611',eye:'#d9bb3e',mouth:'#5c322e',wing:'#794a2c',drift:.016,tears:WING_TEARS.verdant},
 frostdrake:{main:'#8f9699',dark:'#6b7276',accent:'#c6cccd',hoof:'#979fa3',web:'#5c6b75',glow:'#7fd4ff',heat:'#a8e4ff',horn:'#c9d1d4',root:'#565d61',eye:'#6fd0f4',mouth:'#5a4250',wing:'#4b4970',drift:-.084,storm:.14,tears:WING_TEARS.frostdrake},
 // the younger family (tools/dragon-look/more.py)
 coaldrake:{main:'#282729',dark:'#0d0d0e',accent:'#4f4a4e',hoof:'#131214',web:'#3c171d',glow:'#c8402f',heat:'#ff5a2a',horn:'#6a625a',root:'#0f0d0c',eye:'#f0a63a',mouth:'#4a1c20',wing:'#4b151f',drift:.006,storm:.24,tears:WING_TEARS.coaldrake},
 thunderdrake:{main:'#2d2e3a',dark:'#101118',accent:'#65647f',hoof:'#15141c',web:'#302c48',glow:'#8f84e0',heat:'#b0a0ff',horn:'#77748a',root:'#13121a',eye:'#c3b2ff',mouth:'#3c2844',wing:'#332f4a',drift:-.03,storm:.33,tears:WING_TEARS.thunderdrake},
 reefdrake:{main:'#1f666a',dark:'#123a40',accent:'#a86a50',hoof:'#3a5452',web:'#a3503a',glow:'#ff9a78',heat:'#8ff5e0',horn:'#b8705a',root:'#6a3a2e',eye:'#ffcf70',mouth:'#6a2c34',wing:'#a34c38',drift:.02,storm:.06,tears:WING_TEARS.reefdrake},
 honeydrake:{main:'#8e6a2c',dark:'#54401c',accent:'#c9a65c',hoof:'#5c4526',web:'#cdb482',glow:'#ffd070',heat:'#ffcf4a',horn:'#d8ccb0',root:'#54422a',eye:'#ffdc5a',mouth:'#5a2c20',wing:'#c4b48e',drift:-.012,storm:0,tears:WING_TEARS.honeydrake},
 peonydrake:{main:'#9c6b70',dark:'#61404a',accent:'#d6bdb6',hoof:'#75585a',web:'#5c2638',glow:'#ff9ab0',heat:'#ffb0c0',horn:'#dcd0c2',root:'#6e5250',eye:'#ffcf98',mouth:'#7a3040',wing:'#4c1e2e',drift:.014,storm:.12,tears:WING_TEARS.peonydrake},
 moondrake:{main:'#262d41',dark:'#121726',accent:'#a4abba',hoof:'#8d94a2',web:'#a2a9b8',glow:'#dfe8ff',heat:'#cfdcff',horn:'#dcdfe4',root:'#676c78',eye:'#cfe0ff',mouth:'#3a3048',wing:'#a2a8b4',drift:.01,storm:.14,tears:WING_TEARS.moondrake},
});
const PARS=`${SHINE_PARS}uniform vec4 dhWater;uniform float dhClock;uniform vec3 dhMain,dhDark,dhAccent,dhWeb,dhGlow,dhHorn,dhRoot,dhMouth,dhHoof,dhEmber,dhSheen;uniform vec3 dhHem;uniform float dhWarm,dhPale,dhStorm;uniform sampler2D dhMask,dhVeins;uniform float dhTime,dhHeat,dhFold,dhFrost;varying vec4 vDh;varying vec3 vDhRest;
`+NOISE+`float dhKeep(vec3 q){vec3 w=fwidth(q);return 1.0-smoothstep(.07,.24,max(w.x,max(w.y,w.z)));}                       // grain is left out before a grain is smaller than a few dots
float dhG(vec3 q){return mix(.5,dhN(q),dhKeep(q));}
// One order of side veins along a bone: d metres away from it, a metres along it; gap between them, how far they lean, reach and half thickness.
float dhTwig(float d,float a,float gap,float lean,float reach,float half_,float seed){float w=(a-d*lean)/gap+(dhN(vec3(a*6.0,d*8.0,seed))-.5)*1.5+(dhN(vec3(a*19.0,d*17.0,seed+9.0))-.5)*.20,r=dhH(vec3(floor(w),seed,3.7)),far=reach*(.35+.65*r),x=abs(fract(w)-.5)*gap,px=max(fwidth(w)*gap,1e-5),wide=half_*(1.0-.80*clamp(d/far,0.0,1.0));return smoothstep(wide+px,max(0.0,wide-px*.5),x)*min(1.0,wide*2.2/px)*(1.0-smoothstep(far*.72,far,d));}
// Water and lather on it, as on a coat (horse-coat-surface.js): dhWater = how wet, how much lather, up to which height, how hard it runs.
float dhLather(vec3 p){return dhN(p*6.0)*.36+dhN(p*17.0)*.30+dhN(p*46.0)*.20+dhN(p*118.0)*.14;}
vec3 dhBump(vec3 n,float h,float fd){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1)*fd;vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-g);}
`;
const COLOUR=`
 bool dhGone=false;float dhK=floor(vDh.x+.5),dhRough=.5,dhMetal=0.0,dhHigh=0.0,dhThin=0.0,dhAo=1.0,dhEdge=1.0;vec3 dhC,dhLight=vec3(0.0),dhThru=mix(dhWeb,dhGlow,.55);
 vec3 dhQ=vDhRest;                                                           // resting place in metres
 // How much skin one dot of the screen covers: grain finer than that is left out, or it would sparkle.
 float dhJaws=exp(-dot(dhQ-vec3(0.0,1.635,1.335),dhQ-vec3(0.0,1.635,1.335))*70.0);     // lips, teeth and tongue stand in their own fire
 float dhPx=length(fwidth(vViewPosition)),dhFine=1.0-smoothstep(.0005,.0016,dhPx),dhMid=1.0-smoothstep(.0018,.0060,dhPx);
 if(dhK<.5){                                                                 // scales
  float zone=vDh.y,hoof=smoothstep(.35,.65,vDh.z);dhAo=mix(.40,1.0,vDh.w);
  // tone: a shade of its own for every scale; m.g: from its root to its free end; m.b: the worn lip of that end; dhEdge: 0 in the shadow under the scale before.
  vec3 m=texture2D(dhMask,vNormalMapUv).rgb;dhEdge=texture2D(normalMap,vNormalMapUv).b;float tone=m.r;
  float patch_=dhN(dhQ*4.6)*.55+dhN(dhQ*12.0)*.45,z2=clamp(zone*1.02-.04+(tone-.5)*.52+(patch_-.5)*.34,0.0,1.0);
  float pale=smoothstep(.10,.28,dot(dhMain,vec3(.3333)));                    // on a pale hide neighbouring scales differ less
  vec3 hide=mix(dhDark,dhMain,smoothstep(.12,.92,z2))*mix(mix(.64,.84,pale),mix(1.42,1.16,pale),tone*tone*.6+tone*.4)*mix(.82,1.10,m.g);
  float grit=dhG(dhQ*260.0),lip=m.b*(.65+.7*grit);
  hide=mix(hide,mix(hide*2.1,dhAccent*.55+dhMain*.25,.45)+.006,clamp(lip*(.62+.45*z2),0.0,.85));   // worn, a little warmer and lighter
  hide*=mix(mix(vec3(.34),vec3(.62),pale),vec3(1.0),smoothstep(.0,.80,dhEdge));
  dhRough=mix(.70,mix(.38,.52,tone),smoothstep(.10,.70,dhEdge))-.08*lip;
  // A little of the fire inside shows between the scales of chest and throat while it breathes.
  dhLight=dhEmber*dhHeat*((1.0-smoothstep(.10,.70,dhEdge))*zone*.40*smoothstep(.42,.70,dhQ.z)*smoothstep(1.0,1.3,dhQ.y)+hide*mix(3.2,.75,pale)*dhJaws);
  // Hooves: horn with rings of growth.
  float ring=dhQ.y*260.0+dhN(vec3(dhQ.xz*22.0,1.0))*2.4,worn=dhG(vec3(dhQ.x*190.0,dhQ.y*14.0,dhQ.z*190.0));
  vec3 horny=dhHoof*mix(.45,1.05,smoothstep(.0,.085,dhQ.y))*(.80+.26*worn)*(.93+.07*sin(ring));
  dhC=mix(hide,horny,hoof);dhRough=mix(dhRough,.34+.12*worn,hoof);dhHigh=(sin(ring)*.00028+worn*.0004)*hoof*dhMid;dhEdge=mix(dhEdge,1.0,hoof);dhMetal=.18*hoof;
 }else if(dhK<1.5){                                                          // horn
  // vNormalMapUv.x: how proud this place stands on its ring of growth (only on the horns of the head, where .y is 1)
  float t=vDh.y,a=vDh.z*6.2832,on=step(.5,vNormalMapUv.y),proud=mix(.6,vNormalMapUv.x,on),grain=dhG(vec3(cos(a)*3.0,sin(a)*3.0,t*6.0+vDh.w*9.0)),fine=dhG(vec3(cos(a)*11.0,sin(a)*11.0,t*14.0)),fibre=dhG(vec3(cos(a)*30.0,sin(a)*30.0,t*7.0+vDh.w*5.0)),flaw=dhG(vec3(cos(a)*5.0,sin(a)*5.0,t*46.0));
  float worn=smoothstep(.80,1.0,t);
  dhC=mix(dhRoot,dhHorn,smoothstep(.10,.92,t+(grain-.5)*.36+(proud-.5)*.16*on))*(.58+.42*grain+.18*fine)*(.60+.64*fibre)*(.82+.34*flaw);
  dhC*=mix(1.0,mix(.38,1.12,smoothstep(.0,.55,proud)),on);dhC=mix(dhC,dhHorn*1.12+.02,worn*.45);
  dhC*=mix(.50,1.0,smoothstep(.0,.04,t));dhRough=mix(.62,.44,t)+.12*fine+.10*(1.0-fibre)-.16*worn;dhLight=dhC*dhEmber*dhHeat*5.0*dhJaws*(1.0-on);dhHigh=fine*.0004+grain*.0009+fibre*.00055+flaw*.00060;dhAo=mix(.45,1.0,smoothstep(.0,.06,t))*mix(1.0,mix(.50,1.0,proud),on);
  // Pale horn is dry and weathered: ivory with brown-grey hairlines along it, stained in the grooves, hardly any shine.
  float bony=smoothstep(.35,.55,dot(dhHorn,vec3(.3333)))*on,hair=smoothstep(.30,.75,fibre*.60+flaw*.40);
  dhC*=mix(vec3(1.0),mix(vec3(.60,.53,.44),vec3(1.06,1.03,.96),hair)*mix(vec3(.72,.66,.58),vec3(1.0),smoothstep(.10,.60,proud)),bony);dhRough=mix(dhRough,.70+.14*fine-.10*worn,bony);dhHigh*=1.0+.9*bony;
 }else if(dhK<2.5||dhK>4.5&&dhK<5.5){                                        // plates and the shields of the coronet
  float t=vDh.y,s=vDh.z*2.0-1.0,bow=t+.10*s*s,own=fract(vDh.w*7.31);vec3 base=dhK>4.5?mix(dhHoof,dhAccent,.35):dhAccent;
  float broad=dhN(vec3(s*2.2+own*31.0,t*2.6,own*7.0)),pit=dhG(vec3(s*17.0,t*13.0,own*11.0)),scratch=dhG(vec3(s*60.0,t*9.0,own*17.0)),grain=.62*dhG(vec3(s*19.0+broad*3.0,t*2.2,own*23.0))+.38*dhG(vec3(s*46.0+broad*5.0,t*3.6,own*29.0)),dirt=dhN(vec3(s*5.0+own*13.0,t*4.0,own*61.0)),ring=bow*34.0+broad*2.0,line_=pow(.5+.5*sin(ring),5.0)*dhKeep(vec3(bow*11.0,0.0,0.0));
  float lip=smoothstep(.74,.97,t),side=smoothstep(.55,.98,abs(s)),keel=exp(-s*s*38.0);
  float rim_=smoothstep(.900,.925,t)*(1.0-smoothstep(.965,.990,t)),chip=smoothstep(.56,.72,dhG(vec3(s*15.0,t*5.0,own*53.0)))*smoothstep(.80,1.0,t);
  dhC=base*mix(.20,1.0,smoothstep(.02,.70,t))*(.66+.46*broad)*(.64+.62*grain)*mix(.86,1.05,pit)*mix(1.0,.84,smoothstep(.45,.85,dirt)*(1.0-lip))*mix(.78,1.16,own)*(1.0-.34*line_*(1.0-lip));
  dhC=mix(dhC,mix(dhDark*1.4,dhMain,.45)*(.7+.5*grain),side*.72);dhC=mix(dhC,dhDark*1.6+base*.12,smoothstep(.62,.25,t)*.40);
  dhC=mix(dhC,base*1.45+.015,lip*(.20+.55*broad)*(1.0-side*.8));dhC=mix(dhC,base*1.9+.05,chip*.45);dhC=mix(dhC,base*1.75+.03,rim_*.55*(1.0-side*.6));dhC*=mix(1.0,.42,smoothstep(.988,1.0,t));
  dhRough=mix(.52,.36,max(lip,keel*.6))+.12*pit+.10*scratch+.15*chip+.08*side;dhMetal=.42*(1.0-side*.7)*(1.0-chip);dhHigh=(rim_*.0011-line_*.00075)*dhMid+pit*.0006+broad*.0010+grain*.0008+scratch*.00010-chip*.0010;dhAo=mix(.22,1.0,smoothstep(.0,.36,t));
  dhLight=dhEmber*(1.0-smoothstep(.0,.26,t))*dhHeat*1.2;                     // fire below shows between them
 }else if(dhK<3.5){                                                          // skin between bones: old leather
  float t=vDh.y,s=vDh.z,ed=min(s,1.0-s)*2.0;s=.5+(s-.5)*mix(1.0,.60,dhFold);                       // shut, less of the skin shows: its grain keeps its size
  vec3 v=texture2D(dhVeins,vec2(s,t*.98+.01)).rgb;v.b=texture2D(dhVeins,vec2(s,t*.98+.01),2.6).b;float vein=v.g*(1.0-.50*t)*(1.0-.65*dhFold);
  float blotch=dhN(vec3(s*3.2,t*5.0,vDh.w*23.0)),stain=dhN(vec3(s*8.0+3.0,t*13.0,vDh.w*61.0)),fleck=dhG(vec3(s*22.0,t*34.0,vDh.w*41.0)),body=smoothstep(.0,.75,ed+(blotch-.5)*.45),far=smoothstep(.02,.80,t+(blotch-.5)*.35);
  dhThin=mix(.15,1.0,body)*mix(.20,1.0,far)*(1.0-.62*vein)*(.70+.36*stain)*(.86+.22*fleck)*(.74+.42*v.b)*(1.0-dhFold);
  // Dark as the hide along the bones and toward the arm; uneven, older skin between; the veins darker than both.
  vec3 deep=dhDark*.85+dhWeb*.10;dhC=mix(deep,dhWeb,mix(.10,1.0,body)*mix(.22,1.0,far)*(.55+.48*blotch))*(.72+.30*stain+.18*fleck)*mix(.66,1.16,v.b);
  dhC=mix(dhC,dhC*.6+dhAccent*.10,smoothstep(.55,.80,stain)*.30);dhC*=1.0-.46*vein;
  float hem=smoothstep(.93,.985,t);dhC=mix(dhC,dhDark*1.2+dhAccent*.12,hem*mix(.80,.45,dhFold));dhThin*=1.0-hem*.8;
  dhC*=mix(1.0,mix(.66,1.10,smoothstep(.02,.62,t))*mix(.42,1.0,smoothstep(.0,.42,ed))*mix(1.75,1.0,smoothstep(.05,.24,max(dhWeb.r,max(dhWeb.g,dhWeb.b)))),dhFold);        // shut: broad panels, dark only where one tucks under the next, a little darker toward the wrist; a dark skin keeps its colour in poor light
  dhRough=.66-.10*v.b-.08*vein;float fine=dhKeep(vec3(s*95.0,t*95.0,0.0));dhHigh=v.r*.0030*fine+vein*.0022+fleck*.0006+v.b*.0075*(1.0-.55*dhFold)*smoothstep(.04,.35,t);dhAo=mix(.40,1.0,far*body);
  // Its own light sits in the veins and under the arm, and wakes with the fire; the sun behind the skin is added at the end.
  dhLight=dhEmber*(vein*mix(1.0,.25,smoothstep(.0,.8,t))+.10*(1.0-smoothstep(.0,.30,t)))*(.012+.55*dhHeat)*(1.0-.6*dhFold);
 }else if(dhK<4.5){                                                          // spines and rays: dark at the root, the accent at the point
  float t=vDh.y,a=vDh.z*6.2832,grain=dhG(vec3(cos(a)*2.0,sin(a)*2.0,t*7.0+vDh.w*13.0)),crease=dhG(vec3(cos(a)*2.4,sin(a)*2.4,t*52.0+vDh.w*19.0)),pore=dhG(dhQ*170.0);
  dhC=mix(mix(dhDark*1.05,dhMain*.70,.15+.45*grain),dhAccent,smoothstep(.56,1.06,t+(grain-.5)*.30))*(.50+.40*grain+.42*crease)*(.80+.34*pore);dhRough=.64-.18*t+.12*crease;dhHigh=grain*.0010+crease*.0013+pore*.0005;dhAo=mix(.5,1.0,smoothstep(.0,.25,t));dhMetal=.10*t;
 }else if(dhK>8.5){                                                          // the skin of a wing: living leather in the second colour
  /* t: from the wrist to the hem, s: from bone to bone, m: the same in metres on the spread wing. The bones' own colour
     runs out into the skin beside them, along the veins and at the hem; between them wide calm panels, fine streaks from
     the wrist outward, creases where the skin gathers at a bone. */
  float t=vDh.y,s=vDh.z,ed=min(s,1.0-s)*2.0,own=vDh.w,small=step(.84,own),wide=mix(.95,.30,small);vec2 m=vec2((s-.5)*1.5*(t+.12),t*3.1);
  vec2 c_=mat2(.83,.56,-.56,.83)*m+vec2(own*31.7,own*17.3);                                                      // clouds lie aslant and differ from panel to panel
  float broad=dhN(vec3(c_*1.7,own*23.0)),blotch=dhN(vec3(c_.yx*5.5+7.0,own*61.0)),near=ed*.5*wide*(t*1.35+.10);                    // near: metres to the nearest bone
  vec2 q=vec2(mix(s,.5+(s-.5)*.60,dhFold),t*.98+.01);vec3 v=texture2D(dhVeins,q).rgb;float soft=texture2D(dhVeins,q,2.6).b,vein=v.g*(1.0-.45*t)*(1.0-.55*dhFold)*smoothstep(.0,.26,ed);
  float streak=dhG(vec3(s*62.0+broad*2.0,t*4.2,own*41.0)),hair=dhG(vec3(s*150.0+blotch*2.0,t*8.0,own*13.0)),pore=dhG(vec3(m*150.0,own*7.0)),cell=dhG(vec3(m*46.0,own*19.0));
  float run=mix(near,ed*.16,dhFold)+(streak-.5)*mix(.085,.040,dhFold)+(blotch-.5)*mix(.060,.020,dhFold),bone=1.0-smoothstep(-.012,mix(.120,.050,dhFold),run),last=step(.60,own)*step(own,.80),rag=(streak-.5)*.12;
  // Shut, the skin lies over elbow and forearm like a cloak and closes the bend: it stays blue there, and only at the wrist, the chest and the shoulder does the hide run out into it.
  float cloak=small*(1.0-smoothstep(.10,.40,s+rag))*smoothstep(.20,.34,t)*(1.0-smoothstep(.60,.74,t))+last*smoothstep(.60,.95,s)*smoothstep(.12,.20,t)*(1.0-smoothstep(.40,.46,t));
  bone=mix(max(bone,small*.55),max(bone*(1.0-cloak),max((1.0-small)*(1.0-smoothstep(.08,.24,t+rag)),small*max(max(1.0-smoothstep(.16,.34,t+rag),smoothstep(.66,.86,t+rag)),smoothstep(.60,.95,s+rag)))),dhFold);
  // The blood runs out of the bones in fine branching veins: long ones aslant toward the hem, short twigs between them.
  float side=own*17.0+step(.5,s)*5.0,twig=max(dhTwig(near,t*3.1,.125,1.25,.30,.0062,side),max(dhTwig(near,t*3.1,.060,.55,.15,.0042,side+3.0),.75*dhTwig(near,t*3.1,.034,-.35,.085,.0030,side+7.0)))*(1.0-small)*smoothstep(.02,.12,t)*(1.0-.55*dhFold);vein=max(vein,twig*.9);
  float hem=smoothstep(.955,.992,t+(streak-.5)*.018)*(1.0-small),far=smoothstep(.05,.95,t+(broad-.5)*.40);
  vec3 hide=mix(dhDark*1.2,dhMain*1.06,.60+.40*streak)*(.82+.32*cell);
  // A thundercloud: greyer and darker toward the bones and the wrist, torn uneven patches, a little lighter where the skin grows thin near the hem.
  float cloud=smoothstep(.22,.78,broad*.50+dhN(vec3(mat2(.6,-.8,.8,.6)*c_*3.4+broad*2.2,own*37.0+4.0))*.30+blotch*.20),grey=dot(dhWeb,vec3(.25,.60,.15));vec3 deep=mix(dhWeb,vec3(.92,.98,1.10)*grey,.42)*.50;
  vec3 skin=mix(deep,dhWeb,smoothstep(.0,mix(.34,.10,dhFold),near+(cloud-.5)*.16)*mix(.55,1.0,smoothstep(.02,.42,t)));skin=mix(skin,dhHem,far*smoothstep(.25,.95,cloud)*.75)*(.62+.62*cloud);
  // The storm in the spread wing: darkest in the middle of the panels where the cloud is thick, and greyer.
  float storm=dhStorm*(1.0-dhFold);skin=mix(skin,vec3(.94,.98,1.08)*dot(skin,vec3(.25,.60,.15)),storm*.75)*(1.0-storm*(.85+.75*smoothstep(.35,1.0,ed)*(1.0-.75*cloud)));
  float wrinkle=1.0-smoothstep(.0,.085,abs(dhG(vec3(m*30.0+vec2(blotch*3.0,broad*3.0),own*29.0))-.5)),creep=1.0-smoothstep(.0,.10,abs(dhG(vec3(m.x*17.0,m.y*34.0+blotch*2.0,own*53.0))-.5));wrinkle=max(wrinkle,creep*.8)*dhKeep(vec3(m*30.0,0.0));
  skin*=1.0-min(1.0,storm*3.0)*.26*last*smoothstep(.35,.80,s)*smoothstep(.35,.85,t);                                          // thick and dark as far as the hip
  float nigh=1.0-smoothstep(.0012,.0050,dhPx),grain=dhG(vec3(m*210.0+vec2(blotch*2.0,0.0),own*3.0))*.6+dhG(vec3(m*95.0,own*47.0))*.4;                        // right before the rider's own eyes: pores and small creases instead of long smears
  skin*=mix(1.0,.86+.28*streak,mix(.70,.38,nigh))*(.95+.10*hair)*(1.0-.20*wrinkle)*mix(1.0,.80+.40*grain,nigh);skin=mix(skin,skin*.62+hide*.16,smoothstep(.56,.86,hair*.55+streak*.45)*.32);                        // fine dark streaks
  skin*=mix(1.0,1.45,small*dhFold);hide*=mix(1.0,.50,small*dhFold);                                                            // the skin in the bend lies in the shade of the arm: still blue there, and its hide no brighter than the chest
  dhC=mix(skin,hide,clamp(max(bone*.94,twig*.80)+vein*.30+hem*.92,0.0,1.0));dhC*=(1.0-.20*vein)*mix(.90,1.08,soft)*(.90+.18*pore);
  float pleat=.5+.5*sin((s*2.3+broad*.55+own*3.0+t*.35)*6.2832);pleat=mix(.62,pleat,smoothstep(.05,.30,ed)*(1.0-.55*smoothstep(.72,1.0,t)));
  // Shut: soft folds, broad panels, dark only where one tucks under the next, a little darker toward the wrist.
  dhC*=mix(1.0,mix(mix(.62,1.04,smoothstep(.02,.50,t))*mix(.32,1.0,max(smoothstep(.0,.62,ed+(streak-.5)*.10),last*smoothstep(.60,.90,s)*(1.0-smoothstep(.40,.50,t))*.9))*mix(.66,1.08,pleat),1.0,small),dhFold);
  dhThin=(1.0-.86*bone)*(1.0-.60*vein)*(1.0-.85*hem)*(.72+.36*blotch)*(.80+.34*streak)*mix(.55,1.0,far)*(1.0-dhFold);
  float crease=sin(t*150.0+broad*9.0+s*14.0)*(1.0-smoothstep(.02,.22,near))*dhKeep(vec3(t*24.0,0.0,0.0));
  dhRough=.60-.10*soft+.10*streak-.06*vein+.08*bone;dhHigh=(v.r*.0042+vein*.0038)*dhKeep(vec3(q*70.0,0.0))+streak*.0010+hair*.0004-wrinkle*.0011+cell*.0011+pore*.0004*dhMid+crease*.0007+(grain-.5)*.0016*nigh+pleat*.0085*dhFold+soft*.0130*(1.0-.60*dhFold)*smoothstep(.04,.35,t);
  dhAo=mix(mix(.58,1.0,smoothstep(.0,.30,t))*mix(.84,1.0,smoothstep(.0,.30,ed*(t+.15))),1.0,small*dhFold);
  // The fire inside glows faintly where bone runs into skin and in the veins, and wakes when it breathes.
  float seam_=bone*(1.0-bone)*4.0*(1.0-hem);dhLight=dhEmber*(seam_*.30+vein*.8)*(1.0-.55*t)*(.020+.42*dhHeat)*(1.0-.6*dhFold);dhThru=mix(mix(dhWeb,dhGlow,.62),dhEmber*.75+dhMain*.4,smoothstep(.10,.75,bone+vein*.5));
#ifdef DH_TORN
  // Small tears: the old edge has healed to a thick dark roll with a groove behind it; beside that the skin is stretched thin and pale, and soft folds run out from the closed end.
  vec4 rip=dhRip(vec2(s,t),own,vec4(dFdx(vec2(s,t)),dFdy(vec2(s,t))),1.0-dhFold);dhGone=rip.x<0.0;float calm=1.0-.65*dhFold;rip.zw*=calm;                 // in the shut wing the skin is pressed together: seams and rims are only hinted at there
  if(rip.x<.10||rip.z+rip.w>0.0){
   float fine=max(dhPx,dhDot*.7),seen=1.0-smoothstep(.0025,.0090,fine),e=max(0.0,rip.x+(grain-.5)*.0022)/mix(dhRim,1.0,smoothstep(.008,.040,rip.x)),roll=(1.0-smoothstep(.0025,.0065,e))*calm,groove=smoothstep(.0020,.0060,e)*(1.0-smoothstep(.0060,.0150,e))*calm,worn=smoothstep(.20,.75,cell*.55+streak*.45),pale=smoothstep(.008,.020,e)*(1.0-smoothstep(.020,.030+.040*streak,e))*(.30+.70*worn)*(1.0-smoothstep(.050,.090,rip.x));groove*=.45+.75*(1.0-worn);pale*=(1.20-dhTurn)*mix(.10,.90,seen)*(1.0-.5*dhPale);
   float lip=smoothstep(.0,.22,dhLip)*(1.0-smoothstep(.25,1.0,rip.x/(.004+.066*dhLip)+(streak-.5)*.7));dhC=mix(dhC,hide*mix(.86,1.10,streak),lip*.92);dhThin*=1.0-.8*lip;          // the coloured hem runs on into a notch and thins out
   dhC=mix(dhC,mix(dhC,dhHem,.35)*(.72+.34*streak),roll*seen);dhC*=(1.0-mix(.46*roll*dhTurn,max(.44*groove,(dhRim-1.0)*.62*roll)*(.45+.70*dhTurn),seen)*mix(min(1.0,.009/fine),1.0,seen))*(1.0+.20*pale*(1.0-hem));
   dhC=mix(dhC,dhHem*1.42+.010+.05*dhPale,rip.z*(.46+.16*dhPale));dhThru=mix(dhThru,dhThru*1.25+dhHem*.35,rip.z);dhC*=1.0-.20*rip.w*(1.0-rip.z)*seen;
   dhThin=dhThin*(1.0+.55*pale)*(1.0-.75*max(roll,groove*mix(.25,.6,seen))*mix(.62*dhTurn,.40+.60*dhTurn,seen))*(1.0-.22*rip.z);dhRough+=.08*roll;
   dhHigh+=(.0024*exp(-pow((e-.0024)/.0020,2.0))-.0010*exp(-pow((e-.0085)/.0040,2.0))+.0045*exp(-e*48.0)*(1.0-smoothstep(.05,.095,rip.x))+.0022*rip.y+.0024*rip.z+.0014*rip.w)*seen;
  }
#endif
 }else if(dhK>6.5){                                                          // scales that stand up by themselves: every one its own mixture of hide and shield
  float t=vDh.y,s=vDh.z*2.0-1.0,own=fract(vDh.w*7.31),grain=dhG(vec3(s*9.0+own*31.0,t*4.0,own*7.0)),streak=dhG(vec3(s*26.0,t*3.0,own*17.0)),kin=smoothstep(.25,1.05,own+(dhN(dhQ*9.0)-.5)*.7);
  vec3 skin_=mix(dhDark,dhMain,smoothstep(.10,.75,fract(own*5.7)+.25))*mix(.75,1.30,fract(own*3.3));
  dhC=mix(skin_,dhAccent*.62,kin*.55)*mix(.34,1.0,smoothstep(.05,.55,t))*(.70+.40*grain+.22*streak);
  float lip=max(smoothstep(.72,.96,t),smoothstep(.80,1.0,abs(s))*.5);dhC=mix(dhC,dhC*1.7+dhAccent*.12,lip*(.35+.5*grain));
  dhRough=mix(.56,.40,lip)+.12*streak;dhHigh=grain*.0009+streak*.0004;dhAo=mix(.30,1.0,smoothstep(.0,.40,t));dhLight=dhEmber*(1.0-smoothstep(.0,.25,t))*dhHeat*.25*smoothstep(.42,.70,dhQ.z);
 }else{                                                                      // inside the mouth
  float wet=dhG(dhQ*60.0),tongue=smoothstep(.0,.9,vDh.z);dhC=dhMouth*mix(.55,1.35,tongue)*(.6+.7*wet);dhRough=.30;dhHigh=wet*.0008;dhAo=mix(.35,.8,tongue);dhLight=dhEmber*dhHeat*mix(.30,.62,tongue)*(.45+.8*wet)+dhC*dhEmber*dhHeat*2.5;
 }
 diffuseColor.rgb=dhC;`;
function wire(shader,uniforms,skinned,torn){
 Object.assign(shader.uniforms,uniforms,fireUniforms);
 shader.vertexShader='attribute vec4 dhPart;varying vec4 vDh;varying vec3 vDhRest;\n'+(skinned?SHINE_VERTEX_PARS:SHINE_PARS+TEAR_VERTEX)+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vDh=vec4(dhPart.x,dhPart.yzw/255.0);vDhRest=position${skinned?'*.01':''};`+(skinned?shineVertex('position'):'csShine=0.0;'+TEAR_SIDE));
 // The skin of a wing is thinner than one dot of the sun's shadow picture: it would lie half in its own shadow, in rows of
 // bright and dark dashes. It asks for its shadow a hand's breadth in front of its own face.
 if(!skinned)shader.vertexShader=shader.vertexShader.replace('#include <shadowmap_vertex>',`#include <shadowmap_vertex>
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
 if(dhPart.x>8.5)vDirectionalShadowCoord[0]+=directionalShadowMatrix[0]*vec4(shadowWorldNormal*.055,0.0);
#endif`);
 shader.fragmentShader=shader.fragmentShader
  .replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\n'+FIRE_PARS+PARS+(torn?TEAR_PARS:''))
  .replace('#include <map_fragment>',COLOUR)
  .replace('#include <roughnessmap_fragment>',`float dhDots=max(length(dFdx(vNormalMapUv)),length(dFdy(vNormalMapUv)))*2048.0,dhFar=dhK<.5?smoothstep(1.6,9.0,dhDots):0.0;
 float roughnessFactor=clamp(dhRough+.14*dhFar,.05,1.0),dhWet=0.0,dhFoam=0.0,dhLift=0.0;
 if(csLook.x+csLook.y>.001&&dhK<4.5){   // dust between his scales, and scales that were rubbed bright
  float film=${skinned?'csLook.x*(1.0-csShine)':'0.0'}*(.45+.7*dhN(vDhRest*${skinned?'900.0':'9.0'})),sleek=${skinned?'csLook.y*csShine':'0.0'};
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.235,.19)+diffuseColor.rgb*.25,clamp(film*.40,0.0,.6));roughnessFactor=clamp(roughnessFactor+film*.24-sleek*.12,.12,1.0);
 }
 if(dhWater.x+dhWater.y>.002){
  vec3 dhAt=vDhRest${skinned?'*100.0':''};   // metres
  dhWet=smoothstep(0.0,.55,dhWater.x*1.45-(1.0-dhWater.x)*(dhN(dhAt*9.0)*.9+.3)-.02)${skinned?'*(1.0-smoothstep(dhWater.z-.035,dhWater.z+.035,dhAt.y/1.66+(dhN(dhAt*7.0)-.5)*.10))':'*step(1.0,dhWater.z)'};
  diffuseColor.rgb*=mix(vec3(1.0),vec3(.70,.69,.70),dhWet);roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.17),dhWet*.8);
  if(dhWater.w>.01)dhLift+=dhN(dhAt*vec3(52.0,5.0,52.0)+vec3(0.0,dhClock*7.0,0.0))*.0016*dhWater.w*dhWet;
  if(dhWater.y>.002){float h=dhLather(dhAt),cover=dhWater.y*${skinned?'(1.0-smoothstep(.40,.50,dhAt.z/1.66))*smoothstep(.16,.46,dhAt.y/1.66)':'.62'},low=.98-cover*.64;
   dhFoam=smoothstep(low,low+.34,h+(dhN(dhAt*vec3(150.0,90.0,150.0))-.5)*.16)*(1.0-step(5.5,dhK)*step(dhK,6.5));dhLift+=h*.012*dhFoam;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.455,.475)*(.45+1.10*h),dhFoam*.92);roughnessFactor=mix(roughnessFactor,.62,dhFoam);}
 }`)
  .replace('#include <metalnessmap_fragment>','float metalnessFactor=dhMetal;')
  .replace('#include <normal_fragment_maps>',`
#ifdef USE_NORMALMAP_TANGENTSPACE
 if(dhK<.5&&vDh.z<.6){
  vec2 lean=(texture2D(normalMap,vNormalMapUv).xy*2.0-1.0)*normalScale*(1.0-.45*dhFar);
  normal=normalize(tbn*vec3(lean,sqrt(max(.05,1.0-min(.95,dot(lean,lean))))));
  // Close to the eye a scale is not glass: fine lines of growth and old scratches.
  float px=dhDots;if(px<.55)normal=dhBump(normal,(dhN(vec3(vNormalMapUv*2200.0,3.0))*.00012+dhN(vec3(vNormalMapUv*800.0,7.0))*.00026)*(1.0-smoothstep(.20,.50,px)),faceDirection);
 }else
#endif
 {vec3 plain=normal;normal=dhBump(normal,dhHigh,faceDirection);
#if NUM_DIR_LIGHTS > 0
 // Where a low sun only brushes the skin of a wing, or stands behind it, no crease may catch its light: that would be rows of bright stitches.
 if(dhK>8.5){vec3 sun=directionalLights[0].direction;float lit=dot(plain,sun),over=dot(normal,sun)-lit-.16*smoothstep(-.02,.40,lit);if(over>0.0)normal=normalize(normal-sun*over);}
#endif
 }
 if(dhLift>0.0)normal=dhBump(normal,dhLift,faceDirection);
 // A smoothed surface seen from behind its own horizon would mirror the sky.
 {vec3 toEye=normalize(vViewPosition);float facing=dot(normal,toEye);if(facing<.08)normal=normalize(normal+toEye*(.08-facing));}`)
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=dhLight;')
  .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n if(dhK<.5||dhK>2.5&&dhK<4.5||dhK>6.5&&dhK<7.5)material.specularColor*=mix(dhSheen,vec3(1.0),vDh.z*step(dhK,.5));\n if(dhK<.5&&vDh.z<.5)material.specularF90=.38;\n if(dhK>2.5&&dhK<3.5){material.specularColor*=.55;material.specularF90=.16;}\n if(dhK>8.5){material.specularColor*=.70;material.specularF90=.22;}')   // a hide shines in its own colour, or a pink evening sky would turn it pink; leather does not mirror the sky at a flat angle
  .replace('#include <aomap_fragment>',`#include <aomap_fragment>
 reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,dot(reflectedLight.indirectDiffuse,vec3(.30,.55,.15))*vec3(.99,1.0,1.04),dhPale*(1.0-step(8.5,dhK)));reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,dot(reflectedLight.indirectSpecular,vec3(.30,.55,.15))*vec3(.99,1.0,1.05),dhPale*.8*(1.0-step(8.5,dhK)));
 reflectedLight.indirectDiffuse*=dhAo*mix(vec3(1.0),dhSheen,.65*(1.0-step(8.5,dhK)));reflectedLight.indirectSpecular*=dhAo*mix(.25,1.0,dhEdge);reflectedLight.directSpecular*=mix(.35,1.0,dhEdge);
 if(dhK>2.5&&dhK<3.5||dhK>8.5){reflectedLight.indirectSpecular*=.40;reflectedLight.directSpecular*=.60;}`)
  .replace('#include <opaque_fragment>',`
#ifdef DH_TORN
 if(dhGone)discard;                                                          // sky and ground show through a tear
#endif
 #if NUM_DIR_LIGHTS > 0
 if(dhThin>0.0){float through=max(0.0,-dot(normal,directionalLights[0].direction));                // the sun behind the skin
  outgoingLight+=dhThru*directionalLights[0].color*pow(through,.75)*dhThin*(dhK>8.5?.23*(1.0-.9*dhStorm):.17);}
 #endif
 
 // Sky from above and grass from below would paint a grey-blue skin turquoise: half of the time it keeps its own colour.
 if(dhK>8.5){const vec3 eye_=vec3(.25,.60,.15);outgoingLight=mix(outgoingLight,dhC/(dot(dhC,eye_)+1e-4)*dot(outgoingLight,eye_),.50);}
 // The game's film curve turns a deep red in the shade, and any red under a pink evening sky, into raspberry. A red hide keeps its own warmth.
 if(dhWarm>0.0&&dhFoam<.5){bool skin=dhK<.5&&vDh.z<.5||dhK>1.5&&dhK<4.5||dhK>6.5&&dhK<7.5;float rb=outgoingLight.r/max(outgoingLight.b,1e-5),red=(skin?smoothstep(.90,1.35,rb):smoothstep(1.3,2.8,rb))*(1.0-step(5.5,dhK)*step(dhK,6.5));
#ifdef TONE_MAPPING
  // drawn straight to the screen (menus, breed studio): the game's colour print is not there to turn the rust into blood red
  outgoingLight.g*=mix(1.0,mix(.56,1.0,smoothstep(.28,.50,outgoingLight.g/max(outgoingLight.r,1e-5))),red);outgoingLight.b=max(outgoingLight.b,outgoingLight.g*.52*red);
#else
  outgoingLight.g=max(outgoingLight.g,mix(outgoingLight.g,outgoingLight.r*dhWarm*mix(1.32,1.0,smoothstep(.01,.16,outgoingLight.r)),red));outgoingLight.b=min(outgoingLight.b,mix(outgoingLight.b,outgoingLight.g*.42,red*.92));
#endif
 }
`+fireTerm(.45)+`#include <opaque_fragment>`);
}
/* pictures: {relief, mask, web}. Returns the two materials and their shared colours. */
const mix1=v=>.34+.66*v;
/** The second colour: from one number the skin, its hem and the sun that comes through it. */
export function wingSkin(THREE,colour,drift=0,into={}){
 const c=new THREE.Color(colour),h={};c.getHSL(h);const at=(hue,s,l)=>new THREE.Color().setHSL((h.h+hue+1)%1,Math.max(0,Math.min(1,s)),Math.max(0,Math.min(.86,l)));
 return Object.assign(into,{skin:c,hem:at(drift,h.s*.92,h.l*1.14+.012),glow:at(drift*1.2,h.s*1.30+.02,h.l*.98+.07)});
}
export function createDragonHide(THREE,{palette,pictures,name='DragonHide'}={}){
 const u={...shineUniforms(THREE),dhWater:{value:new THREE.Vector4(0,0,2,0)},dhClock:{value:0},dhTime:{value:0},dhHeat:{value:0},dhFold:{value:1},dhFrost:{value:0},dhWarm:{value:0},dhPale:{value:0},dhMask:{value:pictures.mask},dhVeins:{value:pictures.web}};
 for(const k of ['Main','Dark','Accent','Web','Glow','Horn','Root','Mouth','Hoof','Ember','Sheen'])u['dh'+k]={value:new THREE.Color()};
 const sail={...u,dhWeb:{value:new THREE.Color()},dhHem:{value:new THREE.Color()},dhGlow:{value:new THREE.Color()},dhStorm:{value:0},dhTear:{value:wingTears(palette?.tears)}};u.dhHem=sail.dhHem;u.dhStorm=sail.dhStorm;     // the wings' own skin
 const make=(label,skinned,torn)=>{const m=new THREE.MeshStandardMaterial({name:name+label,color:0xffffff,roughness:.5,metalness:0,normalMap:pictures.relief,envMapIntensity:.85});m.normalScale.set(1.1,1.1);m.userData.firelit=true;m.onBeforeCompile=s=>wire(s,skinned?u:sail,skinned,torn);if(torn)m.defines.DH_TORN='';m.customProgramCacheKey=()=>'dragon-hide-30-'+skinned+!!torn;return m;};
 const hide=make('Body',true);hide.userData.water={wet:u.dhWater,clock:u.dhClock};hide.userData.shine=u;const wing=make('Wing',false),torn=make('WingTorn',false,true),shadow=tearShadow(THREE,sail,NOISE);
 const eyeLight={value:new THREE.Color()},eye=new THREE.MeshPhysicalMaterial({name:name+'Eye',color:0xffffff,roughness:.14,metalness:0,clearcoat:.8,clearcoatRoughness:.05,envMapIntensity:.42});
 eye.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{deIris:eyeLight,deHeat:u.dhHeat,deWarm:u.dhWarm,deMain:u.dhMain,deDark:u.dhDark});
  shader.vertexShader='attribute vec4 dhLook;varying vec3 vLook;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLook=dhLook.xyz*1.5;');
  shader.fragmentShader='uniform vec3 deIris,deMain,deDark;uniform float deHeat,deWarm;varying vec3 vLook;\n'+NOISE+shader.fragmentShader.replace('#include <map_fragment>',`
 vec2 q=vLook.xy;float front=smoothstep(.0,.25,vLook.z),r=length(q),a=atan(q.y,q.x);
 float fib=.42+.42*dhN(vec3(cos(a)*8.0,sin(a)*8.0,r*5.0))+.22*dhN(vec3(cos(a)*23.0,sin(a)*23.0,r*3.0));
 vec3 iris=mix(deIris*.90,deIris*vec3(.34,.16,.12),smoothstep(.16,.62,r))*fib;iris=mix(iris,vec3(.010,.007,.006),smoothstep(.62,.80,r));
 float slit=1.0-smoothstep(.05,.085,abs(q.x)/(sqrt(max(.0,1.0-pow(abs(q.y)/.62,2.0)))+.02));iris=mix(iris,vec3(.0015),slit*step(abs(q.y),.62));
 vec3 glowing=iris*front*(1.0-slit)*(1.0-smoothstep(.55,.80,r));diffuseColor.rgb=mix(vec3(.010,.007,.006),iris,front);`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=glowing*(.30+(deWarm>0.0?1.15:0.0)+.9*deHeat);');
 };
 eye.customProgramCacheKey=()=>'dragon-horse-eye-8';
 const c=new THREE.Color(),hsl={};
 function tint(p=palette,custom={}){
  for(const k of ['main','dark','accent','web','glow','horn','root','mouth'])u['dh'+k[0].toUpperCase()+k.slice(1)].value.set(p[k]);eyeLight.value.set(p.eye);u.dhHoof.value.set(p.hoof);u.dhEmber.value.set(p.heat);
  // A colour chosen by the player: the body gives the scales, the mane the plates, crest and wings.
  if(custom.body){c.set(custom.body);u.dhMain.value.copy(c);c.getHSL(hsl);u.dhDark.value.setHSL(hsl.h,hsl.s*.55,Math.min(.11,hsl.l*.26));}
  if(custom.accent){c.set(custom.accent);u.dhAccent.value.copy(c);c.getHSL(hsl);u.dhWeb.value.setHSL(hsl.h,Math.min(1,hsl.s*1.1),hsl.l*.62);u.dhGlow.value.setHSL(hsl.h,Math.min(1,hsl.s*1.3+.1),Math.min(.62,hsl.l+.12));u.dhHoof.value.copy(c).multiplyScalar(.7);}
  // The wings' second colour is the palette's, or belongs to the mane colour the player chose.
  {const w=wingSkin(THREE,p.wing||p.web,p.drift||0);if(custom.accent){c.set(custom.accent).getHSL(hsl);wingSkin(THREE,new THREE.Color().setHSL(hsl.h,Math.min(1,hsl.s),Math.max(.16,Math.min(.62,hsl.l*.92))),0,w);}sail.dhWeb.value.copy(w.skin);sail.dhHem.value.copy(w.hem);sail.dhGlow.value.copy(w.glow);sail.dhStorm.value=custom.accent?0:p.storm||0;}
  {const m=c.copy(u.dhMain.value).lerp(u.dhAccent.value,.38),top=Math.max(m.r,m.g,m.b,1e-4);u.dhSheen.value.setRGB(mix1(m.r/top),mix1(m.g/top),mix1(m.b/top));const b=u.dhMain.value,hi=Math.max(b.r,b.g,b.b),lo=Math.min(b.r,b.g,b.b);u.dhPale.value=.85*Math.max(0,Math.min(1,(hi-.10)/.12))*Math.max(0,1-(hi-lo)/hi/.35);u.dhWarm.value=b.r>b.g*2&&b.g>b.b?Math.max(.18,Math.min(.32,1.1*b.g/b.r)):0;}
 }
 tint();
 return {hide,wing,torn,shadow,eye,uniforms:u,sail,tint,materials:[hide,wing,torn,eye],dispose(){for(const m of [hide,wing,torn,shadow,eye])m.dispose();}};
}
