/* Magic coats that belong to one horse alone.
 *
 * A theme (fantasy-coat-paint.js) is an element: fire, ice, moonlight. Several breeds share one, and with the same paint
 * they were the same horse under different names. Here each of them has a picture of its own that comes out of its name.
 * The theme stays what it was for everything else: wings, stardust, the dragon it can hatch, what a foal inherits. A foal
 * of another breed that only inherits the element wears the plain paint of the theme.
 *
 * Written like the paints of the themes:  P  metres on the standing horse,  q  the same on a horse of 1.6 m (y up, z to the
 * nose),  D  the sculpted detail,  px  the size of a screen pixel; colours are linear. `of`: the theme it stands for;
 * `legs`: the colour of the long hair over the hooves; `strands`: roots and points of mane and tail, and their own light. */

import {MONTH_COATS} from './month-coats.js?v=1';

export const OWN_COAT_GLSL=`
/* three random numbers for the price of one, and a noise that gives three at once: to bend a place without asking three times */
vec3 fcH3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec3 fcV(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(fcH3(i),fcH3(i+vec3(1,0,0)),f.x),mix(fcH3(i+vec3(0,1,0)),fcH3(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(fcH3(i+vec3(0,0,1)),fcH3(i+vec3(1,0,1)),f.x),mix(fcH3(i+vec3(0,1,1)),fcH3(i+vec3(1,1,1)),f.x),f.y),f.z);}
/* x: how far it is to the nearest of the scattered stones; y: how far to the seam between two of them, 0 on it */
vec2 fcStone(vec3 p,float n){vec3 g=p*n,b=floor(g-.5);float a=9.0,c2=9.0;
 for(int i=0;i<8;i++){vec3 c=b+vec3(float(i&1),float((i>>1)&1),float((i>>2)&1)),o=c+.22+.56*fcH3(c)-g;
  float d=dot(o,o);if(d<a){c2=a;a=d;}else c2=min(c2,d);}
 a=sqrt(a);return vec2(a,sqrt(c2)-a);}
/* pieces that fit together like those of a broken bowl: x how far to the middle of the piece, y how far to its seam along the skin (metres), z the
   piece's own number. N is the way the skin faces: where a seam runs almost along the skin it would else be a hand wide. */
vec3 fcShard(vec3 p,float n,vec3 N){vec3 g=p*n,b=floor(g-.5),mine=b,o1=vec3(9.0),o2=o1;float a=99.0,c2=99.0;
 for(int i=0;i<8;i++){vec3 c=b+vec3(float(i&1),float((i>>1)&1),float((i>>2)&1)),o=c+.22+.56*fcH3(c)-g;
  float d=dot(o,o);if(d<a){c2=a;o2=o1;a=d;o1=o;mine=c;}else if(d<c2){c2=d;o2=o;}}
 a=sqrt(a);c2=sqrt(c2);vec3 way=o1/a-o2/c2;way-=N*dot(N,way);
 return vec3(a,(c2-a)/n/max(length(way),.30),fcH(mine+7.7));}
/* the way the skin faces, on the standing horse */
vec3 fcFace(vec3 p){vec3 n=cross(dFdx(p)*1000.0,dFdy(p)*1000.0);return n/max(length(n),.000001);}
/* the scales of a fish, each one lying over the next towards the tail: 1 in the middle of a scale, 0 at its rim */
float fcScale(vec2 p){float k=floor(p.x*2.0+1.16);
 for(int i=0;i<3;i++){float r=k-float(i);vec2 o=vec2(p.x-r*.5,fract(p.y+.5*mod(r,2.0))-.5);float d=length(o)/.58;if(d<1.0)return 1.0-d;}
 return 0.0;}
/* a line of a given half width that stays a line from afar: it fades instead of breaking up */
float fcLine(float d,float w,float soft){return (1.0-smoothstep(w,w+soft,d))*min(1.0,w*2.2/(w+soft));}
/* five-petalled flowers strewn over his side: x petals, y the yellow heart, z the flower's own number */
vec3 fcBloom(vec2 p,float n,float density,float size,float px){
 vec2 g=p*n,c=floor(g),f=g-c;float r=fcH(vec3(c,3.7));if(r>density)return vec3(0.0,0.0,r);
 vec2 o=.34+.32*vec2(fcH(vec3(c,11.3)),fcH(vec3(c,27.1)));vec2 d=f-o;
 float s=size*(.62+.38*fcH(vec3(c,41.7))),a=atan(d.y,d.x)+6.28*fcH(vec3(c,55.1)),l=length(d)/s,e=px*n/s*.8+.05;
 float edge=.60+.40*pow(abs(cos(a*2.5)),.62);
 return vec3(1.0-smoothstep(edge-e,edge+e,l),1.0-smoothstep(.20-e*.5,.20+e*.5,l),fcH(vec3(c,71.9)));}
/* his skin rolled out: a picture laid on it is not drawn long over chest, croup and back */
vec2 fcSkin(vec3 p){float x=abs(p.x);return vec2(p.z-.85*x*(smoothstep(-.95,.95,p.z)*2.0-1.0)+step(0.0,p.x)*3.7,p.y-.85*x);}
/* long pointed strokes, one in each cell of a grid that is laid along it (x along the stroke, y across it): 1 on the stroke */
float fcSpear(vec2 at,vec2 cell,float density,float wide,float px){
 vec2 g=at/cell;float row=floor(g.y);g.x+=fcH(vec3(row,8.0,3.0))*7.0;float col=floor(g.x);vec2 f=vec2(g.x-col,g.y-row);float r=fcH(vec3(col,row,5.7));if(r>density)return 0.0;
 float from=.04+.22*fcH(vec3(col,row,21.0)),to=.72+.25*fcH(vec3(col,row,33.0)),u=clamp((f.x-from)/(to-from),0.0,1.0);
 float lies=.34+.32*fcH(vec3(col,row,47.0)),w=wide*(.45+.55*fcH(vec3(col,row,59.0)))*smoothstep(0.0,.16,u)*pow(1.0-u,.75),e=px/cell.y+.03;
 return (1.0-smoothstep(w-e,w+e,abs(f.y-lies)))*smoothstep(0.0,.06,w);}

/* six-armed flakes of snow, one in each cell of a grid: 1 on the ice, 0 beside it */
float fcFlake(vec2 p,float n,float density,float px){
 vec2 g=p*n,c=floor(g),f=g-c;if(fcH(vec3(c,6.1))>density)return 0.0;
 vec2 d=f-(.36+.28*vec2(fcH(vec3(c,14.3)),fcH(vec3(c,31.9))));float s=.20+.14*fcH(vec3(c,47.3)),r=length(d)/s,a=atan(d.y,d.x)+6.28*fcH(vec3(c,58.7)),e=px*n/s*.9;if(r>1.1)return 0.0;
 a=abs(mod(a,1.0472)-.5236);vec2 k=vec2(cos(a),sin(a))*r;float barb=fcH(vec3(c,71.1))*.16;
 float arm=1.0-smoothstep(.045,.045+e+.03,k.y),one=1.0-smoothstep(.030,.030+e+.03,abs(k.y-(k.x-.42-barb)*.85)),two=1.0-smoothstep(.026,.026+e+.03,abs(k.y-(k.x-.68)*.85));
 float in1=step(k.y,.26)*step(.40+barb,k.x),in2=step(k.y,.17)*step(.66,k.x),core=1.0-smoothstep(.16,.16+e+.04,r);
 return max(max(arm*(1.0-smoothstep(.92,1.0+e,r)),core),max(one*in1,two*in2))*min(1.0,.10/max(e,.0001));}
/* moons of every phase, each cut out of a ball so that it stays round wherever the skin turns, and a second ball is its shadow:
   x the lit part, y the dark part, z the shine around it, w the seas on it */
vec4 fcMoon(vec3 p,float n,float density,float px){vec3 g=p*n,b=floor(g-.5);vec4 m=vec4(0.0);
 for(int i=0;i<8;i++){vec3 c=b+vec3(float(i&1),float((i>>1)&1),float((i>>2)&1)),h=fcH3(c+2.0);if(fcH(c+31.0)>density)continue;
  vec3 at=g-(c+.24+.52*h);float size=.30+.17*fcH(c+9.0),d=length(at)/size;if(d>1.9)continue;
  float e=px*n/size*1.1+.05,k=fcH(c+17.0),tip=.5+.9*(h.x-.5),off=.32+1.35*abs(k*2.0-1.0);vec3 way=vec3(0.0,sin(tip),cos(tip)*(k<.5?1.0:-1.0));
  float disc=1.0-smoothstep(1.0-e,1.0+e,d),shade=k>.90?0.0:1.0-smoothstep(1.0-e*1.5,1.0+e*1.5,length(at+way*off*size)/size),lit=disc*(1.0-shade);
  if(lit>m.x){m.x=lit;m.w=fcN(at/size*2.4+c);}m.y=max(m.y,disc*shade);m.z=max(m.z,(1.0-disc)*exp(-pow((d-1.0)*2.9,2.0))*(1.0-.6*shade));}
 return m;}
/* fallen leaves: x the leaf, y its rib, z its own number */
vec3 fcLeaf(vec2 p,float n,float density,float px){
 vec2 g=p*n,c=floor(g),f=g-c;float r=fcH(vec3(c,2.9));if(r>density)return vec3(0.0,0.0,r);
 vec2 d=f-(.38+.24*vec2(fcH(vec3(c,17.7)),fcH(vec3(c,29.3))));float s=.26+.13*fcH(vec3(c,43.1)),a=6.28*fcH(vec3(c,61.3)),e=px*n/s*.8+.03;
 vec2 k=vec2(cos(a)*d.x+sin(a)*d.y,cos(a)*d.y-sin(a)*d.x)/s;k.y+=.16*k.x*k.x-.05;if(abs(k.x)>1.2)return vec3(0.0,0.0,r);
 float u=clamp(k.x*.5+.5,0.0,1.0),teeth=.035*abs(fract(u*9.0)-.5)*2.0,w=.46*pow(sin(3.1416*pow(u,.80)),.86)-teeth;
 float leaf=1.0-smoothstep(w-e,w+e,abs(k.y)),stalk=(1.0-smoothstep(.022,.022+e,abs(k.y)))*step(-1.18,k.x)*step(k.x,-.88);
 float rib=(1.0-smoothstep(.014,.014+e,abs(k.y)))+.55*(1.0-smoothstep(.05,.05+e*3.0,abs(fract((u-abs(k.y)*.55)*7.0)-.5)));
 return vec3(max(leaf*step(abs(k.x),1.0),stalk),clamp(rib,0.0,1.0)*leaf,fcH(vec3(c,83.9)));}
`;

