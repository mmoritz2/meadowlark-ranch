/* Trousers, boots and gloves that go with every top.
   They are worked into the cloth, the leather and the skin the rider already wears: each kind is drawn in the
   metres of the rider's own rest pose, so it bends with the knee, and changing it asks for no new shader and no
   new file. Trousers and boots can have any colour (`col` is the one a kind is shown and first put on in); gloves
   bring their own two colours.
   Both riders use it: the girl in rider-rain109.mjs, the boy in rider-model.js. */
export const RIDER_LEGS=[
 {id:'none',label:'Riding breeches',cost:0},
 {id:'grip',label:'Grip seat',cost:0},
 {id:'jeans',label:'Blue jeans',cost:0,col:'#46658c'},
 {id:'cord',label:'Corduroy',cost:4,col:'#8a6238'},
 {id:'stripe',label:'Side stripe',cost:4,col:'#2f3440'},
 {id:'check',label:'Tartan',cost:6,col:'#4d6350'},
 {id:'quilt',label:'Winter quilt',cost:6,col:'#4b5878'},
 {id:'patch',label:'Heart patches',cost:8,col:'#7d95b0'},
 {id:'bloom',label:'Stitched flowers',cost:10,col:'#434f6c'},
 {id:'pinto',label:'Pinto patches',cost:12,col:'#8a5632'},
 {id:'stars',label:'Starry night',cost:14,col:'#2b3358'},
];
export const RIDER_FEET=[
 {id:'none',label:'Tall boots',cost:0},
 {id:'field',label:'Laced boots',cost:0},
 {id:'chaps',label:'Half chaps',cost:0},
 {id:'hunt',label:'Tan tops',cost:5},
 {id:'western',label:'Western stitch',cost:8},
 {id:'daisy',label:'Daisy wellies',cost:8},
 {id:'winter',label:'Winter boots',cost:10},
 {id:'star',label:'Gold stars',cost:14},
];
export const RIDER_HANDS=[
 {id:'none',label:'No gloves',cost:0},
 {id:'black',label:'Black leather',kind:1,a:'#24211f',b:'#4a4440',cost:0},
 {id:'tan',label:'Tan leather',kind:1,a:'#9a6337',b:'#e0b27c',cost:0},
 {id:'white',label:'Show white',kind:1,a:'#e9e4da',b:'#b9b2a4',cost:4},
 {id:'crochet',label:'Crochet backs',kind:2,a:'#efe6d2',b:'#8c5a34',cost:5},
 {id:'knit',label:'Snowflake knit',kind:3,a:'#a8322f',b:'#f2ede2',cost:5},
 {id:'mint',label:'Mint stripes',kind:4,a:'#8fc7ad',b:'#f4efe2',cost:4},
 {id:'wool',label:'Fingerless wool',kind:5,a:'#7d7f86',b:'#5d5f66',cost:5},
 {id:'heart',label:'Rose hearts',kind:6,a:'#d1738c',b:'#fbe3e6',cost:8},
 {id:'stars',label:'Night stars',kind:7,a:'#27305c',b:'#f3cf6a',cost:12},
];
const at=(list,id)=>Math.max(0,list.findIndex(o=>o.id===id));
export const mixFit=r=>({legs:RIDER_LEGS[at(RIDER_LEGS,r?.legs)].id,feet:RIDER_FEET[at(RIDER_FEET,r?.feet)].id,hands:RIDER_HANDS[at(RIDER_HANDS,r?.hands)].id});

/* ---- small drawing helpers, shared by all three ------------------------------------------------------------ */
const TOOLS=`
float mxHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float mxNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(mxHash(i),mxHash(i+vec3(1,0,0)),f.x),mix(mxHash(i+vec3(0,1,0)),mxHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(mxHash(i+vec3(0,0,1)),mxHash(i+vec3(1,0,1)),f.x),mix(mxHash(i+vec3(0,1,1)),mxHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float mxLine(float d,float w,float px){return 1.-smoothstep(w,w+max(px,.00012),abs(d));}
float mxFill(float d,float px){return 1.-smoothstep(-max(px,.00012)*.5,max(px,.00012)*.5,d);}
float mxStar(vec2 p,float r){const vec2 k1=vec2(.809017,-.587785),k2=vec2(-.809017,-.587785);p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=r;vec2 ba=.46*vec2(.587785,.809017)-vec2(0.,1.);float h=clamp(dot(p,ba)/dot(ba,ba),0.,r);return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);}
float mxHeart(vec2 q,float r){q/=r;q.x=abs(q.x);q.y+=.45;float d=q.y+q.x>1.?length(q-vec2(.25,.75))-.35355:min(length(q-vec2(0.,1.)),length(q-.5*max(q.x+q.y,0.)))*sign(q.x-q.y);return d*r;}
float mxFlower(vec2 q,float r,float n){float a=atan(q.x,q.y);return length(q)-r*(.62+.38*abs(cos(a*n*.5)));}
vec3 mxBump(vec3 n,vec3 eye,float h){vec3 dx=dFdx(eye),dy=dFdy(eye),rx=cross(dy,n),ry=cross(n,dx);float d=dot(dx,rx);if(abs(d)<1e-13)return n;return normalize(abs(d)*n-sign(d)*(dFdx(h)*rx+dFdy(h)*ry));}
`;

