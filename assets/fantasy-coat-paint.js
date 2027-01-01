/* Fantasy horse coats, painted in the horse's own rest pose.
 *
 * The first versions of these themes hashed the texture atlas into little cells, which put square
 * confetti and checkers on the skin, and then lit the whole animal from inside, which hid its
 * anatomy. Here every mark is placed in metres on the standing horse (nativeCoatRest), so it is
 * round, keeps its size from nose to tail and rides the skin as the horse moves. The coat itself is
 * ordinary pigment under the ordinary lights: it goes dark in shade, keeps the sculpted muscle and
 * the short-hair fibre of the realistic horses, and has darker points, a paler or deeper topline and
 * its own skin on the muzzle and hooves. Light of its own is small and local, so it is a glint by
 * day and a glow by night.
 *
 * Each paint reads  P  rest position in metres,  q  the same scaled to a 1.6 m horse (y up, z to the
 * nose),  D  sculpted detail around 1,  uTime,  fres,  and writes  coat  (reflected colour, linear)
 * and  glow  (emitted light). */

import {OWN_COATS,OWN_COAT_GLSL} from './own-magic-coats.js?v=crowns-1';

export const FANTASY_PAINT_GLSL=`
float fcH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float fcN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(fcH(i),fcH(i+vec3(1,0,0)),f.x),mix(fcH(i+vec3(0,1,0)),fcH(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(fcH(i+vec3(0,0,1)),fcH(i+vec3(1,0,1)),f.x),mix(fcH(i+vec3(0,1,1)),fcH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fcF(vec3 p){return fcN(p)*.55+fcN(p*2.13+7.0)*.29+fcN(p*4.31+19.0)*.16;}
/* round points of light, at most one in each cell; x is brightness, y its private random number.
   px is the size of a screen pixel in cells: a point smaller than that fades instead of flickering. */
vec2 fcStar(vec3 p,float n,float density,float lo,float hi,float px){
 vec3 g=p*n,c=floor(g),f=g-c;float r=fcH(c+3.7);
 if(r>density)return vec2(0.0,r);
 vec3 o=.3+.4*vec3(fcH(c+11.3),fcH(c+27.1),fcH(c+41.7));
 float big=fcH(c+63.1),s=mix(lo,hi,big*big*big),w=s+px*n*.7;
 return vec2((1.0-smoothstep(s*.25,w,length(f-o)))*min(1.0,s*s*2.2/(w*w)),fcH(c+71.9));}
/* distance to the nearest scattered centre: the net of a dappled coat */
float fcDap(vec3 p,float n){vec3 g=p*n,b=floor(g-.5);float d=9.0;
 for(int i=0;i<8;i++){vec3 c=b+vec3(float(i&1),float((i>>1)&1),float((i>>2)&1));
  d=min(d,length(c+.22+.56*vec3(fcH(c),fcH(c+17.3),fcH(c+31.9))-g));}
 return d;}
vec3 fcFilm(float t){return .5+.5*cos(6.2832*(vec3(0.0,.33,.67)+t));}
`;

/* Shared start: skin, anatomy detail and the natural zones of a horse. */
const PRELUDE=`
 vec3 P=ncCoatRest,q=ncCoatRest*uFcScale;
 float px=length(fwidth(P));
 float raw=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
 float skin=smoothstep(.022,.10,raw);
 float D=clamp(pow(max(raw,.0001)/.46,1.15),.26,1.40);
 float hoof=1.0-smoothstep(.070,.098,q.y);
 float points=1.0-smoothstep(.42,.98,q.y+(fcN(P*6.0)-.5)*.14);
 float top=smoothstep(1.02,1.62,q.y);
 float head=smoothstep(.78,1.04,q.z)*smoothstep(1.28,1.52,q.y);
 float muzzle=smoothstep(1.16,1.34,q.z);
 float trunk=smoothstep(.92,1.12,q.y)*(1.0-smoothstep(.45,.80,q.z));
 float rump=1.0-smoothstep(-.42,.05,q.z);
 float ndv=abs(dot(normalize(vNormal),normalize(vViewPosition)));
 float fres=pow(1.0-ndv,3.0);
 vec3 coat=vec3(.4),glow=vec3(0.0);
`;
/* Shared finish: hooves and bare skin stay hoof and skin, so no coat turns into a plastic cast. */
const FINISH=`
 coat*=uFcGain;
 vec3 horn=mix(vec3(.030,.026,.024),vec3(.085,.072,.062),smoothstep(.02,.35,raw))*(.75+.5*fcN(vec3(P.x*90.0,P.y*260.0,P.z*90.0)));
 coat*=.90+.20*fcN(P*vec3(38.0,30.0,38.0));
 coat*=D;
 coat=mix(coat,uFcSkin*(.55+.9*D),max((1.0-skin),muzzle*.42));
 coat=mix(coat,horn,hoof);
 glow*=skin*(1.0-hoof);
 diffuseColor.rgb=coat;
`;