export const OWN_COATS={
 /* The first spears of sun over the desert: red copper, and light of leaf gold that streams back over him from the chest. */
 sunspear:{of:'fire',gain:.50,rough:.34,metal:.30,sheen:['#ffd08a',.20],skin:'#24120c',eye:'#d08a2c',hair:[.60,1.12,.05],legs:[.030,.014,.008],strands:{root:[.34,.125,.020],tip:[1.0,.62,.17],glow:.05},paint:`
  coat=mix(vec3(.170,.034,.010),vec3(.43,.110,.023),smoothstep(.62,1.50,q.y));
  coat=mix(coat,vec3(.62,.215,.045),smoothstep(.42,.72,fcF(P*vec3(1.8,3.2,1.5)))*trunk*.40);
  coat=mix(coat,vec3(.028,.012,.007),points*.90);
  float fall=q.y+.34*(q.z-.40)*(q.z-.40)*step(q.z,.40)*.55-.62*max(q.z-.40,0.0)+.020*(fcN(P*5.0)-.5);
  vec2 at=vec2(-q.z+.10*fcN(P*2.0),fall);
  float g=max(fcSpear(at,vec2(.52,.066),.66,.30,px),fcSpear(at+vec2(.21,.033),vec2(.36,.043),.55,.24,px)*.85);
  float side=smoothstep(.72,.98,q.y)*(1.0-points)*(1.0-head)*(.45+.55*smoothstep(-.75,.10,q.z));
  float gold=g*side;
  coat=mix(coat,vec3(1.0,.60,.170)*(.70+.45*fcN(P*vec3(70.0,34.0,30.0))),gold*.90);
  coat=mix(coat,vec3(.84,.43,.095),smoothstep(1.40,1.68,q.y)*(1.0-head)*.55);
  coat=mix(coat,vec3(.70,.32,.075),head*(1.0-muzzle)*.35);
  glow=vec3(1.0,.50,.12)*gold*(.050+.035*sin(uTime*.7+q.z*5.0));`},

 /* Ash over live coals. He is grey as a cold hearth until the light of the seams comes through. */
 cinderlark:{of:'fire',gain:.56,rough:.70,metal:0,sheen:['#ffb48a',.10],skin:'#17120f',eye:'#e0702a',hair:[.4,1.1,.06],legs:[.030,.027,.026],strands:{root:[.075,.062,.058],tip:[.95,.36,.10],glow:.11},paint:`
  float ash=fcF(P*vec3(4.2,5.4,3.6)+3.0),low=1.0-smoothstep(.55,1.35,q.y);
  coat=mix(vec3(.060,.055,.054),vec3(.190,.180,.174),smoothstep(.55,1.55,q.y));
  coat=mix(coat,vec3(.43,.415,.40),smoothstep(.44,.70,ash)*smoothstep(.62,1.10,q.y)*.78);
  coat=mix(coat,vec3(.022,.019,.018),points*.86);
  float open=smoothstep(.50-.16*low,.70-.12*low,fcN(P*3.1+vec3(0.0,0.0,uTime*.03))*.66+fcN(P*7.4+9.0)*.34)*(1.0-head*.9)*smoothstep(.10,.30,q.y);
  if(open>.001){
   vec3 w=P*vec3(1.0,.78,1.0)+.075*(fcV(P*7.0)-.5)+.020*fcV(P*24.0);
   float d=fcStone(w,6.4).y,thin=.006+.030*open*fcN(P*9.0+2.0);
   float seam=fcLine(d,thin,.018+px*7.0)*smoothstep(.04,.34,open),warm=(1.0-smoothstep(.0,.26,d))*open;
   float breath=.70+.30*sin(uTime*.9+P.z*3.0+P.y*2.0);
   coat=mix(coat,vec3(.032,.020,.016),warm*.60);
   coat+=vec3(.62,.140,.020)*seam*.50;
   glow=vec3(1.0,.24,.030)*(seam*.66+warm*warm*.045)*breath;}`},

 /* Fired clay: a black glaze with a breath of copper where the flame touched it, its cracks filled with gold. */
 kilnfriesian:{of:'fire',gain:.62,rough:.24,metal:.10,sheen:['#ff9a5a',.10],skin:'#0b0808',eye:'#d8772a',hair:[.3,1.1,.05],legs:[.012,.009,.009],strands:{root:[.050,.016,.009],tip:[.92,.30,.055],glow:.06},paint:`
  float flame=smoothstep(.40,.72,fcN(P*vec3(2.4,1.7,2.1)+1.0)*.64+fcN(P*vec3(5.3,3.8,4.6)+8.0)*.36);
  coat=mix(vec3(.010,.009,.011),vec3(.021,.017,.018),smoothstep(.6,1.55,q.y));
  coat=mix(coat,vec3(.150,.034,.012),flame*(1.0-smoothstep(.95,1.50,q.y))*smoothstep(.40,.80,q.y)*.62);
  coat=mix(coat,vec3(.012,.036,.046),flame*smoothstep(1.15,1.60,q.y)*.55);
  float where=(1.0-head*.95)*smoothstep(.40,.72,q.y)*smoothstep(.30,.42,fcN(P*1.9+6.0)),vein=0.0;
  if(px<.006&&q.y>.40){float d2=fcStone(P,19.0).y,close=1.0-smoothstep(.0015,.006,px);
   coat*=1.0-.34*fcLine(d2,.030,.060+px*19.0)*close;coat+=vec3(.040,.018,.008)*fcLine(d2,.018,.040+px*19.0)*trunk*close*.55;}
  if(where>.001){vec3 w=P*vec3(.8,.85,1.0)+.150*(fcV(P*4.2)-.5)+.028*fcV(P*19.0);
   vein=fcLine(fcStone(w,3.3).y,.004+.015*fcN(P*7.0+4.0),.008+px*3.4)*where;}
  coat=mix(coat,vec3(1.05,.60,.165),vein*.94);
  glow=vec3(1.0,.42,.09)*vein*(.080+.045*sin(uTime*.8+P.z*4.0));`},

 /* A river of ice: fresh snow along his back, and the deeper you look the bluer he gets. */
 glacier:{of:'ice',gain:.62,rough:.36,metal:.03,sheen:['#dff4ff',.18],skin:'#2c4658',eye:'#7fc4e4',hair:[.6,1.1,.02],legs:[.46,.58,.65],strands:{root:[.36,.55,.66],tip:[.90,.97,1.0],glow:.018},paint:`
  float h=q.y+.085*(fcN(P*vec3(3.4,2.2,3.4))-.5)*2.0+.030*(fcN(P*vec3(15.0,2.0,15.0))-.5);
  float snow=smoothstep(1.235,1.330,h+.050*(fcN(P*21.0)-.5)+.050*(fcN(P*vec3(9.0,3.0,9.0))-.5));
  if(snow<1.0){
   coat=mix(vec3(.022,.078,.122),vec3(.070,.205,.285),smoothstep(.08,.72,h));
   coat=mix(coat,vec3(.330,.520,.610),smoothstep(.70,1.20,h));
   float layer=fcN(vec3(P.x*1.6,h*30.0,P.z*1.6))*.6+fcN(vec3(P.x*2.6,h*74.0,P.z*2.6))*.4,band=fcN(vec3(P.x*.8,h*8.0+3.0,P.z*.8));
   coat*=1.0+(.70*(layer-.5)+.50*(band-.5))*(1.0-smoothstep(1.10,1.34,h));
   float cell=fcStone(P*vec3(1.0,.46,1.0)+.060*(fcV(P*5.0)-.5),6.5).y,deep=smoothstep(.30,.62,fcN(P*2.3+3.0));
   float rift=fcLine(cell,.012,.018+px*6.0)*(1.0-snow)*smoothstep(.12,.40,q.y)*(.30+.70*deep);
   coat=mix(coat,vec3(.62,.80,.87),rift*.62);
   coat=mix(coat,coat*vec3(.55,.80,.98),(1.0-smoothstep(.0,.30,cell))*deep*.50);
   glow=vec3(.12,.44,.66)*(rift*.045+(1.0-smoothstep(.20,1.15,h))*.010);
   if(q.y<.46){vec3 u=vec3(P.x*30.0,P.y*12.0,P.z*30.0)+fcN(P*13.0)*2.0;float frost=smoothstep(.52,.74,fcN(u)*.62+fcN(u*2.2+7.0)*.38)*(1.0-smoothstep(.10,.46,q.y))*.75;coat=mix(coat,vec3(.80,.88,.92),frost);}}
  coat=mix(coat,vec3(.880,.915,.940),max(snow,head*.70)*(1.0-muzzle*.6));
  vec2 g=fcStar(P,64.0,.30,.05,.10,px);
  float glint=g.x*pow(max(0.0,sin(g.y*43.0+dot(normalize(vViewPosition),vec3(17.0,23.0,11.0)))),6.0);
  coat+=vec3(.45)*glint;
  glow+=vec3(.80,.92,1.0)*glint*.45;`},

 /* He has stood out in the night of the first hard frost: a dark blue roan, white with rime wherever the sky could see him. */
 rimewalker:{of:'ice',gain:.56,rough:.60,metal:0,sheen:['#cfe4f4',.16],skin:'#151d26',eye:'#9ccbe2',hair:[.6,1.1,.02],legs:[.42,.50,.57],strands:{root:[.140,.200,.260],tip:[.84,.92,.97],glow:.010},paint:`
  coat=mix(vec3(.020,.032,.050),vec3(.060,.088,.124),smoothstep(.45,1.45,q.y));
  float hairs=.22;if(px<.0042)hairs=mix(smoothstep(.58,.84,fcN(P*vec3(330.0,96.0,330.0))*.6+fcN(P*vec3(170.0,60.0,170.0))*.4),.22,smoothstep(.0011,.0042,px));
  coat=mix(coat,vec3(.25,.32,.39),hairs*.5);
  float sky=smoothstep(1.04,1.62,q.y+.22*(fcN(P*3.4)-.5)*2.0),low=1.0-smoothstep(.16,.54,q.y),rime=0.0;
  if(sky+low+head>.001){
   vec3 u=vec3(P.x*34.0,P.y*17.0,P.z*34.0)+fcN(P*17.0)*2.2;
   float fern=fcF(u)*.72+fcN(u*2.6+5.0)*.28;
   rime=smoothstep(.72-.50*sky,.92-.42*sky,fern)*smoothstep(.02,.34,sky);
   rime=max(rime,smoothstep(.42,.64,fern)*low*.90);
   rime=max(rime,smoothstep(.46,.70,fern)*head*.62*(1.0-muzzle));}
  coat=mix(coat,vec3(.80,.875,.925),rime*.92);
  vec2 g=fcStar(P,70.0,.30,.05,.10,px);
  float glint=g.x*rime*pow(max(0.0,sin(g.y*43.0+dot(normalize(vViewPosition),vec3(17.0,23.0,11.0)))),6.0);
  coat+=vec3(.5)*glint;
  glow=vec3(.80,.92,1.0)*glint*.55+vec3(.35,.60,.85)*rime*.012;`},

 /* Lanternmare: skin like paper with a small blue flame kept behind it, and motes of its light that wander off. */
 lumen:{of:'moonlit',gain:.66,rough:.50,metal:.02,sheen:['#d8f4ff',.18],skin:'#39485a',eye:'#6fc8ee',hair:[.6,1.1,.05],legs:[.080,.180,.270],strands:{root:[.30,.56,.72],tip:[.72,.95,1.0],glow:.09},paint:`
  coat=mix(vec3(.30,.40,.50),vec3(.66,.72,.775),smoothstep(.45,1.35,q.y));
  coat=mix(coat,vec3(.080,.150,.215),points*.80);
  float r=length(vec3(q.x*.8,(q.y-1.16)*1.15,(q.z-.02)*.62));
  float flame=exp(-r*r*8.0)*(.88+.12*sin(uTime*.6)+.24*(fcN(P*vec3(3.0,2.2,3.0)+vec3(0.0,-uTime*.25,0.0))-.5));
  coat=mix(coat,vec3(.50,.83,.95),flame*.62);
  vec3 up=P-vec3(0.0,uTime*.020,0.0)+.02*vec3(sin(uTime*.4+P.y*6.0),0.0,cos(uTime*.33+P.y*5.0));
  vec2 a=fcStar(up,9.0,.60,.055,.125,px),b=fcStar(up,9.0,.60,.26,.30,px);
  float where=smoothstep(.30,.80,q.y)*(1.0-muzzle),pulse=.66+.34*sin(uTime*(.6+a.y*.7)+a.y*44.0);
  coat=mix(coat,vec3(.36,.80,.98),b.x*where*.30);
  coat+=vec3(.36,.62,.72)*a.x*where*.75;
  glow=vec3(.12,.58,.95)*(flame*.300+(a.x*1.10+b.x*b.x*.20)*where*pulse);`},

 /* A pony that has never seen the sun: dark as wet slate, with a pale nose, and the glow-worms of the cave's roof all over it,
    thick in some places and none in others. */
 cavelight:{of:'moonlit',gain:.60,rough:.56,metal:.02,sheen:['#9fd8e0',.12],skin:'#1b2126',eye:'#6fdcc6',hair:[.5,1.1,.04],legs:[.012,.016,.020],strands:{root:[.060,.110,.115],tip:[.46,.86,.78],glow:.09},paint:`
  float grain=fcF(P*vec3(3.4,4.6,2.9)+5.0);
  coat=mix(vec3(.150,.172,.176),vec3(.040,.054,.066),smoothstep(.62,1.28,q.y+(grain-.5)*.10));
  coat=mix(coat,vec3(.014,.019,.025),points*.88);
  coat*=.74+.52*grain;
  coat=mix(coat,vec3(.010,.014,.019),smoothstep(.030,.010,abs(P.x))*smoothstep(1.20,1.34,q.y)*trunk*.75);
  coat=mix(coat,vec3(.34,.38,.37),muzzle*.72);
  // the roof of the cave on his back: thick along the topline and down the shoulder, thinner to the belly, none on the face
  float way=fcF(P*vec3(1.6,2.6,1.5)+vec3(3.0,1.0,7.0)),thick=smoothstep(.40,.60,way+.26*smoothstep(.72,1.22,q.y)-.10)*smoothstep(.52,1.02,q.y)*(1.0-muzzle)*(1.0-.75*head);
  vec2 a=fcStar(P,13.0,.76,.055,.135,px),b=fcStar(P+4.7,24.0,.58,.060,.145,px),c=fcStar(P+9.1,41.0,.46,.070,.180,px),h=fcStar(P,13.0,.80,.20,.34,px);
  float pulse=.62+.38*sin(uTime*(.45+a.y*.6)+a.y*44.0),lit=(a.x*1.05+b.x*.80+c.x*.42)*thick;
  vec3 worm=mix(vec3(.16,.72,.95),vec3(.30,.95,.62),a.x>.02?a.y:b.y);
  coat+=worm*(lit*.55+h.x*thick*.09)+vec3(.001,.007,.010)*thick;
  glow=worm*(lit*.95+h.x*h.x*thick*.16)*pulse+vec3(.001,.005,.007)*thick;`},

 /* The blue hour: lilac smoke, long thin clouds that still have a little rose on their underside, the new moon on her hip and the
    first star on her brow. No hills, no fire: that is the Dusk Mustang. */
 eventide:{of:'moonlit',gain:.58,rough:.50,metal:.02,sheen:['#c3b4e6',.15],skin:'#231d2b',eye:'#8f86d8',hair:[.45,1.1,.02],legs:[.022,.018,.040],strands:{root:[.050,.042,.100],tip:[.50,.44,.66],glow:.010},paint:`
  vec3 bend=fcV(P*vec3(2.4,3.0,2.0)+3.0)-.5;float y=q.y+.10*bend.x;
  vec3 sky=mix(vec3(.330,.215,.245),vec3(.235,.185,.285),smoothstep(.80,1.04,y));
  sky=mix(sky,vec3(.118,.112,.225),smoothstep(1.02,1.30,y));
  sky=mix(sky,vec3(.036,.041,.105),smoothstep(1.26,1.58,y));
  // long clouds: torn at the ends, thick here and thin there; rose where the light still comes from below
  vec3 lane=vec3(P.x*1.2,P.y*5.2,P.z*2.1)+vec3(0.0,2.1*bend.y+1.1*bend.z,1.1*bend.x);
  float here=fcF(lane*1.35+4.0),under=fcF((lane-vec3(0.0,.42,0.0))*1.35+4.0),wisp=fcF(vec3(P.x*4.0,P.y*22.0,P.z*4.6)+9.0*bend);
  float cloud=smoothstep(.47,.74,here+.16*(wisp-.5))*smoothstep(.70,1.00,q.y)*(1.0-head)*smoothstep(.24,.56,fcN(P*vec3(1.5,2.6,3.6)+17.0));
  float lit=clamp((here-under)*3.0+.10,0.0,1.0)*(1.0-smoothstep(1.06,1.50,q.y));
  coat=mix(sky,mix(vec3(.088,.078,.165),vec3(.62,.300,.290),lit),cloud*.66);
  coat=mix(coat,vec3(.082,.076,.170),head*.80);
  coat=mix(coat,vec3(.017,.014,.032),points*.93);
  coat=mix(coat,vec3(.040,.033,.056),muzzle*.80);
  coat*=.86+.28*fcN(P*vec3(60.0,34.0,34.0));
  // the new moon on her hip, on both sides: white hair, soft at the edge
  float hair=.0050*(fcN(P*vec3(150.0,190.0,190.0))-.5);
  vec2 m=vec2(q.z+.560,q.y-1.235);float ring=length(m)-.074+hair,bite=length(m-vec2(.029,.021))-.066-hair;
  float moon=(1.0-smoothstep(-.004,.004+px,ring))*smoothstep(-.004,.004+px,bite)*smoothstep(.10,.16,abs(q.x));
  // the evening star on her brow, and three or four small ones above her back
  vec2 at=vec2(q.z-1.352,q.y-1.876),st=vec2(q.x,dot(at,vec2(-.49,.87)));
  float four=pow(abs(st.x)/.036+.0001,.62)+pow(abs(st.y)/.056+.0001,.62)+hair*9.0;
  float star=(1.0-smoothstep(.86,1.10+px*30.0,four))*smoothstep(.105,.080,length(at))*smoothstep(-.060,-.035,dot(at,vec2(.87,.49)));
  vec2 a=fcStar(P+2.0,9.0,.34,.050,.095,px);float small=a.x*smoothstep(1.30,1.48,q.y)*(1.0-head);
  coat=mix(coat,vec3(.80,.78,.86)*(.82+.30*fcN(P*vec3(60.0,90.0,90.0))),clamp(moon*.95+star,0.0,1.0));coat+=vec3(.70,.72,1.0)*small*.7;
  glow=vec3(.80,.78,1.0)*(moon*.15+star*(.50+.16*sin(uTime*1.1))+small*(.40+.28*sin(uTime*(.7+a.y)+a.y*40.0)))+vec3(.90,.30,.22)*lit*cloud*.018+vec3(.012,.010,.026)*(1.0-points)*smoothstep(1.62,1.10,q.y);`},

 /* Early morning: row upon row of small clouds, each one gold on the side of the sun, with clear pale sky between them. The sun itself
    stands in his chest, and there is mist about his feet. */
 daystar:{of:'dawn',gain:.70,rough:.46,metal:.05,sheen:['#fff0c8',.19],skin:'#4a3430',eye:'#b8842c',hair:[.65,1.1,.02],legs:[.60,.58,.56],strands:{root:[.74,.47,.210],tip:[1.0,.91,.70],glow:.012},paint:`
  float near=1.0-smoothstep(.0,1.60,length(vec2(q.z-.74,(q.y-1.05)*1.2)));
  vec3 bend=fcV(P*4.2+1.0)-.5,fine=fcV(P*17.0)-.5;
  vec3 clear=mix(vec3(.405,.420,.470),vec3(.70,.55,.42),smoothstep(.12,.80,near));
  clear=mix(clear,vec3(.285,.305,.380),smoothstep(1.34,1.66,q.y)*(1.0-near));
  // small clouds in rows that bend: every one of another size, torn at the edge, packed close on the flank and thin on the back
  vec3 w=P+.075*bend+.016*fine;float cells=fcDap(vec3(w.x*.80,w.y*1.42+w.z*.30,w.z*.92),12.5),bands=.5+.5*sin((w.y+w.z*.32)*21.0+2.0*bend.x);
  float full=.36+.17*bands+.16*(fcN(P*3.1)-.5),cloud=1.0-smoothstep(full-.17,full+.17,cells+.10*(fcN(P*vec3(38.0,46.0,32.0))-.5));
  float field=smoothstep(.26,.58,fcF(P*vec3(1.4,1.9,1.2)+6.0)+.16*near);
  vec3 gold=mix(vec3(.90,.70,.50),vec3(1.0,.76,.40),near);
  coat=mix(clear,gold,clamp(cloud*(.45+.55*field),0.0,1.0));
  coat=mix(coat,vec3(.98,.66,.29),smoothstep(.40,1.0,near)*.70);
  coat=mix(coat,vec3(.93,.74,.48),head*.80);
  coat=mix(coat,vec3(.76,.74,.72),points*.84);
  coat=mix(coat,vec3(.46,.30,.26),muzzle*.62);
  coat*=.90+.20*fcN(P*vec3(64.0,34.0,34.0));
  glow=vec3(1.0,.62,.22)*near*near*.040*(.85+.15*sin(uTime*.8));`},

 /* Both skies on one horse. Behind it is still evening: blue, with stars and the thin moon. Before it the sun comes up. And where they meet,
    over its ribs, there is one band of rose that no sky has for longer than a minute. */
 twosky:{of:'galaxy',gain:.64,rough:.48,metal:.02,sheen:['#ffe0d8',.17],skin:'#32242e',eye:'#c08a5a',hair:[.55,1.1,.03],legs:[.060,.048,.110],strands:{root:[.110,.070,.230],tip:[1.0,.76,.46],glow:.030},paint:`
  float way=q.z+.16*(q.y-1.05)+.16*(fcF(P*vec3(2.2,2.6,2.0))-.5)+.05*(fcF(P*vec3(7.0,9.0,6.0))-.5),day=smoothstep(-.06,.62,way),rose=exp(-pow((way-.16)/.20,2.0));
  vec3 night=mix(vec3(.120,.085,.260),vec3(.022,.030,.115),smoothstep(.86,1.50,q.y));
  night=mix(night,vec3(.200,.120,.360),smoothstep(.50,.72,fcF(vec3(P.x*1.6,P.y*8.0,P.z*1.4)))*.55);
  float near=smoothstep(.10,.95,q.z);
  vec3 clear=mix(vec3(.47,.45,.52),vec3(.74,.57,.44),near);
  vec3 w=P+.075*(fcV(P*4.2+1.0)-.5);float full=.40+.18*(fcN(P*3.1)-.5),cloud=1.0-smoothstep(full-.17,full+.17,fcDap(vec3(w.x*.80,w.y*1.42+w.z*.30,w.z*.92),12.5)+.10*(fcN(P*vec3(38.0,46.0,32.0))-.5));
  vec3 morning=mix(clear,vec3(1.0,.78,.46),cloud*(.55+.45*near));
  morning=mix(morning,vec3(.97,.80,.55),head*.75);
  coat=mix(night,morning,day);
  coat=mix(coat,vec3(.80,.285,.290),rose*.76);
  coat=mix(coat,mix(vec3(.024,.020,.060),vec3(.80,.80,.84),smoothstep(.0,.30,q.z)),points*.88);
  coat=mix(coat,vec3(.44,.28,.26),muzzle*.62);
  vec2 a=fcStar(P,13.0,.62,.055,.120,px),b=fcStar(P+3.0,27.0,.50,.060,.130,px);float dark=(1.0-smoothstep(-.10,.12,way))*smoothstep(.62,.92,q.y),st=(a.x+b.x*.6)*dark;
  vec2 m=vec2(q.z+.560,q.y-1.235);float hair=.0050*(fcN(P*vec3(150.0,190.0,190.0))-.5),moon=(1.0-smoothstep(-.004,.004+px,length(m)-.074+hair))*smoothstep(-.004,.004+px,length(m-vec2(.029,.021))-.066-hair)*smoothstep(.10,.16,abs(q.x));
  coat=mix(coat,vec3(.94,.92,1.0),clamp(moon*.92+st*.9,0.0,1.0));
  coat*=.90+.20*fcN(P*vec3(64.0,34.0,34.0));
  glow=vec3(.84,.86,1.0)*(moon*.07+st*(.55+.35*sin(uTime*(.6+a.y)+a.y*40.0)))+vec3(1.0,.36,.30)*rose*.035*(1.0-points)+vec3(1.0,.62,.24)*near*day*.030;`},

 /* Cirrus. Sailors call the thin clouds that are drawn out over a blue sky mares' tails; these are hers. On her back the sky is deep, toward
    the ground it is pale as it is over the hills. The long white hairs of cloud run from the chest to the hip and rise behind; over the croup
    they break up into the small ripples of a mackerel sky. */
 cirrus:{of:'moonlit',gain:.80,rough:.50,metal:.02,sheen:['#eef6ff',.17],skin:'#3a4250',eye:'#4f7fb8',hair:[.70,1.08,.01],legs:[.74,.78,.83],strands:{root:[.62,.68,.76],tip:[.97,.98,.99],glow:.0},paint:`
  vec3 bend=fcV(P*1.7+3.0)-.5,fine=fcV(P*9.0)-.5;
  float back=smoothstep(.92,1.56,q.y+.05*bend.y);
  vec3 sky=mix(vec3(.265,.385,.540),vec3(.092,.168,.310),back);
  sky=mix(sky,vec3(.075,.140,.270),smoothstep(1.46,1.70,q.y)*(1.0-smoothstep(.55,.95,q.z))*.55);
  float along=q.z+.10*bend.x,rise=q.y-.10*along-.20*along*along+.10*bend.z+.012*fine.y;
  float veil=fcF(vec3(P.x*1.6,rise*8.5,along*.90+3.0)),thin=fcF(vec3(P.x*3.0+9.0,rise*23.0,along*1.7));
  float hairs=fcN(vec3(P.x*24.0,rise*120.0+5.0*fine.x,along*6.0));
  float tails=smoothstep(.47,.74,veil*.72+thin*.34+.20*(hairs-.5));
  tails*=.42+.58*smoothstep(.28,.62,fcF(vec3(P.x*1.2,rise*2.6,along*1.3+11.0))+.12);
  float hip=1.0-smoothstep(.18,.62,length(vec2(q.z+.60,(q.y-1.22)*1.15))+.16*(fcF(P*4.0)-.5));
  vec3 w=P+.050*bend+.012*fine;float cells=fcDap(vec3(w.x*.70,w.y*1.05+w.z*.30,w.z*1.05),17.0),puffs=1.0-smoothstep(.20,.52,cells+.12*(hairs-.5));
  float cloud=clamp(max(tails*(1.0-hip*.75),puffs*hip*.88),0.0,1.0);
  coat=mix(sky,vec3(.80,.845,.900),cloud*(.66+.20*back));
  coat=mix(coat,vec3(.62,.70,.80),head*(.34+.30*thin));
  coat=mix(coat,vec3(.80,.835,.875),points*.90);
  coat=mix(coat,vec3(.120,.155,.225),muzzle*.62);
  coat*=.89+.22*fcN(P*vec3(64.0,34.0,34.0));
  glow=vec3(.55,.75,1.0)*tails*back*.010;`},

 /* The empty page. She is white, and that is all, until somebody rides with her: then the lands stay on her. uFcPage: what her mane, her
    coat and her legs remember (x is painted into the strands): 0 nothing yet, 1 snow, 2 red rock, 3 water, 4 autumn wood, 5 flowers, 6 night.
    One program for all of it, so no choice ever has to be built first. */
 keepsake:{of:'pearl',page:true,gain:.80,rough:.52,metal:0,sheen:['#f4f1ff',.16],skin:'#4a4045',eye:'#6f86a8',hair:[.70,1.08,.01],legs:[.60,.59,.58],strands:{root:[.56,.56,.59],tip:[.86,.85,.84],glow:.0},
  hairs:[null,
   {root:[.27,.42,.60],tip:[.93,.97,1.0],glow:.012},
   {root:[.125,.026,.012],tip:[.86,.36,.115],glow:.0},
   {root:[.010,.115,.150],tip:[.60,.93,.88],glow:.014},
   {root:[.150,.024,.018],tip:[1.0,.52,.070],glow:.010},
   {root:[.60,.155,.250],tip:[1.0,.83,.50],glow:.0},
   {root:[.014,.018,.080],tip:[.56,.62,.98],glow:.050}],
  feet:[null,[.42,.58,.70],[.120,.036,.020],[.60,.78,.78],[.58,.55,.50],[.110,.200,.040],[.012,.015,.050]],paint:`
  float land=floor(uFcPage.y+.5),low=floor(uFcPage.z+.5);vec3 bend=fcV(P*3.1+2.0)-.5;vec2 roll=fcSkin(P);float even=1.0-smoothstep(1.9,3.0,length(fwidth(roll))/(px+.00001));
  vec3 page=mix(vec3(.70,.69,.70),vec3(.86,.85,.83),smoothstep(.55,1.50,q.y));
  page*=1.0-.075*smoothstep(.30,.72,fcDap(P+.03*bend,11.0))*trunk;page=mix(page,vec3(.62,.585,.58),muzzle*.55);
  coat=page;
  if(land==1.0){ // ice below, and on her back the snow lies as it fell
   coat=mix(vec3(.175,.315,.470),vec3(.47,.61,.74),smoothstep(.72,1.42,q.y+.16*bend.x));
   coat=mix(coat,vec3(.60,.74,.84),smoothstep(.46,.70,fcF(P*vec3(2.0,5.2,2.4)+3.0))*.55);
   float seam=fcLine(fcStone(P+.05*bend,4.6).y,.010,.030+px*5.0);coat=mix(coat,vec3(.80,.90,.96),seam*.42);
   float flakes=max(fcFlake(roll,8.5,.74,px),fcFlake(roll+3.3,15.0,.55,px)*.85)*smoothstep(.60,.82,q.y)*(1.0-head*.65)*even;
   float lies=smoothstep(1.395,1.450,q.y+.085*(fcF(P*vec3(6.0,2.0,6.0))-.5)*2.0+.030*(fcN(P*23.0)-.5)-.30*head-.12*smoothstep(.35,.90,q.z));
   coat=mix(coat,vec3(.95,.98,1.0),max(flakes*.92,lies));vec2 g=fcStar(P,60.0,.30,.09,.12,px);coat+=vec3(.9,.97,1.0)*g.x*.35*(lies+.25);
   glow=vec3(.55,.80,1.0)*(flakes*.020+g.x*.10*lies);}
  else if(land==2.0){ // the canyon wall: one layer for every thousand years
   float h=q.y+.075*bend.y+.050*sin(q.z*2.6+.6)+.012*(fcN(P*vec3(9.0,30.0,9.0))-.5),n=h*19.0+2.6*(fcN(vec3(0.0,h*5.0,2.0))-.5)*2.0,i=floor(n),f=n-i,a=fcH(vec3(i,3.0,1.0)),b=fcH(vec3(i+1.0,3.0,1.0)),k=smoothstep(.80,1.0,f);
   float t=mix(a,b,k);vec3 warm=mix(vec3(.300,.066,.026),vec3(.60,.220,.085),t);warm=mix(warm,vec3(.74,.45,.245),smoothstep(.78,.95,t));warm*=.80+.34*fcN(vec3(P.x*1.5,h*150.0,P.z*1.5));warm=mix(warm,vec3(.105,.030,.022),smoothstep(.17,.06,t));
   coat=warm*(.84+.32*fcN(P*vec3(26.0,120.0,26.0)))*(1.0-.30*smoothstep(.82,.97,f)*(1.0-smoothstep(.97,1.0,f)));
   coat=mix(coat,coat*vec3(.40,.34,.36),smoothstep(.56,.76,fcF(vec3(P.x*5.0,P.y*1.1,P.z*6.5)+8.0))*smoothstep(1.0,1.45,q.y)*.75);
   coat=mix(coat,vec3(.36,.105,.045),head*.45);}
  else if(land==3.0){ // the net the sun throws on the sand under clear water
   coat=mix(vec3(.010,.080,.115),vec3(.070,.330,.360),smoothstep(.70,1.56,q.y+.12*bend.x));
   vec3 w=P*vec3(1.0,1.25,.80)+.13*(fcV(P*3.4+vec3(0.0,uTime*.08,uTime*.05))-.5),drift=vec3(0.0,uTime*.10,uTime*.07);
   float one=1.0-abs(fcN(w*8.2+drift)-fcN(w*8.2+19.0-drift)),two=1.0-abs(fcN(w*17.0-drift)-fcN(w*17.0+31.0+drift));
   float light=(.80*pow(one,19.0)+.42*pow(two,15.0)*(.35+one*one))*(.45+.9*fcN(P*2.3+4.0))*smoothstep(.62,1.34,q.y)*(1.0-head*.55);
   coat+=vec3(.40,.66,.60)*light;glow=vec3(.30,.85,.78)*light*.045;coat=mix(coat,vec3(.020,.120,.150),muzzle*.6);}
  else if(land==4.0){ // the floor of the wood in October
   coat=mix(vec3(.045,.022,.016),vec3(.150,.066,.034),smoothstep(.70,1.55,q.y+.2*bend.x))*(.80+.4*fcN(P*vec3(50.0,30.0,30.0)));
   for(float o=0.0;o<3.0;o+=1.0){vec3 l=fcLeaf(roll+vec2(o*2.7,o*1.9)+.012*bend.xy,8.6+2.3*o,.86,px);
    vec3 c=mix(vec3(.36,.040,.022),vec3(.80,.205,.030),smoothstep(.10,.50,l.z));c=mix(c,vec3(.98,.56,.080),smoothstep(.52,.86,l.z));c*=.78+.40*fcN(P*vec3(44.0,44.0,44.0));
    float on=l.x*smoothstep(.62,.80,q.y)*(1.0-muzzle)*even;coat=mix(coat*(1.0-.35*on),mix(c,c*.52,l.y*.60),on);}}
  else if(land==5.0){ // the meadow in June, up to her back
   coat=mix(vec3(.50,.56,.30),vec3(.86,.82,.70),smoothstep(.72,1.20,q.y+.16*bend.x));
   vec2 up=vec2(roll.y+.02*sin(roll.x*30.0),roll.x);float high=q.y+.34*(fcN(P*vec3(9.0,2.0,9.0))-.5);
   float back=fcSpear(up+vec2(.23,.007),vec2(.34,.015),.80,.32,px),grass=max(fcSpear(up,vec2(.40,.019),.80,.30,px),fcSpear(up+vec2(.17,.013),vec2(.30,.014),.78,.28,px));
   float reach=1.0-smoothstep(.98,1.32,high);coat=mix(coat,vec3(.36,.45,.17),back*reach*.65*even);coat=mix(coat,mix(vec3(.060,.125,.022),vec3(.235,.345,.070),fcN(P*27.0)),grass*reach*.92*even);
   for(float o=0.0;o<3.0;o+=1.0){vec3 b=fcBloom(roll+vec2(o*3.1,o*2.3)+.010*bend.xy,10.5+5.5*o,.62,.36,px);
    vec3 c=b.z<.26?vec3(.70,.040,.022):b.z<.40?vec3(.105,.150,.60):b.z<.54?vec3(.90,.89,.85):vec3(.76,.30,.44);c*=.66+.55*fcN(P*vec3(90.0,120.0,120.0));
    float on=smoothstep(.62,.80,q.y)*smoothstep(.0,.10,smoothstep(1.60,1.14,q.y+.22*(fcN(P*2.4+5.0)-.5))*(1.0-head*.9)-fract(b.z*17.0)*.96)*even;coat*=1.0-.30*b.x*on;coat=mix(coat,c,b.x*on);coat=mix(coat,b.z<.26?vec3(.030,.020,.018):vec3(.80,.50,.060),b.y*on);}}
  else if(land==6.0){ // far from every lamp
   coat=mix(vec3(.026,.022,.080),vec3(.006,.009,.036),smoothstep(.75,1.50,q.y));
   float way=q.y-1.22-.42*q.z+.10*bend.x,band=exp(-way*way*26.0),dust=fcF(P*vec3(4.4,5.6,4.4)+5.0),milk=band*smoothstep(.28,.78,dust+.12*(fcN(P*21.0)-.5));
   coat+=mix(vec3(.120,.085,.260),vec3(.52,.46,.62),milk)*milk*.80;coat*=1.0-.7*band*smoothstep(.56,.72,fcF(P*vec3(7.0,9.0,6.0)+2.0));
   vec2 a=fcStar(P,12.0,.66,.055,.120,px),b=fcStar(P+3.0,25.0,.60,.060,.130,px),c=fcStar(P+7.0,48.0,.55,.080,.140,px);float st=a.x+b.x*.65+c.x*(.20+.65*band);
   coat+=vec3(.86,.90,1.0)*st*.75;glow=vec3(.72,.80,1.0)*st*(.42+.26*sin(uTime*(.6+a.y)+a.y*40.0))+vec3(.34,.28,.62)*milk*.060;}
  float y=q.y+.10*bend.y+.045*(fcN(P*13.0)-.5),leg=1.0-smoothstep(.64,.86,y);vec3 foot=mix(vec3(.72,.71,.71),page,smoothstep(.45,.86,y));
  if(low==1.0){foot=mix(vec3(.090,.230,.370),vec3(.66,.80,.88),smoothstep(.12,.74,y));float c=fcLine(fcStone(P*vec3(1.0,.62,1.0)+.04*bend,10.0).y,.012,.035+px*8.0);foot=mix(foot,vec3(.90,.96,1.0),c*.62);}
  else if(low==2.0){float n=(y+.02*bend.x)*30.0,t=fcH(vec3(floor(n),9.0,4.0));foot=mix(vec3(.085,.026,.018),vec3(.44,.140,.055),smoothstep(.10,.80,y))*(.72+.60*mix(t,fcH(vec3(floor(n)+1.0,9.0,4.0)),smoothstep(.75,1.0,fract(n))));}
  else if(low==3.0){foot=mix(vec3(.008,.075,.100),vec3(.055,.300,.320),smoothstep(.10,.78,y));float big=fcStone(P+.03*bend,30.0).y,small=fcStone(P+4.0,62.0).y,edge=smoothstep(.40,.80,y+.05*sin(uTime*.7+P.z*4.0)+.16*(fcF(P*vec3(9.0,4.0,9.0))-.5)),lace=max(pow(1.0-smoothstep(0.0,.20,big),1.6),.75*pow(1.0-smoothstep(0.0,.24,small),1.6));foot=mix(foot,vec3(.84,.93,.92),clamp(lace*edge*1.1+edge*edge*edge*.75,0.0,1.0));}
  else if(low==4.0){foot=vec3(.74,.70,.64)*(.90+.2*fcN(P*vec3(30.0,160.0,30.0)));float row=fcN(vec3(P.x*9.0+P.z*9.0,floor(P.y*74.0)*3.7,2.0)),in1=smoothstep(.30,.50,abs(fract(P.y*74.0)-.5)*-1.0+.80);foot=mix(foot,vec3(.050,.040,.036),smoothstep(.66,.74,row)*in1*.92);foot=mix(foot,vec3(.080,.055,.045),smoothstep(.60,.74,fcF(P*vec3(9.0,7.0,9.0)+4.0))*.75);foot=mix(foot,vec3(.070,.046,.036),1.0-smoothstep(.10,.26,y));}
  else if(low==5.0){vec2 up=vec2(q.y+.02*sin(q.z*34.0),q.z+q.x*.8);float g=max(fcSpear(up,vec2(.36,.013),.90,.40,px),fcSpear(up+vec2(.14,.007),vec2(.27,.010),.88,.38,px));foot=mix(vec3(.034,.066,.016),vec3(.120,.185,.045),smoothstep(.12,.80,y));foot=mix(foot,mix(vec3(.075,.150,.026),vec3(.330,.430,.120),smoothstep(.15,.85,y))*(.75+.5*fcN(P*31.0)),g*.85);}
  else if(low==6.0){foot=mix(vec3(.006,.007,.022),vec3(.022,.024,.075),smoothstep(.20,.80,y));vec2 a=fcStar(P+1.0,21.0,.55,.060,.130,px);foot+=vec3(.80,.86,1.0)*a.x*.7;glow+=vec3(.72,.80,1.0)*a.x*.35*leg;}
  if(low>.5)leg=max(leg,(1.0-smoothstep(.72,.98,y+.10*(fcF(P*8.0)-.5)))*.85);
  glow*=1.0-leg*(low==6.0?0.0:1.0);coat=mix(coat,foot,leg);
  coat*=.93+.14*fcN(P*vec3(64.0,34.0,34.0));`},

 /* The sun has just gone: black hills about his knees, the last fire above them, the first stars on his back. */
 duskmustang:{of:'moonlit',gain:.52,rough:.46,metal:.03,sheen:['#c8b0ff',.13],skin:'#120d18',eye:'#d89a5a',hair:[.4,1.0,.03],legs:[.010,.008,.017],strands:{root:[.014,.013,.040],tip:[.150,.120,.330],glow:.012},paint:`
  float along=P.z*1.0+P.x*.6;
  float far=.86+.105*(fcN(vec3(along*3.4,1.0,0.0))-.5)*2.0+.040*(fcN(vec3(along*11.0,4.0,0.0))-.5)*2.0;
  float near=.70+.120*(fcN(vec3(along*4.6,7.0,2.0))-.5)*2.0+.045*(fcN(vec3(along*17.0,9.0,2.0))-.5)*2.0;
  float y=q.y+.05*(fcF(P*3.0)-.5);
  vec3 sky=mix(vec3(.98,.37,.075),vec3(.76,.155,.140),smoothstep(.86,1.02,y));
  sky=mix(sky,vec3(.270,.070,.235),smoothstep(1.00,1.18,y));
  sky=mix(sky,vec3(.045,.040,.165),smoothstep(1.16,1.38,y));
  sky=mix(sky,vec3(.010,.013,.055),smoothstep(1.36,1.66,y));
  sky=mix(sky,sky*vec3(1.35,1.05,1.0)+vec3(.05,.012,.012),smoothstep(.52,.74,fcF(vec3(P.x*2.0,P.y*13.0,P.z*2.2)))*(1.0-smoothstep(1.1,1.4,y))*.6);
  coat=mix(sky,vec3(.012,.013,.048),head*.80);
  coat=mix(coat,vec3(.060,.022,.060),1.0-smoothstep(far-.010,far+.010+px,q.y));
  coat=mix(coat,vec3(.011,.009,.019),1.0-smoothstep(near-.010,near+.010+px,q.y));
  vec2 a=fcStar(P,14.0,.66,.068,.140,px);
  float st=a.x*smoothstep(1.20,1.46,q.y)*(1.0-muzzle)*(.72+.28*sin(uTime*(.6+a.y)+a.y*40.0));
  coat+=vec3(.80,.84,1.0)*st*.85;
  glow=vec3(.86,.90,1.0)*st*1.0+vec3(1.0,.32,.07)*exp(-pow((q.y-.95)/.075,2.0))*step(far,q.y)*(1.0-head)*.050;`},

 /* The big low moon over the stubble field: warm gold with its grey seas and small round craters. */
 harvestmoon:{of:'moonlit',gain:.64,rough:.56,metal:.03,sheen:['#ffe6b0',.18],skin:'#3b2c1e',eye:'#a8752e',hair:[.6,1.1,.02],legs:[.120,.080,.045],strands:{root:[.170,.110,.060],tip:[.86,.66,.36],glow:.008},paint:`
  coat=mix(vec3(.46,.285,.115),vec3(.92,.670,.320),smoothstep(.55,1.45,q.y));
  float sea=smoothstep(.490,.570,fcF(P*vec3(2.3,2.7,2.3)+vec3(2.0,5.0,1.0)))*smoothstep(.80,1.06,q.y)*(1.0-head);
  coat=mix(coat,vec3(.440,.325,.200)*(.85+.3*fcN(P*9.0)),sea*.72);
  float some=smoothstep(.42,.56,fcN(P*3.2+8.0))*trunk,more=smoothstep(.50,.66,fcN(P*4.4+2.0))*trunk,c1=9.0,c2=9.0;
  if(some>.001)c1=fcStone(P+.010*fcN(P*26.0),6.5).x;if(more>.001)c2=fcStone(P+4.0,14.0).x;
  coat=mix(coat,coat*vec3(.62,.58,.55),(1.0-smoothstep(.15,.23,c1))*some*.80);
  coat=mix(coat,vec3(1.0,.86,.55),exp(-pow((c1-.255)/.024,2.0))*some*.80);
  coat=mix(coat,coat*vec3(.66,.62,.60),(1.0-smoothstep(.14,.21,c2))*more*.70);
  coat=mix(coat,vec3(1.0,.85,.53),exp(-pow((c2-.240)/.032,2.0))*more*.38);
  coat=mix(coat,vec3(.105,.070,.040),points*.86);
  float stripe=(1.0-smoothstep(.022,.036,abs(q.x)+.010*(fcN(P*30.0)-.5)))*smoothstep(1.30,1.42,q.y)*(1.0-head);
  coat=mix(coat,vec3(.090,.060,.036),stripe*.80);
  glow=vec3(1.0,.72,.34)*(smoothstep(1.05,1.60,q.y)*.020+fres*.035)*(1.0-sea*.6);`},

 /* Snow lark: a small white bird of a horse, each feather with its dark mark at the tip. */
 snowlark:{of:'moonlit',gain:.78,rough:.54,metal:0,sheen:['#f4f8ff',.16],skin:'#2a2b30',eye:'#c89a3c',hair:[.7,1.05,.01],legs:[.72,.73,.75],strands:{root:[.52,.53,.56],tip:[.94,.95,.98],glow:0},paint:`
  coat=mix(vec3(.60,.625,.67),vec3(.835,.84,.85),smoothstep(.40,1.35,q.y));
  vec2 k=fcSkin(P);float lean=.10*sin(P.z*5.0+1.0)+.075*(fcN(P*7.0)-.5)*2.0+.030*(fcN(P*19.0)-.5)*2.0;
  vec2 u=vec2(-(k.x+lean*.6)*16.0,(k.y+lean*.35)*12.0);float row=floor(u.x);u.y+=mod(row,2.0)*.5+.5*fcH(vec3(row,2.0,5.0));
  vec2 c=vec2(row,floor(u.y)),v=vec2(u.x-row,u.y-c.y-.5);float r1=fcH(vec3(c,9.1)),r2=fcH(vec3(c,23.0));
  v+=vec2(.20*(r2-.5),.24*(r1-.5));float along=v.x+v.y*v.y*(1.1+.9*r2);
  float where=smoothstep(.30,.66,fcN(P*2.1+7.0)+.22*smoothstep(1.1,1.6,q.y))*smoothstep(.98,1.34,q.y+.12*fcN(P*5.0))*(1.0-smoothstep(1.00,1.16,q.z))*(1.0-head);
  float fine=1.0-smoothstep(.25,.85,px*15.0);
  float thick=.10+.13*r1,bar=smoothstep(.56-thick*.5,.63-thick*.5,along)*(1.0-smoothstep(.60+thick*.5,.71+thick*.5,along))*(1.0-smoothstep(.17+.18*r2,.30+.18*r2,abs(v.y)));
  bar*=smoothstep(r2-.10,r2+.16,where*1.18);
  coat=mix(coat,mix(vec3(.080,.068,.062),vec3(.270,.225,.190),r1),bar*fine*.90);
  coat*=1.0-.11*smoothstep(.80,1.0,along)*(1.0-smoothstep(1.0,1.2,along))*smoothstep(.90,1.10,q.y)*(1.0-head)*fine-.16*where*(1.0-fine);
  vec2 h=fcStar(P*vec3(1.0,.8,1.0),40.0,.46,.16,.26,px);
  coat=mix(coat,vec3(.14,.12,.105),smoothstep(.2,.6,h.x)*head*(1.0-muzzle)*smoothstep(1.62,1.86,q.y)*.70);
  coat=mix(coat,vec3(.30,.30,.33),muzzle*.35);
  glow=vec3(.70,.80,1.0)*fres*.022;`},

 /* The clear bright air above the clouds, where stars are still being made. */
 aether:{of:'galaxy',gain:.56,rough:.42,metal:.05,sheen:['#d8b8ff',.15],skin:'#1a1430',eye:'#9a86f0',hair:[.4,1.1,.07],legs:[.030,.022,.095],strands:{root:[.240,.105,.430],tip:[.86,.66,1.0],glow:.07},paint:`
  vec3 w=P*vec3(1.7,2.3,1.5)+vec3(1.0,0.0,uTime*.012);w+=.62*(fcV(w*1.5)-.5)+.24*(fcV(w*3.4+7.0)-.5);
  vec3 a=fcV(w+2.0)*.50+fcV(w*2.4+9.0)*.27;a+=fcV(w*vec3(5.2,7.4,4.6)+a*2.2)*.23;
  coat=mix(vec3(.032,.024,.110),vec3(.090,.055,.235),smoothstep(.50,1.45,q.y));
  float up=smoothstep(.55,1.00,q.y);
  coat=mix(coat,vec3(.520,.110,.400),smoothstep(.45,.63,a.x)*up*.86);
  coat=mix(coat,vec3(.060,.360,.560),smoothstep(.46,.65,a.y)*up*.82);
  coat=mix(coat,vec3(.90,.66,.80),smoothstep(.54,.70,a.x*.6+a.z*.4)*up*.62);
  coat*=1.0-.52*smoothstep(.55,.72,a.z*.7+(1.0-a.x)*.3)*up;
  coat=mix(coat,vec3(.060,.040,.170),head*.45);
  glow=coat*.085*up;
  vec2 s=fcStar(P,16.0,.56,.040,.125,px);
  float st=s.x*(.72+.28*sin(uTime*(.7+s.y)+s.y*40.0))*smoothstep(.35,.85,q.y)*(1.0-muzzle*.7);
  coat+=vec3(1.0,.95,1.0)*st*.55;
  glow+=vec3(1.0,.94,1.0)*st*.70;`},

 /* A thunderhead on four feathered legs: grey towers above, rain below, and now and then a slow light inside. */
 tempest:{of:'shadow',gain:.54,rough:.56,metal:0,sheen:['#c4ccdc',.13],skin:'#0f1116',eye:'#b8c8f0',hair:[.4,1.0,.03],legs:[.34,.36,.41],strands:{root:[.060,.066,.088],tip:[.60,.63,.74],glow:.012},paint:`
  vec3 w=P*vec3(3.0,3.4,2.8)+vec3(0.0,0.0,uTime*.020);w+=.9*(fcV(w*1.4)-.5);
  float big=fcF(w),small=fcN(w*2.9+3.0)*.6+fcN(w*6.1+9.0)*.4,puff=1.0-abs(big*.62+small*.38-.5)*2.0;
  float tower=smoothstep(.70,1.60,q.y);
  coat=mix(vec3(.026,.031,.045),vec3(.200,.215,.250),tower);
  coat=mix(coat,vec3(.500,.520,.560),smoothstep(.50,.66,big*.6+small*.4)*tower*.80);
  coat*=1.0-.52*smoothstep(.80,.98,puff)*smoothstep(.75,1.05,q.y);
  if(q.y<.92){float rain=smoothstep(.55,.80,fcN(vec3(P.x*110.0,P.y*9.0+uTime*.55,P.z*110.0)))*(1.0-smoothstep(.45,.92,q.y))*smoothstep(.10,.20,q.y);coat=mix(coat,vec3(.30,.33,.39),rain*.42);}
  float zone=smoothstep(.62,.86,q.y)*(1.0-smoothstep(1.52,1.70,q.y))*(1.0-head);
  if(zone>.001){vec2 k=fcSkin(P);float u=k.x*2.1+.4,id=floor(u),y=q.y;
  float way=.5+.36*(fcN(vec3(id*7.0,y*4.2,1.0))-.5)*2.0+.17*(fcN(vec3(id*7.0,y*13.0,2.5))-.5)*2.0+.060*(fcN(vec3(id*7.0,y*41.0,4.5))-.5)*2.0;
  float d=abs(u-id-way)/2.1,fork=1.02+.34*fcH(vec3(id,3.0,8.0)),turn=sign(fcH(vec3(id,5.0,2.0))-.5);
  float twig=abs(u-id-way-turn*(fork-y)*(.55+.5*fcN(vec3(id*3.0,y*15.0,7.0))))/2.1+step(fork,y)*9.0;
  float fork2=fork+.16,twig2=abs(u-id-way+turn*(fork2-y)*(.42+.6*fcN(vec3(id*3.0,y*19.0,9.0))))/2.1+step(fork2,y)*9.0+(1.0-smoothstep(fork2-.30,fork2-.12,y))*.10;
  float line=max(fcLine(d,.0034,.0050+px*1.6),max(fcLine(twig,.0020,.0036+px*1.6)*.75,fcLine(twig2,.0014,.0030+px*1.6)*.60));
  float f=u-id;line*=smoothstep(0.0,.07,f)*(1.0-smoothstep(.93,1.0,f));
  float t=fract(uTime*.085+fcH(vec3(id,1.0,4.0))),flash=smoothstep(0.0,.10,t)*(1.0-smoothstep(.16,.62,t));
  float lit=flash*zone;
  coat+=vec3(.42,.45,.60)*line*zone*(.10+lit);
  glow=vec3(.60,.68,1.0)*(line*zone*(.02+flash*1.05)+exp(-d*17.0)*lit*.115);}`},

 /* Sunrise in the long grass: he is the colour of the light, and the meadow comes up to his belly. */
 meadowlight:{of:'aurora',gain:.60,rough:.50,metal:.03,sheen:['#f4ffd0',.17],skin:'#3a3626',eye:'#8fa84a',hair:[.6,1.1,.02],legs:[.070,.190,.050],strands:{root:[.32,.50,.230],tip:[.90,.95,.62],glow:.012},paint:`
  coat=mix(vec3(.62,.560,.250),vec3(.96,.850,.560),smoothstep(.75,1.52,q.y));
  coat=mix(coat,vec3(1.0,.72,.330),smoothstep(.42,.74,fcF(P*vec3(1.8,3.4,1.6)))*smoothstep(.95,1.2,q.y)*.66);
  coat=mix(coat,vec3(.98,.86,.58),head*(1.0-muzzle)*.6);
  float t1=.62+.66*fcN(vec3(P.x*23.0,P.y*.9,P.z*23.0)),t2=.42+.74*fcN(vec3(P.x*41.0+5.0,P.y*1.4,P.z*41.0));
  float fine=1.0-smoothstep(.004,.014,px);
  float g1=1.0-smoothstep(t1-.035,t1+.035,q.y),g2=1.0-smoothstep(t2-.030,t2+.030,q.y);
  coat=mix(coat,mix(vec3(.060,.165,.045),vec3(.380,.560,.130),smoothstep(.25,1.08,q.y)),g1*.90);
  coat=mix(coat,mix(vec3(.024,.090,.030),vec3(.190,.390,.080),smoothstep(.10,.92,q.y)),g2*.88);
  coat*=1.0+.42*(fcN(vec3(P.x*90.0,P.y*3.0,P.z*90.0))-.5)*max(g1,g2)*fine;
  vec2 side=fcSkin(P);float zone=smoothstep(.52,.78,q.y)*(1.0-smoothstep(1.02,1.26,q.y+.10*(fcN(P*5.0)-.5)))*(1.0-head);
  vec3 f=fcBloom(side,14.5,.46,.38,px),k=fcBloom(side+3.3,24.0,.46,.37,px);
  vec3 ink=f.z<.34?vec3(.92,.92,.88):(f.z<.62?vec3(.94,.62,.070):(f.z<.82?vec3(.42,.170,.640):vec3(.86,.130,.150)));
  coat=mix(coat,ink,f.x*zone*.94);coat=mix(coat,f.z>.34&&f.z<.62?vec3(.60,.28,.040):vec3(.90,.62,.10),f.y*zone);
  coat=mix(coat,k.z<.5?vec3(.90,.89,.84):vec3(.92,.70,.12),k.x*zone*.88);
  vec2 dew=fcStar(P,44.0,.22,.05,.11,px);
  float drop=dew.x*max(g1,g2)*pow(max(0.0,sin(dew.y*37.0+uTime*.4+dot(normalize(vViewPosition),vec3(13.0,19.0,7.0)))),6.0);
  coat+=vec3(.5)*drop;
  glow=vec3(1.0,.90,.52)*(drop*.50+smoothstep(1.20,1.66,q.y)*.026);`},

 /* An orchard in the one week of the year: cream, with the blossom come down over his back. */
 petalmane:{of:'petal',gain:.68,rough:.54,metal:0,sheen:['#ffe8ee',.17],skin:'#5c3a36',eye:'#7f5638',hair:[.6,1.1,.01],legs:[.135,.075,.060],strands:{root:[.62,.235,.330],tip:[.97,.74,.80],glow:.006},paint:`
  coat=mix(vec3(.66,.50,.43),vec3(.90,.810,.745),smoothstep(.55,1.45,q.y));
  float bark=fcF(vec3(P.x*34.0,P.y*8.0,P.z*34.0));
  coat=mix(coat,mix(vec3(.175,.095,.070),vec3(.075,.040,.033),smoothstep(.40,.62,bark)),points*.93);
  vec2 side=fcSkin(P);
  vec3 b=P*vec3(2.2,2.7,2.2)+.34*(fcV(P*6.0)-.5);
  float twig=abs(fcN(b+5.0)-.5),high=smoothstep(.92,1.26,q.y+.14*(fcN(P*3.0)-.5))*(1.0-head);
  float near=1.0-smoothstep(.05,.24,twig),thick=max(near,smoothstep(1.24,1.60,q.y)*.85)*high;
  coat=mix(coat,vec3(.180,.100,.075),fcLine(twig,.006+.010*fcN(P*8.0),.010+px*3.0)*high*.72);
  vec3 f=fcBloom(side,9.5,.80,.45,px),k=fcBloom(side+5.1,14.0,.74,.44,px),m=fcBloom(side+9.7,25.0,.40,.34,px);
  coat=mix(coat,vec3(.93,.62,.68),m.x*high*.75);
  float a=k.x*smoothstep(.16,.34,thick),c=f.x*smoothstep(.20,.40,thick);
  coat=mix(coat,mix(vec3(.80,.290,.400),vec3(.94,.62,.70),k.z),a*.94);coat=mix(coat,vec3(.52,.090,.180),k.y*a*.85);
  coat=mix(coat,mix(vec3(.90,.430,.540),vec3(1.0,.84,.87),f.z),c*.96);coat=mix(coat,vec3(.62,.110,.210),f.y*c*.90);
  glow=vec3(1.0,.60,.70)*max(a,c)*.012;`},

 /* Midday under a big tree: gold where the sun comes through the leaves, cool green shade where it does not. */
 noonshade:{of:'glimmer',gain:.56,rough:.40,metal:.18,sheen:['#fff0b8',.18],skin:'#2a2115',eye:'#a8842c',hair:[.55,1.1,.02],legs:[.035,.030,.014],strands:{root:[.120,.082,.026],tip:[.86,.66,.250],glow:.014},paint:`
  coat=mix(vec3(.165,.110,.032),vec3(.330,.235,.078),smoothstep(.55,1.50,q.y));
  vec3 w=P+vec3(.012*sin(uTime*.35+P.z*3.0),0.0,.016*sin(uTime*.28+P.y*4.0));
  float leaf=fcN(w*vec3(17.0,19.0,17.0)),gap=smoothstep(.34,.64,fcN(w*vec3(2.3,2.7,2.1)+4.0)*.66+fcN(w*vec3(5.4,6.1,5.0)+9.0)*.34+.10*smoothstep(1.0,1.6,q.y));
  float a=fcStone(w,4.6).x,b=fcStone(w+6.0,7.4).x,c=fcStone(w+11.0,12.5).x;
  float sun=(1.0-smoothstep(.20,.52,a))*.62+(1.0-smoothstep(.20,.50,b))*.50+(1.0-smoothstep(.20,.48,c))*.30;
  sun=clamp(sun*(.35+1.05*gap)*(.82+.36*leaf),0.0,1.0)*smoothstep(.62,.95,q.y)*mix(1.0,.55,head);
  coat=mix(coat,coat*vec3(.50,.70,.52)+vec3(.012,.024,.006),(1.0-gap)*smoothstep(.70,1.0,q.y)*.62);
  coat=mix(coat,mix(vec3(.86,.54,.130),vec3(1.0,.84,.420),smoothstep(.95,1.55,q.y)),sun*.95);
  coat=mix(coat,vec3(.040,.031,.013),points*.84);
  glow=vec3(1.0,.76,.30)*sun*.030;`},

 /* Porcelain: white glaze and a painter's brush dipped in cobalt. Big open flowers on shoulder, side and hip, a vine that wanders between
    them, a painted band about each leg and a thin rim of gold over the hooves. */
 porcelain:{of:'pearl',gain:.84,rough:.17,metal:.02,sheen:['#e4eeff',.12],skin:'#4a5468',eye:'#4a6ab8',hair:[.70,1.06,.01],legs:[.78,.81,.86],strands:{root:[.030,.075,.330],tip:[.80,.85,.93],glow:.0},paint:`
  vec3 bend=fcV(P*vec3(3.1,3.4,3.0)+2.0)-.5;vec2 side=fcSkin(P)+.030*bend.xy;
  coat=mix(vec3(.74,.79,.86),vec3(.87,.885,.90),fcN(P*vec3(4.0,3.0,4.0)));
  float on=smoothstep(.70,.90,q.y+.05*bend.z),wash=fcN(P*vec3(26.0,34.0,26.0)),soft=smoothstep(.060,.018,px);
  vec3 ink=mix(vec3(.012,.036,.215),vec3(.040,.110,.420),wash),pale=mix(vec3(.105,.225,.590),vec3(.34,.47,.77),wash);
  float v=fcN(vec3(side*2.7,4.0))*.68+fcN(vec3(side*6.1,9.0))*.32;
  float vine=fcLine(abs(v-.5),.007+.012*fcN(P*7.0),.008+px*3.0);
  vec3 leaf=fcLeaf(side+2.2,8.2,.82,px),leaf2=fcLeaf(side+6.4,13.0,.60,px);
  vec3 out1=fcBloom(side,4.1,.74,.45,px),in1=fcBloom(side,4.1,.74,.375,px),out2=fcBloom(side+4.4,9.5,.56,.42,px),in2=fcBloom(side+4.4,9.5,.56,.32,px);
  float calm=on*(1.0-head*.85);
  coat=mix(coat,ink,vine*calm*.88);
  coat=mix(coat,mix(pale,ink,leaf.y),leaf.x*calm*.94);coat=mix(coat,ink,leaf2.x*calm*.85);
  coat=mix(coat,ink,out2.x*calm);coat=mix(coat,mix(pale,vec3(.62,.72,.90),in2.z),in2.x*calm);coat=mix(coat,ink,in2.y*calm);
  coat=mix(coat,vec3(.80,.845,.90),out1.x*calm);coat=mix(coat,ink,(out1.x-in1.x)*calm);coat=mix(coat,pale,in1.x*calm*(.30+.70*smoothstep(.35,.75,wash)));
  coat=mix(coat,ink,in1.y*calm);
  // the bands: two thin lines and a row of small waves, and gold where the hoof begins
  float leg=smoothstep(.66,.60,q.y),wave=q.y-.400-.013*abs(sin(atan(P.z-(P.z>0.0?.60:-.62),abs(P.x)-.15)*5.0));
  float band=fcLine(abs(q.y-.452),.0045,.003+px)+fcLine(abs(q.y-.372),.0045,.003+px)+fcLine(abs(wave),.0070,.003+px);
  coat=mix(coat,ink,clamp(band,0.0,1.0)*leg);
  float gold=fcLine(abs(q.y-.112),.0100,.003+px);coat=mix(coat,vec3(.86,.53,.150),gold);
  // a small spray on the brow
  vec3 brow=fcBloom(vec2(q.x,q.y-1.876)*vec2(1.0,.86)+.043,11.6,1.1,.46,px);float face=step(1.20,q.z)*smoothstep(.055,.035,length(vec2(q.x,(q.y-1.876)*.8)));
  coat=mix(coat,ink,brow.x*face);coat=mix(coat,vec3(.72,.80,.93),brow.y*face);
  // the net of hair-thin cracks that old glaze has
  if(px<.0030)coat*=1.0-.13*(1.0-smoothstep(.010,.050,fcStone(P+.01*bend,31.0).y))*(1.0-px/.0030);
  coat=mix(coat,vec3(.60,.68,.80),muzzle*.45);
  glow=vec3(.55,.72,1.0)*fres*.030;`},

 /* A bowl that fell and was mended with gold, and is worth more than before: ink-black, jade and night-blue pieces, a few of them the
    colour of bone, and gold in every seam. */
 goldseam:{of:'glimmer',page:true,gain:.62,rough:.27,metal:.16,sheen:['#ffd890',.10],skin:'#14110f',eye:'#c8902c',hair:[.45,1.1,.02],legs:[.016,.018,.022],strands:{root:[.012,.013,.017],tip:[.62,.400,.120],glow:.012},
  hairs:[null,{root:[.020,.020,.022],tip:[.105,.100,.096],glow:0}],paint:`
  vec3 w=P+.060*(fcV(P*3.0+1.0)-.5)+.012*(fcV(P*13.0)-.5);
  vec3 N=fcFace(P),s=fcShard(w,2.6,N),t=fcShard(w+5.0,6.4,N);float run=fcN(P*vec3(5.0,7.0,5.0));
  coat=mix(vec3(.013,.017,.024),vec3(.026,.032,.042),run);
  coat=mix(coat,mix(vec3(.016,.044,.040),vec3(.040,.100,.084),run),step(.56,s.z));
  coat=mix(coat,mix(vec3(.012,.024,.062),vec3(.026,.052,.125),run),step(.80,s.z));
  coat*=.80+.30*smoothstep(.0,.050,s.y);
  float thick=.0030+.0046*fcN(P*8.0),e=.0014+px*.8,seam=(1.0-smoothstep(thick,thick+e,s.y))*min(1.0,.0095/e),high=1.0-clamp(s.y/thick,0.0,1.0);
  // some pieces broke once more, into splinters
  float again=step(.44,fract(s.z*7.3))*smoothstep(.40,.60,fcN(P*2.6+9.0)),fine=(1.0-smoothstep(.0018,.0018+e,t.y))*min(1.0,.0056/e)*again;
  high=mix(1.0-clamp(t.y/.0024,0.0,1.0),high,step(fine,seam));seam=max(seam,fine);
  float leg=1.0-smoothstep(.50,.72,q.y);coat=mix(coat,vec3(.012,.013,.016),max(leg*.80,muzzle*.70));
  seam*=1.0-.55*muzzle;seam=max(seam,fcLine(abs(q.y-.114),.0110,e));
  vec3 gold=mix(vec3(.46,.210,.035),vec3(1.0,.72,.300),high*(.55+.60*fcN(P*vec3(36.0,44.0,36.0))));   // the gold stands up a little from the glaze: bright on its ridge
  // uFcPage.x: zero when mended, one when not yet: the cracks are open and grey, and the gold comes from the nose backwards (gold-bowl/stage.js)
  float run2=P.z+.10*(fcN(P*7.0)-.5)-mix(-1.35,1.62,uFcPage.x),has=smoothstep(-.02,.05,run2),edge=exp(-pow((run2-.03)/.09,2.0))*step(.002,uFcPage.x)*step(uFcPage.x,.998);
  coat=mix(coat,mix(vec3(.115,.105,.095),gold,has),seam*mix(.80,1.0,has));
  float light=pow(.5+.5*sin(P.z*2.6+P.y*1.7-uTime*.75),10.0);
  glow=vec3(1.0,.60,.170)*seam*(has*(.030+.230*light)+edge*1.6)+vec3(1.0,.55,.14)*edge*.05;`},

 /* A koi in a clear pond: white, with clouds of red and a few drops of ink on the back, and scales with a rim like mother-of-pearl. */
 koi:{of:'tide',gain:.80,rough:.30,metal:.04,sheen:['#fff0ea',.17],skin:'#6a4640',eye:'#3a3230',hair:[.75,1.06,.01],legs:[.80,.77,.73],strands:{root:[.80,.200,.050],tip:[.95,.88,.81],glow:.0},paint:`
  vec3 bend=fcV(P*2.6+6.0)-.5,fine=fcV(P*15.0)-.5;vec3 at=P+.050*bend+.007*fine;
  coat=mix(vec3(.80,.77,.73),vec3(.92,.89,.85),fcN(P*4.0));
  float e=.010+px*1.6,up=smoothstep(.98,1.50,q.y);
  float r=fcF(at*vec3(2.1,1.7,1.75)+vec3(2.0,4.0,9.0))+.085*up-.045*(1.0-smoothstep(.72,1.02,q.y));
  float red=smoothstep(.540-e,.540+e,r),k=fcF(at*vec3(3.0,2.6,2.9)+vec3(11.0,1.0,3.0))+.050*up-.10*(1.0-smoothstep(.80,1.10,q.y));
  float ink=smoothstep(.640-e,.640+e,k)*(1.0-head*.6);
  vec3 fire=mix(vec3(.92,.300,.055),vec3(.84,.175,.030),smoothstep(.55,.70,r));
  coat=mix(coat,fire,red);coat=mix(coat,vec3(.017,.019,.026),ink);
  // the scales: largest on the back, none on legs and face
  float n=19.0,see=smoothstep(.36,.10,px*n),where=smoothstep(.78,1.02,q.y)*(1.0-smoothstep(.70,1.00,q.z+.55*(q.y-1.35)));
  float s=fcScale(fcSkin(P)*vec2(n,n*1.12)),rim=1.0-smoothstep(.03,.17+px*n,s);
  coat*=1.0+(.20*smoothstep(.10,.75,s)-.16)*see*where;
  coat=mix(coat,mix(vec3(.95,.93,.94),vec3(1.0,.62,.38),red*(1.0-ink)),rim*see*where*(.26+.30*up)*(1.0-.55*ink));
  coat=mix(coat,vec3(.80,.52,.46),muzzle*.42);
  glow=vec3(.70,.92,1.0)*(fres*.030+rim*see*where*.012*(.5+.5*sin(P.z*5.0+P.y*3.0-uTime*.9)));`},

 /* A window in an old wall: panes of coloured glass in dark lead, a great rose on each hip, and somewhere behind it the sun going round. */
 rosewindow:{of:'aurora',gain:.70,rough:.20,metal:.05,sheen:['#ffe6c8',.10],skin:'#17161b',eye:'#c86a4a',hair:[.45,1.1,.04],legs:[.020,.021,.027],strands:{root:[.070,.012,.110],tip:[.74,.200,.330],glow:.030},paint:`
  vec3 w=P+.026*(fcV(P*3.4+3.0)-.5);vec3 s=fcShard(w,5.0,fcFace(P));
  float id=s.z,far=s.y;
  // the rose: a gold heart, eight petals, sixteen round arches
  vec2 m=vec2(q.z+.555,q.y-1.195);float d=length(m),ring=smoothstep(.215,.210,d)*smoothstep(.080,.120,abs(q.x));
  float a=atan(m.y,m.x)/6.2832+.5,eight=a*8.0,wide=a*16.0;
  float heart=step(d,.046),petal=step(d,.128)*(1.0-heart),f8=abs(fract(eight)-.5),f16=abs(fract(wide)-.5);
  float n8=mod(floor(eight),2.0),n16=mod(floor(wide),4.0);
  float seam8=(.5-f8)*6.2832*d/8.0,seam16=(.5-f16)*6.2832*d/16.0;
  float edge=min(abs(d-.046),min(abs(d-.128),abs(d-.206)));edge=min(edge,mix(seam16,seam8,petal)+heart);
  float rid=mix(mix(.10+.22*n16,.05+.20*n8,petal),.70,heart);
  id=mix(id,rid,ring);far=mix(far,edge,ring);
  vec3 g=vec3(.56,.012,.030);g=mix(g,vec3(.012,.055,.470),step(.20,id));g=mix(g,vec3(.012,.230,.085),step(.42,id));g=mix(g,vec3(.82,.330,.022),step(.60,id));g=mix(g,vec3(.215,.022,.360),step(.76,id));g=mix(g,vec3(.78,.360,.420),step(.92,id));
  float stream=fcN(P*vec3(9.0,30.0,9.0)+id*40.0);g*=.62+.62*stream;
  float e=.0018+px,lead=(1.0-smoothstep(.0052,.0052+e,far))*min(1.0,.0120/e);
  float wall=max(max(1.0-smoothstep(.62,.76,q.y),muzzle*.92),head*.55);
  coat=mix(g,vec3(.020,.021,.027),wall);
  coat=mix(coat,vec3(.017,.018,.022)*(.8+.7*fcN(P*60.0)),lead);
  float sun=.20+.80*smoothstep(.30,.70,fcN(P*vec3(1.5,1.2,1.5)+vec3(0.0,0.0,uTime*.10)));
  glow=g*(1.0-lead)*(1.0-wall)*(.060+.300*sun*(.7+.3*ring))*(.55+.45*stream);`},

 /* Tall grass with the evening sun in it, and something striped that stands very still. */
 tigerlily:{of:'fire',gain:.72,rough:.50,metal:.02,sheen:['#ffd09a',.14],skin:'#2a1a14',eye:'#c89a2c',hair:[.5,1.1,.02],legs:[.62,.54,.42],strands:{root:[.018,.013,.011],tip:[.50,.190,.040],glow:.004},paint:`
  vec3 bend=fcV(P*vec3(2.6,2.2,2.6)+4.0)-.5,fine=fcV(P*17.0)-.5;float belly=smoothstep(1.04,.80,q.y+.05*bend.x);
  coat=mix(vec3(.76,.310,.058),vec3(.62,.215,.032),smoothstep(1.00,1.60,q.y));vec3 N=fcFace(P);
  // down the face from the poll: orange to below the eyes, then white; white above each eye and on the cheeks
  float down=(q.z-1.09)*.55+(2.09-q.y)*.835,side=smoothstep(.035,.075,abs(q.x)),mask=max(smoothstep(.40,.54,down+.03*bend.x),max(1.0-smoothstep(.022,.046,length(vec2(q.z-1.285,(q.y-1.962)*1.5))),side*smoothstep(.075,.13,1.16+.10*bend.y-q.z+.40*(1.90-q.y))*smoothstep(1.92,1.80,q.y)))*smoothstep(1.02,1.10,q.z);
  coat=mix(coat,vec3(.86,.77,.62),max(belly*(1.0-points*.55),mask*head*.92));
  coat=mix(coat,vec3(.70,.300,.080),points*.60*smoothstep(.12,.30,q.y));
  float n=P.z*6.4+1.5*bend.z+.9*bend.x+.55*sin(q.y*6.5+P.z*2.0),cell=floor(n),u=abs(fract(n)-.5)*2.0,h1=fcH(vec3(cell,4.0,step(0.0,P.x))),h2=fcH(vec3(cell,9.0,step(0.0,P.x)));
  // each stripe hangs from the back like a flame, some of them split, some come up from the belly
  float tall=(q.y-.90-.26*h1)/.34,thick=.40*smoothstep(0.0,1.0,tall)*(.62+.50*h2),up=(1.10+.16*h2-q.y)/.30,thin=.26*smoothstep(0.0,1.0,up)*step(.45,h1)*smoothstep(.72,.86,q.y);
  float e=.05+px*7.0+.03*fine.x,body=1.0-smoothstep(max(thick,thin)-e,max(thick,thin)+e,u+.16*fine.y);
  body*=(1.0-smoothstep(.62,.88,abs(N.z)))*step(.02,max(thick,thin))*(1.0-smoothstep(.10,.0,abs(u-.02)-.02)*step(.62,h2)*smoothstep(1.52,1.30,q.y));
  // rings about the legs, and finer lines on neck and cheeks
  float l=q.y*11.5+1.7*bend.y+.5*sin(atan(P.z,P.x)*2.0),lu=abs(fract(l)-.5)*2.0,lh=fcH(vec3(floor(l),2.0,step(0.0,P.x)+2.0*step(0.0,P.z)));
  float rings=(1.0-smoothstep(.24*lh+.06-e,.24*lh+.06+e,lu+.12*fine.z))*smoothstep(.90,.74,q.y)*smoothstep(.16,.26,q.y)*(1.0-smoothstep(.62,1.0,fract(atan(P.z,abs(P.x))*.7+lh))*.9);
  // on the face: arches across the forehead, one over the other, and strokes on the cheeks
  float c=down*17.0-42.0*abs(P.x)*step(down,.36)+.9*bend.x+.4,cu=abs(fract(c)-.5)*2.0,wide=(.30-.30*smoothstep(.34,.52,down))*(.75+.5*fcH(vec3(floor(c),5.0,1.0))),lines=(1.0-smoothstep(wide-e*.6,wide+e*.6,cu+.10*fine.y))*head*step(.02,wide);
  float black=clamp(mix(body*(1.0-head)*(1.0-points*.9),1.0,rings)+lines,0.0,1.0);
  coat=mix(coat,vec3(.013,.010,.010),black*.96);
  coat*=.88+.24*fcN(P*vec3(60.0,34.0,34.0));
  glow=vec3(1.0,.42,.080)*(1.0-black)*fres*.045;`},

 /* A tree that got up and walked: bark in long ridges, moss wherever rain would lie, and small white flowers in the moss. */
 mossantler:{of:'thorn',gain:.92,rough:.86,metal:.0,sheen:['#cfe0a0',.06],skin:'#2a2118',eye:'#7a5a24',hair:[.85,1.10,.01],legs:[.085,.110,.030],strands:{root:[.040,.058,.014],tip:[.200,.270,.060],glow:.0},paint:`
  vec3 bend=fcV(P*2.8+5.0)-.5,fine=fcV(P*17.0)-.5;vec2 k=fcSkin(P);
  float along=k.x*44.0+4.4*bend.x+1.6*fine.x,ridge=abs(fract(along*.5+fcN(vec3(k.x*11.0,k.y*4.6,4.0))*2.3)-.5)*2.0;
  float crack=smoothstep(.36,.05,ridge)*smoothstep(.34,.66,fcN(vec3(k.x*24.0,k.y*9.0,9.0)))*(1.0-head*.6);crack=max(crack,smoothstep(.10,.02,abs(fract(k.y*8.0+fcN(vec3(k.x*26.0,k.y*3.0,1.0))*3.0)-.5))*smoothstep(.50,.72,fcN(vec3(k.x*13.0,k.y*13.0,6.0)))*.7);
  coat=mix(vec3(.135,.080,.042),vec3(.255,.170,.098),smoothstep(.25,.95,ridge)*(.55+.45*fcN(P*vec3(70.0,16.0,70.0))));
  coat=mix(coat,vec3(.300,.265,.200),smoothstep(.60,.78,fcF(P*5.5+2.0))*.55);
  coat=mix(coat,vec3(.032,.019,.011),crack*.85);
  float wet=fcF(P*vec3(3.1,3.6,3.1)+8.0)+.55*(q.y-1.22)+.16*(fcN(P*21.0)-.5);
  float moss=smoothstep(.55,.66,wet)*(1.0-muzzle)*(1.0-.75*head*smoothstep(1.05,1.16,q.z));
  float low=smoothstep(.50,.30,q.y)*smoothstep(.50,.60,fcF(P*vec3(7.0,5.0,7.0)+1.0));moss=max(moss,low*.9);
  float soft=fcN(P*58.0)*.55+fcN(P*120.0)*.45;
  vec3 green=mix(vec3(.040,.070,.012),vec3(.235,.300,.055),smoothstep(.25,.80,soft));green=mix(green,vec3(.300,.285,.060),smoothstep(.55,.75,fcN(P*6.0+3.0))*.5);
  coat=mix(coat,green,moss);
  vec3 f=fcBloom(k+1.3,15.0,.30,.20,px);float open=moss*smoothstep(1.02,1.14,q.y);
  coat=mix(coat,vec3(.90,.89,.82),f.x*open);coat=mix(coat,vec3(.86,.55,.060),f.y*open);
  vec2 w=fcStar(P+vec3(0.0,sin(uTime*.25)*.02,0.0),11.0,.26,.05,.10,px);
  glow=vec3(.62,1.0,.28)*w.x*moss*(.10+.34*pow(.5+.5*sin(uTime*.8+w.y*50.0),3.0));`},

 /* The inside of a shell, and the sea that comes up to its knees and goes back again. */
 coralhorn:{of:'tide',gain:.84,rough:.24,metal:.03,sheen:['#ffe6ee',.20],skin:'#8a5650',eye:'#3f8f8a',hair:[.72,1.06,.01],legs:[.030,.240,.230],strands:{root:[.86,.52,.46],tip:[.93,.87,.82],glow:.0},paint:`
  vec3 bend=fcV(P*2.3+4.0)-.5,fine=fcV(P*13.0)-.5;
  // a shell grows in rings about one point, here the point of the hip
  float ring=length(vec3(P.x*.7,q.y-1.18,q.z+.52))+.045*bend.x+.006*fine.y,b=fract(ring*13.0),n13=floor(ring*13.0),rib=b*smoothstep(1.0,.90,b);
  vec3 pale=vec3(.93,.845,.775),rose=vec3(.90,.395,.315);
  float pink=.16+.62*rib*(.35+.65*fcH(vec3(n13,2.0,2.0)))+.34*smoothstep(.40,.66,fcN(vec3(ring*3.4,4.0,1.0)))-.10+.60*smoothstep(1.22,.84,q.y+.06*bend.y)+.16*smoothstep(1.34,1.62,q.y);
  coat=mix(pale,rose,clamp(pink-.20*head,0.0,1.0));
  float fan=abs(fract(atan(q.y-1.18,q.z+.52)*13.0+.5*bend.y)-.5)*2.0;coat*=1.0-.10*smoothstep(.45,.0,fan)*smoothstep(.10,.30,ring)*smoothstep(1.15,.55,ring);
  vec3 film=fcFilm(ndv*1.35+ring*.55+bend.z*.7);coat=mix(coat,coat*(.66+.62*film),.16+.40*fres);
  // the water line
  float wave=q.y+.040*sin(q.z*9.0+P.x*7.0+uTime*.55)+.030*sin(q.z*17.0-uTime*.8)+.020*sin(uTime*.45)+.05*fine.x,sea=1.0-smoothstep(.575,.600,wave);
  float deep=smoothstep(.58,.14,q.y),net=pow(1.0-abs(fcN(P*vec3(17.0,11.0,17.0)+vec3(0.0,uTime*.22,0.0))-.5)*2.0,9.0);
  coat=mix(coat,mix(vec3(.115,.500,.440),vec3(.012,.155,.180),deep)+vec3(.10,.24,.20)*net*(1.0-deep),sea);
  float foam=exp(-pow((wave-.604)/.016,2.0))+.55*smoothstep(.52,.64,fcN(P*44.0))*exp(-pow((wave-.570)/.040,2.0));
  coat=mix(coat,vec3(.94,.95,.93),clamp(foam,0.0,1.0));
  // a few pearls that stuck to it
  vec2 p=fcStar(P+2.0,9.0,.34,.05,.085,px);float pearl=p.x*(1.0-sea)*trunk;coat=mix(coat,vec3(.97,.94,.92),pearl);
  glow=vec3(.30,1.0,.86)*net*sea*.085+vec3(1.0,.72,.70)*(fres*.040)+vec3(1.0,.95,.95)*pearl*.10;`},

 /* Resin that ran down a tree a very long time ago: clear, warm, with bubbles, a leaf or two, and the light of that day still in it. */
 amberhorn:{of:'solar',gain:.80,rough:.16,metal:.03,sheen:['#ffe0a0',.20],skin:'#4a2410',eye:'#d08a1c',hair:[.42,1.12,.03],legs:[.60,.270,.050],strands:{root:[.62,.245,.030],tip:[.96,.70,.270],glow:.020},paint:`
  vec3 bend=fcV(P*2.0+7.0)-.5,fine=fcV(P*9.0)-.5;
  float run=q.y*3.0+1.7*bend.x+.25*fine.x+.5*sin(q.z*2.6),lay=fract(run),old=fcH(vec3(floor(run),3.0,8.0)),next=fcH(vec3(floor(run)+1.0,3.0,8.0));
  float deep=clamp(.24+.30*mix(old,next,smoothstep(.55,1.0,lay))+.60*(fcF(P*2.3+vec3(0.0,1.0,0.0))-.30)-.16*smoothstep(.80,1.55,q.y),0.0,1.0);
  coat=mix(vec3(.93,.420,.055),vec3(.235,.052,.006),smoothstep(.10,.72,deep));
  coat=mix(coat,vec3(1.0,.60,.150),exp(-pow((lay-.97)/.030,2.0))*.26*smoothstep(.30,.60,fcN(P*5.0)));
  coat=mix(coat,vec3(.155,.034,.006),points*.78);
  vec2 k=fcSkin(P);vec3 leaf=fcLeaf(k+vec2(3.1,1.2)+.02*bend.xy,4.6,.46,px);float in1=leaf.x*trunk*(1.0-.25*leaf.y);
  coat=mix(coat,vec3(.060,.020,.005),in1*.82);
  // bubbles: a bright rim, and a spark where the light comes in
  vec2 b=fcStar(P+5.0,16.0,.40,.07,.17,px),c=fcStar(P+5.0+vec3(.0,-.0045,.0),16.0,.40,.045,.115,px);
  float rim=clamp(b.x-c.x*.9,0.0,1.0)*(1.0-points*.6);coat=mix(coat,vec3(1.0,.74,.30),rim*.70);
  float day=smoothstep(.40,.74,fcN(P*vec3(1.7,1.3,1.5)+vec3(0.0,-uTime*.045,uTime*.06)));
  glow=vec3(1.0,.46,.075)*((.050+.235*day)*(1.0-deep*.7)*(1.0-in1)*(1.0-points*.7)+rim*.16+fres*.10);`},

 /* A clear night. What looks like dapples are moons: thin ones, half ones and full ones. */
 moonhorn:{of:'moonlit',gain:.80,rough:.36,metal:.10,sheen:['#bcd0ff',.17],skin:'#12141f',eye:'#9db4e8',hair:[.60,1.08,.05],legs:[.52,.58,.70],strands:{root:[.100,.135,.290],tip:[.80,.86,.97],glow:.030},paint:`
  vec3 bend=fcV(P*2.4+3.0)-.5;vec2 k=fcSkin(P);
  coat=mix(vec3(.009,.012,.036),vec3(.024,.036,.098),smoothstep(.62,1.55,q.y+.18*bend.x));
  coat+=vec3(.030,.040,.085)*smoothstep(.45,.75,fcF(P*vec3(2.2,3.0,2.0)+6.0));
  // silver rises from the hooves, and lies on the face
  float frost=1.0-smoothstep(.34,.70,q.y+.16*(fcF(P*7.0)-.5));coat=mix(coat,vec3(.50,.56,.68),frost*.86);coat=mix(coat,vec3(.34,.40,.56),head*smoothstep(.030,.012,abs(P.x))*smoothstep(1.08,1.18,q.z)*.75);
  // each moon is cut out of a ball, so it stays round wherever the skin turns; a second ball is its shadow
  vec4 m=fcMoon(P+.04,7.4,.66,px);float lit=m.x,dark=m.y,halo=m.z,sea=m.w;
  float where=smoothstep(.82,1.02,q.y)*(1.0-smoothstep(.70,1.02,q.z+.30*(q.y-1.5)));lit*=where;dark*=where;halo*=where;float disc=max(lit,dark);
  coat=mix(coat,vec3(.050,.072,.165),dark*.60);coat+=vec3(.045,.060,.120)*halo;coat=mix(coat,mix(vec3(.38,.44,.57),vec3(.74,.79,.88),smoothstep(.28,.62,sea)),lit);
  vec2 s=fcStar(P,24.0,.50,.035,.095,px);float star=s.x*(1.0-disc)*(1.0-frost)*smoothstep(.60,.90,q.y)*(.55+.45*sin(uTime*(.6+s.y)+s.y*60.0));
  coat+=vec3(.70,.78,1.0)*star*.5;
  glow=vec3(.66,.78,1.0)*(lit*(.130+.060*sin(uTime*.5+P.z*5.0+P.y*3.0))+halo*.022+star*.60+fres*.030);`},

 /* The good-luck horse of old stories: golden scales, a back of jade, cream plates under the belly and clouds about the feet. */
 kirin:{of:'glimmer',gain:.86,rough:.27,metal:.38,sheen:['#fff0b8',.18],skin:'#4a3018',eye:'#d8a020',hair:[.48,1.12,.05],legs:[.80,.200,.030],strands:{root:[.52,.030,.014],tip:[1.0,.52,.085],glow:.045},paint:`
  vec3 bend=fcV(P*2.5+2.0)-.5;vec2 k=fcSkin(P);
  float back=smoothstep(1.34,1.44,q.y+.05*bend.x)*(1.0-smoothstep(.72,.98,q.z)),neck=smoothstep(.50,.80,q.z)*(1.0-head);back=max(back,neck*smoothstep(.10,.30,q.y-1.28-.62*(q.z-.62)));
  /* three looks a third of a picture point apart, so that the edge of a scale has no steps */
  float n=13.5;vec2 kx=dFdx(k)*.33,ky=dFdy(k)*.33;float s=(fcScale((k-kx-ky*.3)*vec2(n,n*1.12))+fcScale((k+kx-ky*.3)*vec2(n,n*1.12))+fcScale((k+ky)*vec2(n,n*1.12)))/3.0,see=smoothstep(.62,.16,px*n),small=fcScale(k*vec2(27.0,30.0)+3.0),face=head*(1.0-smoothstep(1.00,1.16,q.z));
  s=mix(s,small,max(smoothstep(.95,.80,q.y),face));
  float plate=smoothstep(.88,.94,q.y)*(1.0-.0*head),rim=(1.0-smoothstep(.02,.20+px*n,s))*see,mid=smoothstep(.10,.85,s);
  vec3 gold=mix(vec3(.360,.098,.006),vec3(1.0,.455,.045),mid),jade=mix(vec3(.006,.070,.050),vec3(.045,.330,.215),mid);
  coat=mix(gold,jade,back);
  coat=mix(coat,mix(vec3(.150,.045,.006),vec3(1.0,.64,.170),back),rim*.85);
  // cream plates under the belly and down the throat
  float low=smoothstep(1.02,.93,q.y+.03*bend.y)*smoothstep(.74,.84,q.y)*(1.0-smoothstep(.10,.24,abs(P.x))*.55),row=fract(q.z*9.0),line=smoothstep(.10,.0,min(row,1.0-row));
  coat=mix(coat,mix(vec3(.93,.68,.33),vec3(.46,.20,.04),line*.7),low*.9);
  // jade legs with golden clouds curling up them
  float leg=1.0-smoothstep(.60,.74,q.y+.07*sin(q.z*13.0+P.x*9.0)+.05*bend.z);vec2 c=vec2(atan(P.z,abs(P.x))*.9+bend.x,q.y*6.2-.0*uTime);
  vec2 cg=c*vec2(1.6,1.0),cc=floor(cg),cf=fract(cg)-.5;cf.x*=(fcH(vec3(cc,2.0))<.5?1.0:-1.0);float cr=length(cf),ca=atan(cf.y,cf.x)/6.2832,curl=abs(fract(cr*3.4-ca)-.5)*2.0;
  float cloud=smoothstep(.55,.80,curl)*smoothstep(.50,.42,cr);
  coat=mix(coat,mix(vec3(.014,.150,.105),vec3(.050,.330,.230),fcN(P*9.0)),leg);coat=mix(coat,vec3(1.0,.540,.110),max(cloud*leg,exp(-pow((leg-.5)/.28,2.0))*step(.02,leg)*step(leg,.98)));
  coat=mix(coat,vec3(.98,.470,.060),head*smoothstep(1.00,1.18,q.z)*(.50+.36*muzzle));
  float walk=pow(.5+.5*sin(k.x*2.4+q.y*1.4-uTime*.8),12.0);
  glow=vec3(1.0,.62,.16)*(rim*back*(.05+.30*walk)+(1.0-back)*mid*walk*.085*(1.0-leg)+cloud*leg*(.06+.22*walk)+fres*.05);`},
 /* the twelve guests of the year */
 ...MONTH_COATS,
};