/* ---- trousers ---------------------------------------------------------------------------------------------- */
/* sx is the distance from the middle, so both legs are drawn as mirror pictures and meet at the seam. */
const LEGS=`
void mixWear(inout vec3 c,inout float rough,inout float high,vec3 p,float px){
 if(uMixKind<.5)return;
 float sx=abs(p.x);vec2 mid=vec2(mix(.132,.112,smoothstep(.45,.85,p.y)),mix(-.058,-.028,smoothstep(.45,.80,p.y)));
 vec2 d=vec2(sx,p.z)-mid;float a=atan(d.x,d.y),r=.074,u=a*r,v=p.y,out90=(a-1.5708)*r;
 vec2 box=abs(d.x)>abs(d.y)?vec2(p.z,v):vec2(sx,v);   // small things are laid on from the front and from the side
 vec3 pale=mix(c,vec3(.86,.81,.72),.72),deep=c*.46;
 if(uMixKind<1.5){   // a seat of silicone dots: inside of the leg and behind
  vec2 q=normalize(d+1e-5);float inner=-q.x*.92-q.y*mix(.10,.80,smoothstep(.70,.86,p.y)),area=smoothstep(.30,.34,inner)*smoothstep(.40,.43,p.y)*(1.-smoothstep(.985,1.0,p.y));
  vec2 g=vec2(u,v)/.0085;g.x+=.5*mod(floor(g.y),2.);vec2 f=(fract(g)-.5)*.0085;float dotted=mxFill(length(f)-.0026,px)*(1.-smoothstep(.0025,.007,px));
  c=mix(c,deep*1.15,area*.72);c=mix(c,deep*.55,area*dotted*.75);rough=mix(rough,.46,area*dotted);high+=area*dotted*.0004+area*.0003;
  float edge=mxLine(inner-.32,.012,px*13.)*smoothstep(.40,.43,p.y)*(1.-smoothstep(.985,1.,p.y));c=mix(c,deep,edge*.5);
 }else if(uMixKind<2.5){   // denim: a slanting weave, worn pale on the thigh, copper thread
  float fade=1.-smoothstep(.0004,.0016,px),tw=sin((u+v)*5200.);float cloud=mxNoise(p*vec3(26.,18.,26.))*.6+mxNoise(p*vec3(90.,60.,90.))*.4;
  float worn=exp(-pow((v-.74)/.13,2.))*smoothstep(.2,.95,cos(a*.9))*.75+exp(-pow((v-.52)/.05,2.))*smoothstep(.3,.95,cos(a))*.55;
  c*=.80+.34*cloud;c=mix(c,mix(c,vec3(.70,.77,.84),.62),clamp(worn*(.55+.6*cloud),0.,1.)*.62);c*=1.+.16*tw*fade;rough=.92;high+=tw*fade*.00005;
  float seam=mxLine(out90,.0010,px),st=(mxLine(out90-.0045,.00055,px)+mxLine(out90+.0045,.00055,px))*step(.32,fract(v/.0042));
  float pocket=length(vec2(sx-.186,v-1.035)*vec2(1.,.92))-.072,front=step(0.,p.z+.01);float arc=(mxLine(pocket,.0006,px)+mxLine(pocket-.0042,.0006,px))*front*step(.09,sx)*step(.955,v)*step(a,1.45);
  vec2 b=vec2(sx-.092,v-.945);float back=step(p.z,-.03),bag=max(abs(b.x)-.046,max(b.y-.052,-b.y-.050+abs(b.x)*.32));arc+=(mxLine(bag,.0007,px)+mxLine(bag+.0040,.0005,px)+mxLine(b.y-.012-.014*cos(b.x*75.),.0006,px)*step(bag,-.006))*back;
  c*=1.-.45*seam;vec3 thread=vec3(.68,.38,.13);c=mix(c,thread,clamp((st+arc)*(1.-.75*smoothstep(.0010,.0030,px)),0.,1.)*.85);high-=seam*.0004;high+=(back*step(bag,0.))*.0006;
 }else if(uMixKind<3.5){   // corduroy: soft ribs from hip to boot
  float n=floor(6.28319/ (.0050/r)),w=a/6.28319*n,rib=.5+.5*cos(w*6.28319),fade=1.-smoothstep(.0012,.0034,px);float nap=mxNoise(p*vec3(60.,14.,60.));
  c*=mix(1.,.62+.50*rib,fade*.9);c*=.90+.22*nap;rough=.95;high+=rib*.0007*fade;
 }else if(uMixKind<4.5){   // a stripe down the outer seam, piped on both sides
  float band=mxFill(abs(out90)-.0105,px),pipe=mxLine(abs(out90)-.0125,.0013,px);c=mix(c,pale,band);c=mix(c,deep*.8,pipe);high+=band*.0004+pipe*.0007;
 }else if(uMixKind<5.5){   // tartan
  float n=7.,x=a/6.28319*n,y=v/.0664;vec2 f=fract(vec2(x,y)),e=vec2(px*n/(6.28319*r),px/.0664)+.004;
  vec2 wide=smoothstep(vec2(.10)-e,vec2(.10)+e,f)*(1.-smoothstep(vec2(.46)-e,vec2(.46)+e,f)),thin=smoothstep(vec2(.255)-e,vec2(.255)+e,f)*(1.-smoothstep(vec2(.305)-e,vec2(.305)+e,f)),lone=smoothstep(vec2(.715)-e,vec2(.715)+e,f)*(1.-smoothstep(vec2(.755)-e,vec2(.755)+e,f));
  float tw=.5+.5*sin((u-v)*4300.);tw=mix(.5,tw,1.-smoothstep(.0005,.0018,px));
  c=mix(c,deep*.9,(wide.x+wide.y)*.42);c=mix(c,pale,(thin.x*tw+thin.y*(1.-tw))*.85);c=mix(c,vec3(.72,.16,.13),(lone.x*tw+lone.y*(1.-tw))*.80);rough=.90;
 }else if(uMixKind<6.5){   // quilted for the winter
  float n=7.,x=a/6.28319*n,y=v/.0664;vec2 g=vec2(x+y,x-y),f=abs(fract(g)-.5);float s=.5-max(f.x,f.y),puff=1.-exp(-s*9.);
  c*=.70+.36*puff;float st=mxLine(s*.047,.0007,px);c=mix(c,deep*.8,st*.55);rough=.62;high+=puff*.0038;
 }else if(uMixKind<7.5){   // a heart sewn on each knee, a small one on the outside of the leg
  vec2 k=vec2(a*r,v-.655),k2=vec2(out90,v-.800);float h=mxHeart(k,.042),h2=mxHeart(k2,.026),in1=mxFill(h,px),in2=mxFill(h2,px);
  float st=mxLine(h+.0040,.0008,px)*step(.35,fract(atan(k.x,k.y)*9.))+mxLine(h2+.0036,.0007,px)*step(.35,fract(atan(k2.x,k2.y)*6.));
  float gx=.5+.5*sin(u*900.),gy=.5+.5*sin(v*900.),gf=1.-smoothstep(.0008,.0030,px);vec3 cloth=mix(vec3(.80,.22,.26),vec3(.96,.88,.84),mix(.32,(gx+gy)*.42,gf));
  float both=clamp(in1+in2,0.,1.);c=mix(c,cloth,both);c=mix(c,vec3(.97,.93,.85),clamp(st,0.,1.)*.9);high+=both*.0011;rough=mix(rough,.92,both);
 }else if(uMixKind<8.5){   // flowers stitched up the outside
  float stem=out90-.009*sin(v*46.),on=smoothstep(.672,.680,v)*(1.-smoothstep(.985,.995,v));float th=.5+.5*sin((u*1.2+v)*3300.);th=mix(.5,th,1.-smoothstep(.0004,.0014,px));
  float green=mxLine(stem,.0013,px)*on;vec3 leaf=vec3(.24,.42,.22);c=mix(c,leaf*(.8+.4*th),green);high+=green*.0005;
  for(int i=0;i<2;i++){float o=float(i)*.5,k=floor(v/.050+o),y=(fract(v/.050+o)-.5)*.050,side=mod(k+float(i),2.)*2.-1.,yy=(k+.5-o)*.050,x=out90-.009*sin(yy*46.)-side*.0135;float ok=step(.685,yy)*step(yy,.985);
   vec2 q=vec2(x,y);float big=.0105+.004*mxHash(vec3(k,float(i),3.)),fl=mxFlower(q,big,5.),in1=mxFill(fl,px)*ok,pick=mxHash(vec3(k,float(i),7.));vec3 petal=pick<.34?vec3(.86,.33,.42):pick<.67?vec3(.94,.78,.36):vec3(.93,.90,.86);
   vec2 lf=q-vec2(-side*.022,.006);float le=length(lf*vec2(.55,1.35))-.0052;c=mix(c,leaf*(.8+.4*th),mxFill(le,px)*ok);
   c=mix(c,petal*(.82+.30*th),in1);c=mix(c,vec3(.62,.36,.10),mxFill(length(q)-big*.24,px)*ok);high+=in1*(.0007+.0002*th);}
 }else if(uMixKind<9.5){   // big white patches, as on a pinto
  vec3 q=vec3(p.x*13.,v*10.5,p.z*13.)+vec3(4.,1.,7.);float m=mxNoise(q)*.62+mxNoise(q*2.3+5.)*.27+mxNoise(q*9.)*.11,e=max(px*7.,.006),w=smoothstep(.52-e,.52+e,m);
  c=mix(c,vec3(.88,.86,.81)*(.93+.10*mxNoise(p*70.)),w);c*=1.-.25*(1.-smoothstep(0.,.018,abs(m-.52)))*(1.-w);
 }else{   // a night sky: tiny stars, thicker towards the boot
  float t=smoothstep(1.02,.55,v);c=mix(c,vec3(.050,.065,.16),.80);c=mix(c,vec3(.17,.10,.27),smoothstep(.45,.8,mxNoise(p*vec3(11.,8.,11.)))*.7);rough=.70;
  for(int i=0;i<2;i++){float s=i==0?.040:.0150;vec2 g=box/s+float(i)*7.3+(abs(d.x)>abs(d.y)?17.:0.),ip=floor(g),f=(fract(g)-.5)*s;float h1=mxHash(vec3(ip,2.+float(i))),h2=mxHash(vec3(ip,9.+float(i)));f-=(vec2(h1,h2)-.5)*s*.45;float R=s*(i==0?.20:.075)*(.7+.6*h2),on=step(i==0?.45:.70-.40*t,h1);
   float st=(i==0?mxFill(mxStar(f,R),px):mxFill(length(f)-R,px))*on;st*=min(1.,R*2.2/max(px,1e-5));c=mix(c,i==0?vec3(.95,.78,.36):vec3(.86,.89,.98),st);}
 }
}`;