export const FANTASY_PAINT={
 /* A dark liver chestnut whose legs have burnt down to charcoal; the edge of the char still smoulders. */
 fire:{gain:.33,rough:.50,metal:.04,sheen:['#ffb070',.13],skin:'#1a0f0c',eye:'#b8601c',hair:[.26,1.18,.085],paint:`
  coat=mix(vec3(.150,.036,.012),vec3(.30,.085,.022),top);
  coat=mix(coat,vec3(.42,.150,.040),smoothstep(.35,.95,fcF(P*vec3(3.0,4.5,2.2)))*top*.55);
  float h=q.y+(fcF(P*8.5)-.5)*.44-head*.0;
  float burnt=1.0-smoothstep(.56,.66,h);
  coat=mix(coat,vec3(.020,.015,.013),burnt*.96);
  coat=mix(coat,vec3(.045,.018,.010),max(muzzle*.85,head*.25));
  float edge=exp(-pow((h-.60)/.020,2.0))*smoothstep(.30,.62,fcN(P*17.0+vec3(0.0,-uTime*.10,0.0)));
  float breath=.72+.28*sin(uTime*1.1+P.z*3.0+P.y*2.0);
  coat+=vec3(.42,.11,.018)*edge*.7;
  glow=vec3(1.0,.24,.030)*edge*.62*breath;
  float seam=smoothstep(.035,.0,abs(fcF(P*15.0)-.50))*burnt*smoothstep(.10,.30,q.y)*smoothstep(.45,.7,fcN(P*6.0+4.0));
  glow+=vec3(.95,.20,.022)*seam*.34*breath;
  vec2 f=fcStar(P-vec3(0.0,uTime*.035,0.0),24.0,.24,.05,.12,px);
  glow+=vec3(1.0,.42,.08)*f.x*smoothstep(.55,.72,q.y)*(1.0-smoothstep(.85,1.25,q.y))*(.35+.65*sin(uTime*2.0+f.y*50.0)*sin(uTime*2.0+f.y*50.0));`},
 /* The night sky on a blue-black horse: dust clouds you have to look for, round stars of every size. */
 galaxy:{gain:.40,rough:.46,metal:.05,sheen:['#8f8cc8',.09],skin:'#0d0b14',eye:'#7a68c8',hair:[.30,1.10,.075],paint:`
  coat=mix(vec3(.008,.008,.017),vec3(.022,.021,.052),smoothstep(.55,1.55,q.y));
  float dust=fcF(P*vec3(2.0,2.8,1.7)+vec3(3.0,0.0,uTime*.012));
  float lane=smoothstep(.46,.72,dust)*smoothstep(.62,1.05,q.y);
  float hue=fcN(P*1.7+11.0);
  vec3 neb=mix(vec3(.105,.032,.150),vec3(.022,.080,.150),smoothstep(.35,.65,hue));
  coat+=neb*lane*(.55+.45*fcN(P*14.0));
  glow=neb*lane*.16;
  vec2 a=fcStar(P,13.0,.50,.028,.115,px),b=fcStar(P+4.1,31.0,.62,.05,.13,px);
  float high=smoothstep(.34,.85,q.y)*(1.0-muzzle*.7);
  float tw=.70+.30*sin(uTime*(.7+a.y*1.3)+a.y*40.0);
  vec3 tint=mix(vec3(.70,.78,1.0),vec3(1.0,.88,.74),step(.72,a.y));
  float st=(a.x*tw+b.x*.42*(.4+.6*lane))*high;
  coat+=tint*st*.5;
  glow+=tint*st*.85;`},
 /* Raven black. The violet is only in the shine; smoke drifts about the legs. */
 shadow:{gain:.42,rough:.40,metal:.03,sheen:['#8d84b8',.12],skin:'#08070b',eye:'#8a6ad8',hair:[.40,1.0,.045],paint:`
  coat=mix(vec3(.007,.006,.010),vec3(.018,.015,.028),smoothstep(.6,1.6,q.y));
  coat+=vec3(.030,.020,.070)*pow(1.0-ndv,1.6)*.55;
  float smoke=fcF(vec3(P.x*5.0,P.y*3.2-uTime*.13,P.z*5.0)+fcN(P*3.0+uTime*.05)*1.6);
  float low=1.0-smoothstep(.20,.95,q.y);
  coat=mix(coat,vec3(.060,.050,.092),smoothstep(.48,.78,smoke)*low*.75);
  glow=vec3(.20,.12,.46)*smoothstep(.52,.86,smoke)*low*.16+vec3(.10,.06,.26)*fres*.10;`},
 /* A dappled winter grey with blue in its shadows and hoarfrost gathered on the legs and topline. */
 ice:{gain:.52,rough:.52,metal:.02,sheen:['#dff2ff',.15],skin:'#3c4a58',eye:'#8fb4c8',hair:[.62,1.10,.020],paint:`
  float dp=fcDap(P+.02*fcN(P*9.0),18.0);
  float patchy=smoothstep(.30,.62,fcN(P*2.6+5.0))*trunk;
  coat=mix(vec3(.30,.39,.48),vec3(.58,.68,.76),smoothstep(.55,1.5,q.y));
  coat=mix(coat,coat*vec3(.62,.70,.78),smoothstep(.42,.80,dp)*patchy*.75);
  coat=mix(coat,vec3(.74,.82,.88),(1.0-smoothstep(.18,.46,dp))*patchy*.65);
  coat=mix(coat,vec3(.25,.35,.45),points*.42*(1.0-smoothstep(.0,.35,q.y)*.0));
  float fern=fcF(vec3(P.x*26.0,P.y*11.0,P.z*26.0)+fcN(P*13.0)*2.2);
  float rime=smoothstep(.50,.66,fern)*max(1.0-smoothstep(.12,.55,q.y),smoothstep(1.46,1.66,q.y)*.55);
  coat=mix(coat,vec3(.86,.93,.98),rime*.85);
  vec2 g=fcStar(P,64.0,.34,.05,.10,px);
  float glint=g.x*pow(max(0.0,sin(g.y*43.0+dot(normalize(vViewPosition),vec3(17.0,23.0,11.0)))),6.0);
  coat+=vec3(.5)*glint;
  glow=vec3(.42,.70,.92)*(rime*.030+fres*.045)+vec3(.80,.92,1.0)*glint*.55;`},
 /* Deep spruce-silver with a metallic coat; curtains of northern light pass slowly down its sides. */
 aurora:{gain:.33,rough:.38,metal:.20,sheen:['#a8f0d4',.17],skin:'#14201f',eye:'#6fae92',hair:[.42,1.08,.050],paint:`
  coat=mix(vec3(.040,.108,.098),vec3(.160,.330,.285),smoothstep(.50,1.55,q.y));
  coat=mix(coat,vec3(.018,.048,.046),points*.85);
  float shift=pow(1.0-ndv,1.4);
  coat=mix(coat,coat*vec3(1.35,.92,1.65)+vec3(.030,.0,.060),shift*.55);
  float along=P.z*2.6+fcN(P*1.8+vec3(0.0,0.0,uTime*.05))*3.2;
  float fold=pow(.5+.5*sin(along*3.1+uTime*.22),5.0);
  float ray=.45+.55*fcN(vec3(along*9.0,q.y*.8,uTime*.16));
  float hang=smoothstep(.72,1.02,q.y)*(1.0-smoothstep(1.02,1.68,q.y)*.72)*(1.0-head);
  vec3 cur=mix(vec3(.10,.85,.48),vec3(.42,.26,.90),smoothstep(1.0,1.55,q.y+.2*fcN(P*4.0)));
  float light=fold*ray*hang;
  coat+=cur*light*.050;
  glow=cur*light*.125;`},
 /* Black at first sight, gold where the light leaves it, like a solar-black stallion at sundown. */
 eclipse:{gain:.36,rough:.36,metal:.16,sheen:['#ffb859',.13],skin:'#0a0807',eye:'#d39838',hair:[.24,1.10,.045],paint:`
  coat=mix(vec3(.009,.007,.007),vec3(.022,.015,.011),smoothstep(.55,1.55,q.y));
  float edge=pow(1.0-ndv,2.6);
  float flare=.55+.45*fcN(vec3(P.x*7.0,P.y*5.0,P.z*7.0)+uTime*.10);
  coat+=vec3(.30,.150,.040)*edge*flare*.85;
  float c=length(vec2(q.z+.66,q.y-1.40));
  float side=smoothstep(.10,.22,abs(q.x));
  float ring=exp(-pow((c-.062)/.0045,2.0))*side*(.35+.65*smoothstep(-.06,.05,q.y-1.40+(q.z+.66)*.6));
  float halo=exp(-max(0.0,c-.062)*42.0)*step(.062,c)*side*(.35+.65*fcN(vec3(atan(q.y-1.40,q.z+.66)*5.0,uTime*.12,q.x)));
  coat+=vec3(.55,.32,.10)*(ring*.75+halo*.26);
  glow=vec3(1.0,.58,.18)*(ring*.26+halo*.070+edge*flare*.030);`},
 /* The silver mare of the mountain: a true dapple grey, cold in the shadows. */
 moonlit:{gain:.66,rough:.44,metal:.05,sheen:['#e6eeff',.16],skin:'#23262e',eye:'#6f7f96',hair:[.55,1.06,.016],paint:`
  float dp=fcDap(P+.022*fcN(P*8.0),16.5);
  float patchy=smoothstep(.24,.60,fcN(P*2.2+2.0))*smoothstep(.72,1.02,q.y)*(1.0-head);
  coat=mix(vec3(.185,.205,.240),vec3(.47,.50,.545),smoothstep(.62,1.55,q.y));
  coat=mix(coat,vec3(.60,.62,.655),max(head*.7,rump*top*.35));
  coat=mix(coat,vec3(.215,.235,.275),smoothstep(.38,.74,dp)*patchy*.80);
  coat=mix(coat,vec3(.70,.725,.76),(1.0-smoothstep(.14,.42,dp))*patchy*.80);
  coat=mix(coat,vec3(.060,.066,.080),points*.86);
  vec2 g=fcStar(P,58.0,.30,.05,.11,px);
  float glint=g.x*pow(max(0.0,sin(g.y*37.0+uTime*.35+dot(normalize(vViewPosition),vec3(13.0,19.0,7.0)))),8.0)*smoothstep(.8,1.3,q.y);
  coat+=vec3(.42)*glint;
  glow=vec3(.62,.74,1.0)*(glint*.60+fres*.030);`},
 /* Wet slate and sea-green: light refracted through shallow water moves over the flanks. */
 tide:{gain:.42,rough:.30,metal:.07,sheen:['#8fe6dc',.13],skin:'#0b1a1f',eye:'#5fa8a4',hair:[.40,1.08,.030],paint:`
  coat=mix(vec3(.010,.040,.055),vec3(.050,.170,.185),smoothstep(.50,1.52,q.y));
  coat=mix(coat,vec3(.120,.290,.280),smoothstep(.50,.78,fcF(P*2.4+3.0))*top*.55);
  vec3 w=P*vec3(11.0,9.0,11.0)+fcN(P*7.0)*.8;
  float n1=fcN(w+vec3(uTime*.16,0.0,uTime*.10)),n2=fcN(w*1.45+vec3(-uTime*.13,2.0,uTime*.12));
  float net=pow(1.0-abs(n1-n2)*1.55,9.0)*smoothstep(.38,.70,fcN(P*2.6+uTime*.04))*smoothstep(.72,1.10,q.y)*(1.0-head*.8);
  coat+=vec3(.13,.34,.31)*net*.16;
  glow=vec3(.18,.74,.66)*net*.034;
  float foam=smoothstep(.56,.68,fcF(vec3(P.x*19.0,P.y*17.0-uTime*.06,P.z*19.0)))*(1.0-smoothstep(.12,.42,q.y));
  coat=mix(coat,vec3(.62,.76,.75),foam*.60);`},
 /* An Akhal-Teke's living gold. */
 glimmer:{gain:.42,rough:.34,metal:.34,sheen:['#fff0b8',.21],skin:'#33231a',eye:'#a8742c',hair:[.55,1.10,.020],paint:`
  coat=mix(vec3(.30,.145,.034),vec3(.62,.375,.110),smoothstep(.55,1.55,q.y));
  coat=mix(coat,vec3(.76,.53,.22),pow(ndv,2.0)*.30);
  coat=mix(coat,vec3(.115,.055,.020),points*.70);
  vec2 g=fcStar(P,72.0,.32,.05,.10,px);
  float glint=g.x*pow(max(0.0,sin(g.y*51.0+dot(normalize(vViewPosition),vec3(21.0,17.0,13.0)))),7.0);
  coat+=vec3(.70,.55,.28)*glint;
  glow=vec3(1.0,.80,.40)*glint*.50;`},
 /* Forest shade: moss on dark bark, and a briar that climbs the shoulder and haunch. */
 thorn:{gain:.42,rough:.62,metal:0,sheen:['#b9d27a',.11],skin:'#141309',eye:'#8a9a3c',hair:[.36,1.06,.022],paint:`
  coat=mix(vec3(.026,.030,.015),vec3(.090,.108,.044),smoothstep(.45,1.5,q.y));
  float moss=smoothstep(.45,.70,fcF(P*vec3(5.0,6.0,5.0)));
  coat=mix(coat,vec3(.130,.170,.052),moss*top*.65);
  float bark=fcF(vec3(P.x*30.0,P.y*7.0,P.z*30.0));
  coat=mix(coat,vec3(.040,.027,.016),smoothstep(.40,.62,bark)*points*.75);
  float fern=smoothstep(.50,.62,fcF(vec3(P.x*34.0,P.y*15.0,P.z*34.0)+fcN(P*16.0)*2.4))*smoothstep(.40,.62,fcN(P*3.1+8.0))*smoothstep(.62,.95,q.y)*(1.0-head);
  coat=mix(coat,vec3(.210,.260,.080),fern*.55);
  vec2 bud=fcStar(P,30.0,.24,.06,.13,px);
  glow=vec3(.50,.86,.24)*bud.x*smoothstep(.40,.62,fcN(P*3.1+8.0))*smoothstep(.75,1.1,q.y)*(.22+.16*sin(uTime*.8+bud.y*40.0));`},
 /* Fog at dusk. */
 gloom:{gain:.60,rough:.60,metal:0,sheen:['#8f7cc0',.14],skin:'#0d0b11',eye:'#7f6ab0',hair:[.40,1.0,.030],paint:`
  coat=mix(vec3(.020,.016,.030),vec3(.066,.056,.092),smoothstep(.5,1.55,q.y));
  float fog=fcF(P*vec3(2.6,4.2,2.2)+vec3(uTime*.045,uTime*.02,-uTime*.035));
  coat=mix(coat,vec3(.150,.135,.190),smoothstep(.45,.78,fog)*.55*smoothstep(.35,.9,q.y));
  coat=mix(coat,vec3(.010,.009,.014),points*.70);
  glow=vec3(.22,.14,.42)*smoothstep(.58,.86,fog)*.050;`},
 /* A rose-cream mare with drifts of fallen petals over the quarters. */
 petal:{gain:.60,rough:.52,metal:.02,sheen:['#ffe2ec',.17],skin:'#6d4348',eye:'#9a6a58',hair:[.62,1.06,.014],paint:`
  coat=mix(vec3(.42,.235,.255),vec3(.70,.50,.485),smoothstep(.55,1.5,q.y));
  coat=mix(coat,vec3(.34,.135,.175),points*.55);
  float drift=smoothstep(.38,.66,fcN(P*2.4+1.0))*smoothstep(.95,1.35,q.y)*(1.0-head);
  vec2 a=fcStar(P*vec3(1.0,1.45,1.0),17.0,.62,.17,.30,px),b=fcStar(P*vec3(1.35,1.0,1.0)+2.3,25.0,.55,.16,.28,px);
  float pet=max(smoothstep(.15,.45,a.x),smoothstep(.15,.45,b.x)*.8)*drift;
  coat=mix(coat,mix(vec3(.66,.235,.330),vec3(.86,.62,.65),a.y),pet*.62);
  glow=vec3(1.0,.52,.62)*pet*.014;`},
 /* Red gold, and the back holds the sun. */
 solar:{gain:.42,rough:.42,metal:.14,sheen:['#ffd890',.18],skin:'#2a1710',eye:'#b8782a',hair:[.60,1.12,.045],paint:`
  coat=mix(vec3(.175,.056,.012),vec3(.52,.225,.045),smoothstep(.55,1.45,q.y));
  coat=mix(coat,vec3(.72,.42,.115),smoothstep(1.28,1.66,q.y)*.72);
  coat=mix(coat,vec3(.070,.024,.010),points*.75);
  float ray=pow(.5+.5*sin(P.z*7.0+fcN(P*3.0)*4.0-uTime*.30),7.0)*smoothstep(1.20,1.60,q.y)*(1.0-head);
  coat+=vec3(.30,.18,.05)*ray*.35;
  glow=vec3(1.0,.52,.12)*(ray*.070+smoothstep(1.42,1.70,q.y)*.030);`},
 /* Mother of pearl: white first, and the colours only slide through the highlights. */
 opal:{gain:.70,rough:.30,metal:.04,sheen:['#f4ecff',.18],skin:'#5c5260',eye:'#8a7f9c',hair:[.66,1.06,.014],paint:`
  coat=mix(vec3(.44,.42,.50),vec3(.70,.685,.72),smoothstep(.45,1.5,q.y));
  float slide=fcF(P*vec3(2.3,2.9,2.0))*1.3+ndv*1.05+uTime*.018;
  vec3 film=fcFilm(slide);
  float amount=.13+.30*pow(1.0-ndv,1.3);
  coat*=mix(vec3(1.0),.66+.66*film,amount);
  glow=film*pow(1.0-ndv,2.4)*.050;`},
 /* A dusk-dark coat with a few slow fireflies wandering through it. */
 firefly:{gain:.50,rough:.55,metal:0,sheen:['#a8b890',.12],skin:'#0f1410',eye:'#b09a40',hair:[.44,1.05,.024],paint:`
  coat=mix(vec3(.022,.034,.022),vec3(.082,.108,.066),smoothstep(.5,1.5,q.y));
  coat=mix(coat,vec3(.120,.135,.072),smoothstep(.45,.75,fcF(P*vec3(3.0,4.0,2.4)))*top*.5);
  coat=mix(coat,vec3(.010,.013,.010),points*.75);
  vec3 wander=P+.035*vec3(sin(uTime*.31+P.z*4.0),sin(uTime*.43+P.x*5.0),cos(uTime*.27+P.y*4.0));
  vec2 a=fcStar(wander,9.0,.42,.050,.085,px),h=fcStar(wander,9.0,.42,.26,.30,px);
  float blink=smoothstep(.15,.95,.5+.5*sin(uTime*(.55+a.y*.7)+a.y*50.0));
  float where=smoothstep(.45,.85,q.y);
  coat+=vec3(.55,.42,.12)*a.x*blink*where*.5;
  glow=(vec3(1.0,.76,.26)*a.x*.95+vec3(.80,.62,.16)*h.x*h.x*.085)*blink*where;`},
 /* First light: rose at the feet, apricot on the barrel, gold along the crest and back. */
 dawn:{gain:.48,rough:.46,metal:.06,sheen:['#ffe2b8',.17],skin:'#4a2c2a',eye:'#a06a38',hair:[.62,1.08,.020],paint:`
  float g=q.y+(fcF(P*2.6)-.5)*.30;
  coat=mix(vec3(.245,.095,.115),vec3(.52,.250,.175),smoothstep(.35,1.10,g));
  coat=mix(coat,vec3(.74,.505,.255),smoothstep(1.10,1.62,g)*.90);
  coat=mix(coat,vec3(.66,.42,.30),head*.4);
  float ray=pow(.5+.5*sin(P.z*4.2+P.y*2.0-uTime*.22),10.0)*trunk;
  coat+=vec3(.20,.13,.06)*ray*.4;
  glow=vec3(1.0,.58,.28)*(ray*.045+smoothstep(1.40,1.68,q.y)*.022);`},
 /* Sea-worn glass: jade under a satin bloom, pale where the tide has polished it. */
 seaglass:{gain:.50,rough:.36,metal:.05,sheen:['#c8f0de',.20],skin:'#1c2a28',eye:'#7fae98',hair:[.55,1.06,.012],paint:`
  coat=mix(vec3(.050,.150,.140),vec3(.215,.400,.345),smoothstep(.50,1.50,q.y));
  float worn=smoothstep(.40,.68,fcF(P*vec3(4.0,5.0,3.4)+2.0));
  coat=mix(coat,vec3(.430,.600,.520),worn*trunk*.45);
  float dp=fcDap(P+.02*fcN(P*9.0),15.0);
  coat*=1.0-.22*smoothstep(.40,.76,dp)*trunk*smoothstep(.3,.6,fcN(P*2.8));
  coat=mix(coat,vec3(.022,.066,.066),points*.70);
  float foam=smoothstep(.55,.67,fcF(P*vec3(20.0,16.0,20.0)))*(1.0-smoothstep(.12,.40,q.y));
  coat=mix(coat,vec3(.66,.78,.72),foam*.55);
  glow=vec3(.42,.86,.70)*fres*.030;`},
 /* Plum velvet with a constellation worked into it in gold thread. */
 starweave:{gain:.46,rough:.48,metal:.03,sheen:['#c9a2c8',.16],skin:'#120d16',eye:'#a8783a',hair:[.60,1.06,.012],paint:`
  coat=mix(vec3(.016,.010,.022),vec3(.062,.036,.072),smoothstep(.55,1.5,q.y));
  float sash=q.y-1.24-.16*sin(q.z*3.6+.6)-.10*(fcN(P*2.2)-.5);
  float drift=exp(-pow(sash/.17,2.0))*smoothstep(.70,1.0,q.y);
  vec2 a=fcStar(P,15.0,.48,.030,.105,px),b=fcStar(P+3.1,36.0,.70,.06,.13,px);
  float tw=.74+.26*sin(uTime*(.6+a.y)+a.y*40.0);
  float gold=a.x*tw*(.35+.65*drift)+b.x*(.10+.75*drift)*.6;
  coat=mix(coat,coat*vec3(1.6,1.25,1.2)+vec3(.030,.016,.010),drift*.6);
  coat+=vec3(.62,.38,.15)*gold*.9;
  glow=vec3(1.0,.62,.24)*gold*.34;`},
 /* Unicorn and Pegasus: an ordinary white horse seen on a very good day. White hair over grey skin,
    a little warmth on the barrel, cool shade underneath, and pearl only at a glancing angle. */
 pearl:{gain:.80,rough:.46,metal:.02,sheen:['#fbf4ff',.18],skin:'#4a4348',hair:[.70,1.05,.010],paint:`
  coat=mix(vec3(.50,.50,.535),vec3(.755,.74,.725),smoothstep(.40,1.35,q.y));
  float dp=fcDap(P+.02*fcN(P*8.0),17.0);
  coat*=1.0-.10*smoothstep(.40,.78,dp)*trunk*smoothstep(.30,.60,fcN(P*2.4));
  coat=mix(coat,vec3(.36,.345,.355),(1.0-smoothstep(.16,.62,q.y))*.34);
  coat=mix(coat,coat*vec3(.80,.77,.79),muzzle*.55);
  coat*=mix(vec3(1.0),uFcTint,.55);
  float turn=pow(1.0-ndv,1.7);
  coat*=mix(vec3(1.0),.80+.42*fcFilm(ndv*.9+q.y*.35+q.z*.12),turn*.34);
  glow=vec3(.78,.74,.92)*fres*.026;`},
};