/* ---- boots: angle and height come from the boot itself (rider-boot98-finish.js) ----------------------------- */
const FEET=`
void mixWear(inout vec3 c,inout float rough,inout float high,vec3 p,float px){
 if(uMixKind<.5)return;
 float y=vRidingBootBind.y,top=uRidingBootTop,a=atan(vRidingBootLocal.x,vRidingBootLocal.z),u=a*.056,z=vRidingBootBind.z;
 float sole=max(1.-smoothstep(.011,.014,y),(1.-smoothstep(-.027,-.012,z))*(1.-smoothstep(.027,.032,y)));
 vec3 hide=uRidingBoot,old=c;float shaft=smoothstep(.150,.156,y);
 if(uMixKind<1.5){   // laces over the instep
  float w=.017+.006*smoothstep(.10,.22,y),on=smoothstep(.088,.092,y)*(1.-smoothstep(.232,.236,y))*step(abs(a),1.5);float tongue=mxFill(abs(u)-w*.62,px)*on,flap=mxLine(abs(u)-w*.62,.0009,px)*on;
  float k=y/.0165,f=fract(k)-.5;float cross1=mxLine((abs(f)*.0165-(w*.75-abs(u))*.40),.0011,px)*step(abs(u),w*.78)*on;float eye=mxFill(length(vec2(abs(u)-w*.80,f*.0165))-.0021,px)*on;
  c=mix(c,hide*.62,tongue*.7);c=mix(c,hide*.45,flap);c=mix(c,mix(hide,vec3(.62,.50,.34),.55)*1.1,cross1);c=mix(c,vec3(.58,.46,.26),eye);high+=cross1*.0011-tongue*.0006+eye*.0004;rough=mix(rough,.72,cross1);
 }else if(uMixKind<2.5){   // suede half chaps over a short boot
  float on=smoothstep(.132,.135,y-.010*cos(a));float nap=mxNoise(p*420.)*.6+mxNoise(p*140.)*.4;vec3 s=mix(hide,vec3(dot(hide,vec3(.33))),.12)*(1.18+.30*(nap-.5))+.012;
  float el=mxFill(abs(u-.088)-.010,px),rib=.5+.5*sin(y*2600.);rib=mix(.5,rib,1.-smoothstep(.0006,.002,px));s=mix(s,hide*(.40+.25*rib),el);float st=(mxLine(abs(u-.088)-.0125,.0006,px)+mxLine(y-(top-.008),.0006,px)+mxLine(y-.010*cos(a)-.1375,.0006,px))*step(.35,fract((y+u)/.0042));s=mix(s,mix(hide,vec3(.80,.72,.58),.55),st);
  c=mix(c,s,on);rough=mix(rough,.95,on);high+=on*.0012;c*=1.-.35*mxLine(y-.010*cos(a)-.1335,.0012,px);
 }else if(uMixKind<3.5){   // turned-over tops of tan leather
  float on=smoothstep(top-.088,top-.0875,y);float worn=mxNoise(p*42.);vec3 tan1=vec3(.52,.30,.145)*(.85+.32*worn);float st=mxLine(y-(top-.0835),.0006,px)*step(.35,fract(a*14.));
  c=mix(c,tan1,on);c=mix(c,vec3(.86,.74,.55),st);c*=1.-.45*mxLine(y-(top-.0885),.0012,px);high+=on*.0011;rough=mix(rough,.50,on);
 }else if(uMixKind<4.5){   // rows of stitching in flames
  float s=0.;for(int i=0;i<4;i++){float k=float(i)*.0125;s+=mxLine(y-(.250+k+.105*pow(abs(cos(a)),1.6)-.030*abs(sin(a*3.))),.00085,px);s+=mxLine(y-(.505-k-.090*pow(abs(cos(a)),1.4)+.022*abs(sin(a*3.))),.00085,px)*step(y,top-.012);}
  float st=step(.22,fract((y*1.3+u)/.0036));s=clamp(s,0.,1.)*mix(1.,st,1.-smoothstep(.0004,.0014,px));vec3 inlay=mix(hide*1.55+.05,vec3(.74,.55,.33),.22);
  float field=smoothstep(.0,.0008,y-(.250+.105*pow(abs(cos(a)),1.6)-.030*abs(sin(a*3.))))*smoothstep(.0,.0008,(.505-.0375-.090*pow(abs(cos(a)),1.4)+.022*abs(sin(a*3.)))-y+.0375);c=mix(c,inlay,field*.55*(1.-sole));
  float wing=z-(.052+.030*abs(sin(a*2.2))),tip=smoothstep(0.,.0008,wing)*(1.-smoothstep(.085,.095,y));c=mix(c,hide*.55,tip*.65*(1.-sole));s+=(mxLine(wing-.003,.0004,px*.5)+mxLine(wing-.0062,.0004,px*.5))*(1.-smoothstep(.085,.095,y))*step(.022,y);
  c=mix(c,vec3(.90,.80,.62),clamp(s,0.,1.)*(1.-sole)*.92);high+=s*.0005;
 }else if(uMixKind<5.5){   // rubber boots with daisies
  vec3 rub=mix(hide,vec3(.16,.42,.50),.72);c=mix(rub*(.96+.08*mxNoise(p*20.)),vec3(.86,.80,.66),max(sole,1.-smoothstep(.026,.028,y)));float rim=smoothstep(top-.020,top-.0195,y);c=mix(c,vec3(.90,.72,.28),rim);
  for(int i=0;i<2;i++){float n=8.,o=float(i)*.5;vec2 g=vec2(a/6.28319*n+o,y/.050+o),ip=floor(g),f=fract(g)-.5;ip.x=mod(ip.x,n);float h=mxHash(vec3(ip,3.+float(i))),h2=mxHash(vec3(ip,8.+float(i)));vec2 q=(f-(vec2(h,h2)-.5)*.28)*vec2(6.28319/n*.056,.050);float R=.0115+.0035*h;float ok=step(.16,h2)*smoothstep(.060,.066,(ip.y+.5-o)*.050)*step((ip.y+.5-o)*.050,top-.036);
   float cs=cos(h*6.),sn=sin(h*6.);q=mat2(cs,-sn,sn,cs)*q;float fl=mxFill(mxFlower(q,R,9.),px)*ok;c=mix(c,vec3(.95,.94,.90)*(.80+.20*smoothstep(0.,R,length(q))),fl);c=mix(c,vec3(.93,.68,.14),mxFill(length(q)-R*.30,px)*ok);}
  rough=mix(.20,.55,sole);high+=rim*.0014+(1.-smoothstep(.026,.028,y))*.0010;
 }else if(uMixKind<6.5){   // padded for the snow, wool at the top
  float n=8.,yy=y/.0415;vec2 f=vec2(fract(a/6.28319*n),fract(yy));float s=min(f.y,1.-f.y),puff=(1.-exp(-s*7.))*shaft,wool=smoothstep(top-.062,top-.056,y+.006*mxNoise(p*170.));
  c=mix(c,hide*1.12+.012,shaft);c*=mix(1.,.62+.42*puff,shaft);rough=mix(rough,.58,shaft);high+=puff*.0052;
  float curl=mxNoise(p*150.)*.62+mxNoise(p*330.)*.38;c=mix(c,vec3(.90,.85,.76)*(.62+.52*curl),wool);rough=mix(rough,.98,wool);high+=wool*(.0035+.0034*curl);
  float strap=mxFill(abs(y-.172)-.0085,px);c=mix(c,hide*.45,strap);c=mix(c,vec3(.70,.62,.46),mxLine(max(abs(u-.070)-.010,abs(y-.172)-.0105),.0016,px));high+=strap*.0012;
 }else{   // gold stars
  for(int i=0;i<2;i++){float n=i==0?6.:9.,s=i==0?.060:.038,o=float(i)*.37;vec2 g=vec2(a/6.28319*n+o,y/s+o),ip=floor(g),f=fract(g)-.5;ip.x=mod(ip.x,n);float h=mxHash(vec3(ip,4.+float(i))),h2=mxHash(vec3(ip,6.+float(i)));float cy=(ip.y+.5-o)*s,ok=step(i==0?.30:.55,h2)*step(.165,cy)*step(cy,top-.026);
   vec2 q=(f-(vec2(h,h2)-.5)*.30)*vec2(6.28319/n*.056,s);float cs=cos(h*3.),sn=sin(h*3.);q=mat2(cs,-sn,sn,cs)*q;float R=(i==0?.0125:.0062)*(.8+.4*h),st=mxFill(mxStar(q,R),px)*ok;c=mix(c,vec3(.86,.60,.20)*(.85+.3*mxNoise(p*90.)),st);rough=mix(rough,.24,st);high+=st*.0005;}
  float rim=mxLine(y-(top-.012),.0032,px);c=mix(c,vec3(.80,.55,.18),rim);rough=mix(rough,.26,rim);
 }
 c=mix(c,old,uMixKind>4.5&&uMixKind<5.5?0.:sole);
}`;

/* ---- gloves: the hands lie along x in the rest pose, thumb forward, palm down ------------------------------- */
const HANDS=`
void mixWear(inout vec3 c,inout float rough,inout float high,vec3 p,float px){
 if(uMixKind<.5)return;
 float x=(abs(p.x)-uMixWrist)/uMixSize,n=uMixKind;if(x<0.||(n>4.5&&n<5.5&&x>uMixTips))return;
 vec3 A=uMixA,B=uMixB,g=A;float palm=smoothstep(.10,.45,uMixPalm*vMixNormal.y),z=uMixMid+(p.z-uMixMid)/uMixSize,cuff=1.-smoothstep(.0225,.0235,x);
 float rr=.62,hh=0.;
 if(n<1.5){   // leather: three rows of stitching on the back, seams between the fingers, a strap at the wrist
  float worn=mxNoise(p*62.)*.6+mxNoise(p*190.)*.4;g=A*(.84+.34*worn);rr=mix(.40,.58,worn);
  float s=0.;for(int i=0;i<3;i++){float zz=uMixMid+float(i-1)*.0185;s+=mxLine(z-zz-(x-.06)*.10*float(i-1),.0008,px)*smoothstep(.045,.050,x)*(1.-smoothstep(.092,.097,x));}
  s*=1.-palm;float st=(mxLine(x-.0205,.0006,px)+mxLine(x-.0030,.0006,px))*step(.35,fract((z+p.y)/.0036));g=mix(g,B,clamp(s+st,0.,1.)*.8);hh+=s*.0008;
  float strap=mxFill(abs(x-.0300)-.0052,px);g=mix(g,A*.72,strap*(1.-palm));hh+=strap*.0009;
  float fold=mxNoise(vec3(x*150.,p.y*40.,z*50.));hh+=(fold-.5)*.0009;g*=1.-.18*smoothstep(.62,.85,fold);
 }else if(n<2.5){   // an openwork back and a leather palm
  vec2 q=vec2(x,z)/.0046;q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-.5;float hole=1.-smoothstep(.17,.17+max(.08,px/.0046),length(f)),far=1.-smoothstep(.0012,.0035,px);
  vec3 net=mix(A*(.86+.20*smoothstep(.2,.5,length(f))),c*.80,hole*far*.92);float rib=.5+.5*sin(z*2100.+p.y*2100.);net=mix(net,A*(.70+.34*mix(.5,rib,far)),cuff);
  float worn=mxNoise(p*70.);vec3 hide=B*(.82+.36*worn);g=mix(net,hide,palm);rr=mix(.92,.55,palm);hh+=(1.-hole*far)*.0011*(1.-palm)+palm*.0010;
 }else if(n<3.5){   // knitted, with a snowflake and a row of small trees
  float far=1.-smoothstep(.0009,.0028,px),v1=abs(fract(z/.0036)-.5),kn=.5+.5*sin((x/.0030+v1*1.6)*6.28319);g=A*(1.-.24*(1.-kn)*far);hh+=kn*far*.0005;rr=.97;
  vec2 q=floor((vec2(x-.070,z-uMixMid)+.0009)/.0018)*.0018;float ang=atan(q.x,q.y),k=1.0472;ang=abs(mod(ang+k*.5,k)-k*.5);float R=length(q),arm=R*sin(ang),flake=step(R,.021)*max(step(arm,.0013),max(step(abs(R*cos(ang)-.0125-arm),.0012)*step(arm,.0062),step(R,.0032)));
  g=mix(g,B*(1.-.18*(1.-kn)*far),flake*(1.-palm));float zig=step(abs(fract((z+p.y)/.0108)-.5)*.0108,(x-.027)*.9)*step(.027,x)*step(x,.0345);g=mix(g,B,zig);float rib=.5+.5*sin((z+p.y)*1900.);g=mix(g,B*(.70+.32*mix(.5,rib,far)),cuff);hh+=cuff*rib*far*.0008;
 }else if(n<4.5){   // stripes round hand and fingers
  float w=.0125,f=fract(x/w),e=px/w+.02,s=smoothstep(.5-e,.5+e,f)*(1.-smoothstep(1.-e,1.,f));float far=1.-smoothstep(.0009,.0028,px),kn=.5+.5*sin(z*2400.)*sin(x*2400.);g=mix(A,B,s)*(1.-.13*(1.-kn)*far);rr=.95;hh+=kn*far*.0003;g=mix(g,A*.86,cuff);
 }else if(n<5.5){   // wool without finger tips
  float far=1.-smoothstep(.0009,.0028,px),v1=abs(fract(z/.0042)-.5),kn=.5+.5*sin((x/.0034+v1*1.6)*6.28319),fl=mxNoise(p*260.);g=mix(A,B,.35*fl)*(1.-.30*(1.-kn)*far);rr=.98;hh+=kn*far*.0006;float edge=smoothstep(uMixTips-.0055,uMixTips-.005,x);float rib=.5+.5*sin((z+p.y)*1900.);g=mix(g,B*(.72+.40*mix(.5,rib,far)),max(cuff,edge));hh+=max(cuff,edge)*.0008;
 }else{   // hearts, or stars, embroidered on the back
  float worn=mxNoise(p*80.);g=A*(.88+.22*worn);rr=.80;vec2 q=vec2(z-uMixMid,.066-x);float d=n<6.5?mxHeart(q,.0175):mxStar(q,.0165),in1=mxFill(d,px),th=.5+.5*sin((q.x+q.y)*3600.);th=mix(.5,th,1.-smoothstep(.0004,.0014,px));
  vec2 s=vec2(x,z)/.0125,ip=floor(s),f=(fract(s)-.5)*.0125;float h=mxHash(vec3(ip,3.)),tiny=mxFill(length(f-(vec2(h,mxHash(vec3(ip,5.)))-.5)*.006)-.0011,px)*step(.45,h)*step(.026,x)*step(.005,d);g=mix(g,B,tiny*.85);
  g=mix(g,B*(.80+.28*th),in1*(1.-palm));hh+=in1*(1.-palm)*.0008;float rib=.5+.5*sin((z+p.y)*2100.);g=mix(g,mix(A,B,.5)*(.78+.3*rib),cuff);
 }
 float hem=1.-smoothstep(.0,.0016,x);g*=1.-.45*hem;c=g;rough=rr;high+=hh;
}`;