// The coats of single horses stand beside the themes as 'theme/horse'.
for(const [key,paint] of Object.entries(OWN_COATS))FANTASY_PAINT[paint.of+'/'+key]=paint;
/** The name of the paint this horse wears: his own, while he wears the element his breed was born with, or that of the theme. */
export function paintName(theme,key){return key&&OWN_COATS[key]?.of===theme?theme+'/'+key:theme;}
export function fantasyPaint(type){return FANTASY_PAINT[type]||null;}

const HEAD=`uniform vec3 uFcSkin,uFcTint;uniform float uTime,uGlow,uFcScale,uFcGain;
`;
/** Replace the coat of one actor's material. `material` already is a private clone; `base` supplies the
 *  hair fibre and anatomy treatment that must keep running underneath. */
export function paintFantasyCoat(THREE,material,base,type,{withers=1.6,tint,time={value:0},after=''}={}){
 const P=FANTASY_PAINT[type];if(!P)return null;
 const previous=base.onBeforeCompile,previousKey=base.customProgramCacheKey.call(base);
 const color=(v,d)=>({value:new THREE.Color(v||d)});
 const uniforms={uFcSkin:color(P.skin,'#222'),uFcTint:color(tint,'#fff'),uTime:time,uGlow:{value:1},uFcScale:{value:1.6/Math.max(.4,withers)},uFcGain:{value:P.gain||.5},...(P.page?{uFcPage:{value:new THREE.Vector3()}}:{})};
 material.color.set(0xffffff);material.roughness=P.rough;material.metalness=P.metal||0;
 if(material.isMeshPhysicalMaterial){material.sheen=P.sheen[1];material.sheenColor.set(P.sheen[0]);material.sheenRoughness=.42;material.envMapIntensity=Math.max(material.envMapIntensity||0,.85);}
 material.userData.fantasyPaint=type;material.userData.fantasyUniforms=uniforms;
 material.onBeforeCompile=function(shader,renderer){
  previous?.call(this,shader,renderer);Object.assign(shader.uniforms,uniforms);
  let head=HEAD+(P.page?'uniform vec3 uFcPage;\n':'')+FANTASY_PAINT_GLSL+(P.of?OWN_COAT_GLSL:'')+(P.more||'');
  if(!/varying vec3 ncCoatRest;/.test(shader.fragmentShader)){
   // An older or simplified body without the rest attribute: its bind pose is the same standing horse.
   shader.vertexShader='varying vec3 ncCoatRest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nncCoatRest=position;');
   head='varying vec3 ncCoatRest;\n'+head;
  }
  shader.fragmentShader=head+shader.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
 vec3 fcGlow=vec3(0.0);
 {${PRELUDE}${P.paint}${FINISH}${after}
  fcGlow=glow*uGlow;}`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=fcGlow;');
 };
 material.customProgramCacheKey=()=>material.name+'|'+previousKey+'|fantasy-paint-1|'+type+(after?'|after':'');
 material.needsUpdate=true;return material;
}

/** Mane and tail: dark at the root, brighter to the tip, with a breath of the theme's light at the very
 *  end. The tint stays in material.color, so saved dyes still replace it. */
export function dressFantasyHair(THREE,material,{type,box}={}){
 const P=FANTASY_PAINT[type]||FANTASY_PAINT.pearl,[root,tip,light]=P.hair;
 const size=box.getSize(new THREE.Vector3());
 const uniforms={fhMin:{value:box.min.clone()},fhSize:{value:size},fhTone:{value:new THREE.Vector3(root,tip,light)}};
 const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey.call(material);
 material.onBeforeCompile=function(shader,renderer){
  previous?.call(this,shader,renderer);Object.assign(shader.uniforms,uniforms);
  shader.vertexShader='varying vec3 fhPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfhPosition=position;');
  shader.fragmentShader='uniform vec3 fhMin,fhSize,fhTone;varying vec3 fhPosition;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
 vec3 fhRel=(fhPosition-fhMin)/max(fhSize,vec3(.0001));
 float fhTail=1.0-smoothstep(.16,.36,fhRel.z);
 float fhTip=mix(clamp((.97-fhRel.y)*2.6+abs(fhRel.x-.5)*1.1,0.0,1.0),1.0-smoothstep(.13,.69,fhRel.y),fhTail);
 fhTip=smoothstep(0.0,1.0,fhTip);
 diffuseColor.rgb*=mix(fhTone.x,fhTone.y,fhTip);`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*fhTone.z*(.15+.85*fhTip*fhTip);');
 };
 material.customProgramCacheKey=()=>previousKey+'|fantasy-hair-1';
 material.needsUpdate=true;
 return ()=>{material.onBeforeCompile=previous;material.customProgramCacheKey=()=>previousKey;material.needsUpdate=true;};
}