const CODE={legs:LEGS,feet:FEET,hands:HANDS},finished=new WeakSet();
/** Works one of the three into a material. The kind is a uniform, so a change never waits for a shader. */
export function mixInto(material,part,uniforms){
 if(!material?.isMeshStandardMaterial||finished.has(material))return false;finished.add(material);
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey(),hands=part==='hands';
 material.onBeforeCompile=shader=>{
  previous.call(material,shader);
  const into=(stage,mark,text)=>{if(!shader[stage].includes(mark))throw Error('Rider mix marker missing: '+mark);shader[stage]=shader[stage].replace(mark,text);};
  Object.assign(shader.uniforms,uniforms[part]);
  into('vertexShader','#include <common>','#include <common>\nvarying vec3 vMix;'+(hands?'varying vec3 vMixNormal;uniform float uMixKind,uMixWrist,uMixTips,uMixSize;':''));
  into('vertexShader','#include <begin_vertex>','#include <begin_vertex>\nvMix=position;'+(hands?'vMixNormal=normal;if(uMixKind>.5){float mxOn=smoothstep(uMixWrist-.001,uMixWrist+.004,abs(position.x));if(uMixKind>4.5&&uMixKind<5.5)mxOn*=1.-smoothstep(uMixTips-.002,uMixTips+.002,(abs(position.x)-uMixWrist)/uMixSize);transformed+=normal*(uMixKind<1.5?.0011:.0017)*mxOn;}':''));
  into('fragmentShader','#include <common>','#include <common>\nvarying vec3 vMix;uniform float uMixKind;float mxHigh=0.,mxRough=-1.;\n'+(hands?'varying vec3 vMixNormal;uniform float uMixWrist,uMixTips,uMixSize,uMixMid,uMixPalm;uniform vec3 uMixA,uMixB;':''));
  into('fragmentShader','void main() {',TOOLS+CODE[part]+'\nvoid main() {');   // last of all: the boots' own measures are declared by then
  into('fragmentShader','#include <color_fragment>','#include <color_fragment>\n{float px=max(length(dFdx(vMix)),length(dFdy(vMix)));mixWear(diffuseColor.rgb,mxRough,mxHigh,vMix,px);}\n');
  into('fragmentShader','#include <metalnessmap_fragment>','if(mxRough>=0.)roughnessFactor=mxRough;\n#include <metalnessmap_fragment>');
  into('fragmentShader','#include <clearcoat_normal_fragment_begin>','if(uMixKind>.5){float px=max(length(dFdx(vMix)),length(dFdy(vMix)));normal=mxBump(normal,-vViewPosition,mxHigh*(1.-smoothstep(.0008,.0045,px)));}\n#include <clearcoat_normal_fragment_begin>');
 };
 material.customProgramCacheKey=()=>key+'-mix1-'+part;material.needsUpdate=true;return true;
}

/** The three uniforms of one rider, and what the look asks for. */
export function createMix(T,{wrist=.588,mid=-.046,tips=.150,size=1,palm=-1}={}){
 const uniforms={legs:{uMixKind:{value:0}},feet:{uMixKind:{value:0}},hands:{uMixKind:{value:0},uMixWrist:{value:wrist},uMixTips:{value:tips},uMixMid:{value:mid},uMixSize:{value:size},uMixPalm:{value:palm},uMixA:{value:new T.Color()},uMixB:{value:new T.Color()}}};
 function wear(look){const f=mixFit(look),h=RIDER_HANDS[at(RIDER_HANDS,f.hands)];
  uniforms.legs.uMixKind.value=at(RIDER_LEGS,f.legs);uniforms.feet.uMixKind.value=at(RIDER_FEET,f.feet);uniforms.hands.uMixKind.value=h.kind||0;if(h.kind){uniforms.hands.uMixA.value.set(h.a);uniforms.hands.uMixB.value.set(h.b);}return f;}
 return {uniforms,wear,legs:m=>mixInto(m,'legs',uniforms),feet:m=>mixInto(m,'feet',uniforms),hands:m=>mixInto(m,'hands',uniforms)};
}
