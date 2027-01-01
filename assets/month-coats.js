/* The coats of the twelve guests of the year: one horse for every month, each with a picture of its own that nobody can mistake.
 *
 * Written like the other own coats (own-magic-coats.js):  P  metres on the standing horse,  q  the same on a horse of 1.6 m,  px  the size
 * of a screen pixel; colours are linear. `more`: drawing tools that only this one coat needs, so no other coat has to carry them. */

/* a heart with its point at the origin, about one high: below 0 inside */
const HEART=`float fcHeart(vec2 p){p.x=abs(p.x);if(p.y+p.x>1.0)return length(p-vec2(.25,.75))-.35355;vec2 a=p-vec2(0.0,1.0),b=p-.5*max(p.x+p.y,0.0);return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y);}
`;

export const MONTH_COATS={
 /* January. A window on the coldest morning of the year: night outside, and on the glass the ferns that nobody ever planted. */
 fernfrost:{of:'ice',gain:.78,rough:.24,metal:.03,sheen:['#cfe6ff',.18],skin:'#1a2230',eye:'#8fc6ea',hair:[.62,1.10,.03],legs:[.70,.80,.90],strands:{root:[.13,.27,.48],tip:[.90,.96,1.0],glow:.018},more:`
/* one fern of ice in each cell of a grid, every one leaning another way: 1 on the ice */
float fcFern(vec2 p,float n,float density,float px){
 vec2 g=p*n,c=floor(g),d=g-c-.5;if(fcH(vec3(c,4.9))>density)return 0.0;
 float a=(fcH(vec3(c,12.7))-.5)*2.3,e=px*n;vec2 k=vec2(cos(a)*d.x+sin(a)*d.y,cos(a)*d.y-sin(a)*d.x);k.y+=.47;
 k.x-=(fcH(vec3(c,23.1))-.5)*.66*k.y*k.y;float u=k.y/.95,v=abs(k.x);if(u<0.0||u>1.0)return 0.0;
 float reach=.30*smoothstep(-.02,.34,u)*pow(1.0-u,.62)*(.82+.36*fcH(vec3(c,31.0)))+.003,t=(u-v*.50-v*v*1.15)*15.0+step(0.0,k.x)*.5,i=floor(t),side=abs(fract(t)-.5),len=reach*(.70+.30*fcH(vec3(i,c)));
 float w=.36*sqrt(clamp(1.0-v/len,0.0,1.0))*(.42+.58*abs(fract(v*36.0+side*1.6)-.5)*2.0);
 float leaf=(1.0-smoothstep(w-.04,w+.07+e*15.0,side))*(1.0-smoothstep(len-e,len+e+.004,v)),stem=1.0-smoothstep(.006,.011+e,v);
 return max(leaf*(.62+.38*smoothstep(.16,.02,side)),stem)*min(1.0,.055/(e+.0001));}
`,paint:`
  vec3 bend=fcV(q*2.4+3.0)-.5;vec2 k=fcSkin(q);float e=px*uFcScale;
  coat=mix(vec3(.040,.085,.165),vec3(.008,.015,.046),smoothstep(.70,1.50,q.y+.14*bend.x));
  coat+=vec3(.022,.050,.085)*smoothstep(.45,.75,fcF(q*vec3(2.2,3.0,2.0)+6.0));
  // the ferns grow up from below: thick about the legs, large and single on the side, thin on the back
  float low=clamp((1.46-q.y+.34*(fcN(q*2.6+4.0)-.5))/.80,0.0,1.0);
  float a=max(fcFern(k+vec2(.10,.06),2.5,.92,e),fcFern(k+vec2(.33,.26),2.9,.80,e)),b=fcFern(k+vec2(.37,.21),4.6,.85,e),c=max(fcFern(k+vec2(1.13,.67),7.6,.85,e),fcFern(k+vec2(4.1,.37),8.3,.7,e)),d=fcFern(k+vec2(2.3,1.9),13.0,.9,e);
  float ice=max(a*(.62+.38*low),max(b*smoothstep(.10,.45,low)*.9,max(c*smoothstep(.34,.72,low)*.85,d*smoothstep(.55,.95,low)*.8)))*(1.0-head*.5);
  float rime=1.0-smoothstep(.22,.62,q.y+.18*(fcF(q*vec3(8.0,4.0,8.0))-.5));rime=max(rime,head*smoothstep(.050,.016,abs(q.x))*smoothstep(1.06,1.20,q.z)*.9);
  coat=mix(coat,vec3(.090,.170,.290),low*.35);
  coat=mix(coat,vec3(.78,.88,.97),clamp(ice*.92,0.0,1.0));coat=mix(coat,vec3(.74,.84,.93)*(.84+.26*fcN(q*vec3(60.0,40.0,60.0))),rime*.9);
  vec2 g=fcStar(P,62.0,.32,.05,.10,px);float glint=g.x*max(ice,rime)*pow(max(0.0,sin(g.y*43.0+dot(normalize(vViewPosition),vec3(17.0,23.0,11.0)))),6.0);
  coat+=vec3(.6)*glint;glow=vec3(.70,.88,1.0)*(glint*.6+ice*.022+fres*.03);`},

 /* February. Somebody wrote a whole letter and then did not know where to send it. */
 lovenote:{of:'pearl',gain:.88,rough:.62,metal:0,sheen:['#fff0dc',.13],skin:'#6a4a44',eye:'#5a3a2c',hair:[.60,1.08,.01],legs:[.86,.80,.70],strands:{root:[.34,.010,.022],tip:[.90,.150,.190],glow:.0},more:HEART+`
/* lines of handwriting: nobody can read them, and everybody knows what they say */
float fcPen(vec2 p,float h,float px){
 float row=floor(p.y/h),y=fract(p.y/h)-.30,x=p.x/h+fcH(vec3(row,3.0,7.0))*9.0-y*.34,at=x/.235,e=px/h,best=9.0;
 float word=fcN(vec3(floor(at)*.33+row*5.3,row*2.7,1.0));
 for(int i=-5;i<6;i++){
  float a=at+float(i)*.20,b=a+.20;vec2 A,B;
  for(int j=0;j<2;j++){float s=j==0?a:b,n=floor(s),f=s-n,k=fcH(vec3(n,row,4.0)),q=fcH(vec3(n,row,8.0)),tall=k>.80?.60:k<.13?-.34:k<.34?.13:.20+.09*q,loop=q<.52?.0:.24+.16*k;
   vec2 v=vec2(s-loop*sin(6.28319*f)*(tall>.5?.72:1.0),tall*(.5-.5*cos(6.28319*f)));if(j==0)A=v;else B=v;}
  vec2 w=vec2(at,y)-A,d=B-A;w.x*=.235;d.x*=.235;best=min(best,length(w-d*clamp(dot(w,d)/dot(d,d),0.0,1.0)));}
 return (1.0-smoothstep(.017,.030+e,best))*step(.33,word)*min(1.0,.055/(e+.0001));}
`,paint:`
  vec3 bend=fcV(q*3.0+5.0)-.5;vec2 k=fcSkin(q);float e=px*uFcScale,way=q.x<0.0?1.0:-1.0;
  coat=mix(vec3(.80,.66,.45),vec3(.92,.82,.64),smoothstep(.70,1.50,q.y+.2*bend.x));
  coat*=.95+.10*fcN(q*vec3(9.0,70.0,70.0));coat=mix(coat,vec3(.60,.43,.26),smoothstep(.56,.80,fcF(q*3.4+2.0))*.30);
  float side=smoothstep(.86,.94,q.y+.02*bend.y)*(1.0-head)*smoothstep(-.84,-.78,q.z);
  vec2 m=vec2((q.z+.555)*way,q.y-1.200),t=vec2((q.z-.560)*way,q.y-1.195);float sealAt=length(m),round=.094+.016*(fcN(vec3(normalize(m+.0001)*2.2,4.0))-.5)+.007*bend.z,lat=smoothstep(.07,.12,abs(q.x));
  float seal=(1.0-smoothstep(round-.002,round+.002+e,sealAt))*lat;
  // the stamp: white with little teeth, and a green field with a heart in it
  vec2 s=abs(t)-vec2(.082,.104);float teeth=.0055*cos(t.x*383.0)*step(s.x,s.y)+.0055*cos(t.y*362.0)*step(s.y,s.x),out1=max(s.x,s.y)+teeth,stamp=(1.0-smoothstep(-.001,.001+e,out1))*lat,field=1.0-smoothstep(-.016,-.015+e,max(s.x,s.y));
  vec2 pm=vec2(.560-.118-q.z,q.y-1.262);float ring=length(pm),post=max(max(fcLine(abs(ring-.082),.0034,.002+e),fcLine(abs(ring-.056),.0026,.002+e)),fcLine(abs(abs(pm.y+.008*sin(pm.x*52.0))-.018),.0034,.002+e)*step(.082,pm.x)*step(pm.x,.300));post=max(post,fcLine(abs(abs(pm.y+.008*sin(pm.x*52.0))-.054),.0034,.002+e)*step(.064,pm.x)*step(pm.x,.300));
  float pen=fcPen(vec2(k.x*way,k.y+.008*bend.x),.096,e)*side*(1.0-seal)*(1.0-stamp);
  coat=mix(coat,vec3(.016,.026,.115),pen*.88);
  coat=mix(coat,vec3(.90,.885,.84),stamp);vec3 green=mix(vec3(.020,.190,.200),vec3(.060,.330,.300),smoothstep(-.09,.09,t.y)*(.7+.5*fcN(vec3(t*90.0,1.0))));coat=mix(coat,green,field*stamp);
  float love=fcHeart(t/.092+vec2(0.0,.56));coat=mix(coat,vec3(.80,.045,.070),(1.0-smoothstep(-.02,.02+e*12.0,love))*stamp);
  coat=mix(coat,vec3(.055,.050,.080),post*.95*lat*(.62+.5*fcN(q*60.0))*(1.0-seal));
  // the wax: thick, with a rim that was pressed up, and the heart of the ring in it
  float press=fcHeart(m/.072+vec2(0.0,.56)),rim=exp(-pow((sealAt-.074)/.008,2.0)),in1=1.0-smoothstep(-.03,.03,press),edge=exp(-press*press*190.0);
  vec3 wax=vec3(.420,.010,.018)*(.82+.30*fcN(q*40.0));wax*=1.0+.55*rim*(m.y>0.0?1.0:-.5);wax=mix(wax,wax*.62,in1*.55);wax+=vec3(.34,.060,.060)*edge*smoothstep(-.06,.05,-m.y)*.7;wax*=1.0-.5*edge*smoothstep(-.02,.06,m.y);
  coat*=1.0-.34*exp(-pow(max(sealAt-round,0.0)/.016,2.0))*lat*(1.0-seal);coat=mix(coat,wax,seal);
  // the edge of the envelope about its feet: red, white, blue, white
  float band=smoothstep(.15,.16,q.y)*(1.0-smoothstep(.45,.46,q.y)),r=fract((q.y+.9*q.z*way)*7.0),soft=e*9.0+.02;
  float red=smoothstep(0.0,soft,r)*(1.0-smoothstep(.25,.25+soft,r)),blue=smoothstep(.50,.50+soft,r)*(1.0-smoothstep(.75,.75+soft,r));
  coat=mix(coat,vec3(.66,.030,.045),red*band);coat=mix(coat,vec3(.020,.085,.360),blue*band);
  coat=mix(coat,vec3(.70,.47,.42),muzzle*.45);
  glow=vec3(1.0,.30,.25)*fres*.012;`},

 /* March. The first day with enough wind, and a kite that will not come down. */
 kitetail:{of:'aurora',gain:.84,rough:.44,metal:.02,sheen:['#f0f8ff',.16],skin:'#4a5662',eye:'#3f6fa8',hair:[.62,1.10,.01],legs:[.86,.90,.94],strands:{root:[.82,.060,.040],tip:[1.0,.66,.080],glow:.0},more:`
vec3 fcSilk(float i){return i<.5?vec3(.86,.050,.045):i<1.5?vec3(1.0,.560,.030):i<2.5?vec3(.020,.420,.230):vec3(.420,.050,.460);}
`,paint:`
  vec3 bend=fcV(q*vec3(1.9,2.6,1.7)+2.0)-.5;float e=px*uFcScale,lat=smoothstep(.060,.110,abs(q.x));
  coat=mix(vec3(.46,.67,.84),vec3(.085,.285,.620),smoothstep(.72,1.56,q.y+.10*bend.x));
  // white clouds in a hurry, flat below
  vec3 w=vec3(q.x*1.6,q.y*3.4,q.z*1.9-uTime*.030);float puff=fcF(w+.5*bend)+.13*(fcN(q*vec3(16.0,22.0,14.0))-.5),cloud=smoothstep(.50,.64,puff),lit=clamp((puff-fcF(w+.5*bend+vec3(0.0,.30,0.0)))*3.2+.55,0.0,1.0);
  coat=mix(coat,mix(vec3(.56,.66,.78),vec3(.96,.97,.98),lit),cloud*.92*smoothstep(.56,.78,q.y));
  float leg=1.0-smoothstep(.60,.80,q.y);coat=mix(coat,vec3(.88,.91,.94),max(leg,head*.55));
  // four ribbons stream along its side from the kite on the hip
  float run=q.z+.516,on=step(.0,run)*step(run,1.24)*lat;vec3 silk=vec3(0.0);float have=0.0,shade=0.0;
  for(float i=0.0;i<3.5;i+=1.0){
   float wave=(.020+.085*smoothstep(0.0,.55,run))*sin(run*(7.0+i*1.3)+i*2.1-uTime*(1.0+.13*i)),y=1.103+.125*smoothstep(0.0,.34,run)+(i-1.5)*.105*smoothstep(0.0,.50,run)+.34*max(run-.66,0.0)+wave;
   float turn=cos(run*(11.0+i*2.3)+i*1.7-uTime*.8),half1=(.0045+.0200*abs(turn))*smoothstep(1.24,.70,run),d=abs(q.y-y),in1=(1.0-smoothstep(half1,half1+e+.0015,d))*on;
   silk=mix(silk,fcSilk(i)*(.50+.62*abs(turn))*(turn>0.0?1.0:.66),in1);have=max(have,in1);shade=max(shade,(1.0-smoothstep(half1,half1+.020*smoothstep(1.24,1.0,run),abs(q.y-y+.012)))*on);
   // little bows, as on every good kite
   float b=(fract(run*3.1+i*.31)-.5)/3.1,v=q.y-y,bow=(1.0-smoothstep(.0,.0015+e,abs(v)-abs(b)*1.05-.003))*(1.0-smoothstep(.030,.031+e,abs(b)))*on*step(.10,run)*(mod(i,2.0)<.5?1.0:0.0);
   silk=mix(silk,fcSilk(mod(i+1.0,4.0))*(.72+.9*abs(b)/.034),bow);have=max(have,bow);}
  coat*=1.0-.30*shade*(1.0-have);coat=mix(coat,silk,have);
  // the kite
  vec2 m=vec2(q.z+.575,q.y-1.235);float tilt=.42;m=vec2(cos(tilt)*m.x+sin(tilt)*m.y,cos(tilt)*m.y-sin(tilt)*m.x);float tall=m.y>.045?.118:.190,wide=.112,dk=abs(m.x)/wide+abs(m.y-.045)/tall,kite=(1.0-smoothstep(.985,1.0+e*9.0,dk))*lat;
  float q4=(m.x>0.0?1.0:0.0)+(m.y>.045?2.0:0.0);vec3 cloth=q4<.5?vec3(1.0,.600,.040):q4<1.5?vec3(.84,.050,.045):q4<2.5?vec3(.040,.330,.620):vec3(.040,.450,.240);
  cloth*=.86+.22*fcN(q*vec3(120.0,150.0,150.0))+.14*smoothstep(0.0,1.0,dk);float spar=max(fcLine(abs(m.x),.0022,.0015+e),fcLine(abs(m.y-.045),.0022,.0015+e));cloth=mix(cloth,vec3(.20,.100,.045),spar);cloth=mix(cloth,cloth*.55,smoothstep(.93,.97,dk));
  coat*=1.0-.28*(1.0-smoothstep(1.0,1.16,dk))*lat*(1.0-kite);coat=mix(coat,cloth,kite);
  // and a ribbon wound about each leg
  vec2 at=q.z>0.0?vec2(abs(q.x)-.18,q.z-.69):vec2(abs(q.x)-.145,q.z+.79);float coil=fract(atan(at.y,at.x)/6.28319*(q.x<0.0?-1.0:1.0)+q.y*6.2),c2=abs(coil-.5),wound=(1.0-smoothstep(.14,.14+e*7.0+.01,c2))*smoothstep(.13,.15,q.y)*(1.0-smoothstep(.56,.60,q.y));
  float who=(q.z>0.0?0.0:2.0)+(q.x>0.0?1.0:0.0);coat=mix(coat,fcSilk(who)*(.70+.5*(1.0-c2/.14)),wound);
  coat=mix(coat,vec3(.58,.62,.68),muzzle*.45);glow=vec3(.55,.75,1.0)*fres*.015;`},

 /* April. It rains, and nobody is happier about that. */
 puddlejumper:{of:'tide',gain:.82,rough:.27,metal:.05,sheen:['#dceaf4',.17],skin:'#2a3038',eye:'#5a7486',hair:[.55,1.12,.01],legs:[.150,.090,.052],strands:{root:[.060,.085,.115],tip:[.62,.72,.80],glow:.0},more:`
/* rings where drops have just fallen, one after the other in each cell of a grid: above 0 on the wave, below 0 in front of and behind it */
float fcRings(vec2 p,float n,float t,float seed,float px){
 vec2 g=p*n,c=floor(g);float h=fcH(vec3(c,seed)),when=t*.20+h,T=fract(when),no=floor(when);
 vec2 at=c+.42+.16*vec2(fcH(vec3(c,seed+no*3.1+1.0)),fcH(vec3(c,seed+no*3.1+2.0)));float d=length(g-at)*2.3,e=px*n*2.3;if(d>1.0)return 0.0;
 float R=.06+T*.90,a=pow(1.0-T,.8)*smoothstep(1.0,.80,d)*(.55+.45*h);
 return (cos((d-R)*36.0)*exp(-pow((d-R)*7.5,2.0)))*a*min(1.0,.10/(e+.0001));}
`,paint:`
  vec3 bend=fcV(q*2.5+7.0)-.5;vec2 k=fcSkin(q);float e=px*uFcScale,up=smoothstep(.80,1.55,q.y+.12*bend.x);
  float dap=fcDap(vec3(k,.3)+.05*bend,8.5);
  coat=mix(vec3(.105,.150,.200),vec3(.265,.345,.420),up);coat=mix(coat,vec3(.49,.57,.64),smoothstep(.62,.20,dap)*trunk*.62);
  coat=mix(coat,vec3(.42,.49,.56),head*.55);
  float r=fcRings(k,4.2,uTime,3.0,e)+fcRings(k+vec2(.13,.11),5.3,uTime*1.1+.4,13.0,e)+.8*fcRings(k+vec2(.31,.17),7.7,uTime*1.25+.8,29.0,e),on=smoothstep(.72,.90,q.y)*(1.0-head*.8);
  coat*=1.0-.55*max(-r,0.0)*on*1.6;coat=mix(coat,vec3(.93,.97,1.0),clamp(max(r,0.0)*on*1.25,0.0,.92));
  // mud to the knees, and splashes as high as it could manage
  float line=q.y+.10*(fcF(q*vec3(7.0,3.0,7.0)+1.0)-.5)+.035*bend.y,mud=1.0-smoothstep(.56,.600,line+.05*(fcN(q*vec3(19.0,7.0,19.0))-.5));
  vec2 s1=fcStar(q*vec3(1.0,.62,1.0),13.0,.80,.10,.25,e),s2=fcStar(q*vec3(1.0,.70,1.0)+4.0,27.0,.78,.12,.28,e);float fall=clamp((1.34-q.y)/.66,0.0,1.0);
  float spot=max(step(1.0-fall*.95,s1.y)*s1.x,step(1.0-fall*.95,s2.y)*s2.x);mud=max(mud,spot*(1.0-head));
  float wet=fcN(q*vec3(26.0,12.0,26.0));coat=mix(coat,mix(vec3(.074,.038,.018),vec3(.200,.116,.058),wet),mud*.97);
  coat*=1.0-.30*mud*smoothstep(.5,.8,fcN(q*vec3(44.0,26.0,44.0)+5.0));
  coat=mix(coat,vec3(.120,.140,.165),muzzle*.6);
  glow=vec3(.70,.88,1.0)*(max(r,0.0)*on*.035+fres*.022);`},

 /* May. A green shade under the trees, long leaves, and if you are very quiet you hear the bells. */
 maybell:{of:'petal',gain:.80,rough:.46,metal:0,sheen:['#e6ffd8',.13],skin:'#2f3a24',eye:'#5f7a34',hair:[.66,1.08,.01],legs:[.86,.90,.80],strands:{root:[.100,.240,.060],tip:[.94,.97,.88],glow:.0},more:`
/* lilies of the valley, one bent stem with its bells in each cell of a grid: x the bell, y the stem, z light and shade on the bell */
vec3 fcBells(vec2 p,float n,float density,float seed,float px){
 vec2 g=p*n;g.y+=.5*mod(floor(g.x),2.0)+.34*fcH(vec3(floor(g.x),seed,5.0));vec2 c=floor(g),f=g-c;if(fcH(vec3(c,seed))>density)return vec3(0.0);if(fcH(vec3(c,seed+3.0))<.5)f.x=1.0-f.x;float e=px*n,tall=.92+.16*fcH(vec3(c,seed+5.0));
 f.y/=tall;vec2 mid=vec2(.60,.50),d=f-mid;float R=.40,a=atan(d.y,d.x),arc=step(.36,a)*step(a,2.95),stem=fcLine(abs(length(d)-R),.0085,.007+e)*arc;
 stem=max(stem,fcLine(abs(f.x-.205-.05*(f.y-.5)),.0095,.007+e)*step(f.y,.58)*step(.02,f.y));vec3 o=vec3(0.0,stem,0.0);
 for(int i=0;i<6;i++){float k=float(i),b=2.52-k*.385,s=.096*(1.0-.095*k);vec2 top=mid+R*vec2(cos(b),sin(b)),at=f-top-vec2(.012,-.040-s);
  o.y=max(o.y,fcLine(abs(at.x-.10*(s-at.y)*0.0),.005,.005+e)*step(s*.8,at.y)*step(at.y,s+.042));
  vec2 m=at/s;if(abs(m.x)>1.25||abs(m.y)>1.2)continue;float w=.66*pow(clamp(1.0-pow(max(m.y+.05,0.0)/1.03,2.0),0.0,1.0),.42)-.05*exp(-pow((m.y+.45)/.20,2.0))+.20*smoothstep(-.45,-.95,m.y),foot=-.96+.17*abs(sin(m.x*3.7));
  float bell=(1.0-smoothstep(w-.02,w+e/s+.02,abs(m.x)))*smoothstep(foot-e/s,foot+.03,m.y);if(bell>.02)o=vec3(max(o.x,bell),o.y*(1.0-bell),mix(o.z,clamp(.74-.44*m.x-.50*m.x*m.x+.16*m.y-.34*smoothstep(-.60,-.80,m.y)*smoothstep(.55,.20,abs(m.x)),0.0,1.0),bell));}
 return o;}
`,paint:`
  vec3 bend=fcV(q*2.3+4.0)-.5;vec2 k=fcSkin(q);float e=px*uFcScale;
  coat=mix(vec3(.010,.036,.014),vec3(.030,.090,.030),smoothstep(.60,1.50,q.y+.16*bend.x));
  // broad leaves that stand up, one before the other, with fine ribs all along
  vec2 up=vec2(k.y*.94+.26*k.x*0.0,k.x)+.016*bend.xy;
  for(float i=0.0;i<2.5;i+=1.0){vec2 a=up+vec2(.17*i,.043*i+.02*i);a.y+=.22*(a.x-1.1)*(i-1.0);float leaf=fcSpear(a,vec2(.66,.150),.90,.47,e);
   float rib=.5+.5*cos(a.y*310.0),fresh=fcH(vec3(floor(a.y/.150),i,7.0));vec3 g=mix(vec3(.034,.140,.034),vec3(.120,.320,.070),clamp(.18+.45*fresh+.25*i*.5+.30*(fcN(vec3(a*6.0,i))-.5),0.0,1.0));g*=.80+.26*rib*smoothstep(.0045,.0012,e)+.10;
   coat=mix(coat*(1.0-.38*leaf),g,leaf*smoothstep(.40,.60,q.y));}
  coat=mix(coat,vec3(.060,.170,.045),head*.72);
  float on=smoothstep(.80,.94,q.y)*(1.0-head);
  for(float i=0.0;i<2.5;i+=1.0){vec3 b=fcBells(k+vec2(.137*i,.093*i),3.2+.45*i,.58,11.0+i*7.0,e);coat*=1.0-.25*b.x*on;coat=mix(coat,vec3(.215,.42,.120),b.y*on);coat=mix(coat,mix(vec3(.30,.44,.28),vec3(.97,.98,.94),b.z),b.x*on);}
  float leg=1.0-smoothstep(.40,.66,q.y+.08*bend.y);coat=mix(coat,vec3(.86,.90,.80),leg*.92);
  coat=mix(coat,vec3(.90,.93,.86),head*smoothstep(.046,.018,abs(q.x)+.010*bend.z)*smoothstep(1.05,1.18,q.z)*.94);
  coat=mix(coat,vec3(.46,.52,.38),muzzle*.45);coat*=.92+.16*fcN(q*vec3(60.0,34.0,34.0));
  glow=vec3(.80,1.0,.66)*fres*.016;`},

 /* June. Small, red and sweet, with the seeds still on. */
 wildstrawberry:{of:'petal',gain:.84,rough:.24,metal:.02,sheen:['#ffd0c0',.15],skin:'#7a2c2a',eye:'#4f5a1c',hair:[.62,1.10,.01],legs:[.90,.86,.78],strands:{root:[.028,.120,.020],tip:[.285,.540,.090],glow:.0},paint:`
  vec3 bend=fcV(q*2.4+8.0)-.5;vec2 k=fcSkin(q);float e=px*uFcScale;
  coat=mix(vec3(.84,.060,.040),vec3(.52,.010,.016),smoothstep(.80,1.40,q.y+.20*bend.x));coat=mix(coat,vec3(.93,.34,.24),smoothstep(1.02,.80,q.y+.06*bend.y)*.66);
  // the seeds sit in small hollows, in rows that cross
  float n=14.5,see=smoothstep(.42,.12,e*n);vec2 g=k*vec2(n,n*.92)+.10*bend.xy;float row=floor(g.y);g.x+=mod(row,2.0)*.5;vec2 f=fract(g)-.5;f.y+=.02;float id=fcH(vec3(floor(g.x),row,2.0));f+=.10*(id-.5);
  float hollow=1.0-smoothstep(.10,.36,length(f*vec2(1.25,.95))),rim=exp(-pow((length(f*vec2(1.25,.95)+vec2(0.0,.05))-.36)/.07,2.0))*smoothstep(-.10,.30,-f.y),seed=1.0-smoothstep(.0,.03+e*n,length(f*vec2(1.0,.58+.55*f.y))-.085);
  float skinOn=smoothstep(.62,.78,q.y)*(1.0-smoothstep(1.30,1.42,q.z));coat*=1.0-.42*hollow*see*skinOn;coat+=vec3(.26,.075,.060)*rim*see*skinOn;
  coat=mix(coat,mix(vec3(.62,.300,.040),vec3(.98,.74,.240),smoothstep(-.10,.09,f.y)),seed*skinOn*smoothstep(.95,.35,e*n));
  // the green star it once hung by lies over its back
  float tri=1.0-abs(fract(q.z*4.3+.10*bend.x)-.5)*2.0,tri2=1.0-abs(fract(q.z*4.3+.5+.16*bend.z)-.5)*2.0,back=smoothstep(1.24,1.34,q.y)*(1.0-smoothstep(.52,.74,q.z)),x=abs(q.x)*1.15+(1.58-q.y)*.55;
  float sepal=max(1.0-smoothstep(-.002,.003+e,x-.045-.215*pow(tri,1.35)),1.0-smoothstep(-.002,.003+e,x-.035-.150*pow(tri2,1.35)))*back,line=fcLine(abs(tri-1.0),.03,.05)*.5+.35*fcN(vec3(q.z*60.0,x*9.0,1.0)),shade=(1.0-smoothstep(0.0,.030,x-.045-.215*pow(tri,1.35)))*back;
  coat*=1.0-.38*shade*(1.0-sepal);coat=mix(coat,mix(vec3(.040,.150,.022),vec3(.190,.420,.060),clamp(line+.25*tri,0.0,1.0)),sepal);
  // white flowers about chest and neck: next month's strawberries
  vec3 b=fcBloom(k+1.7,7.2,.40,.36,e);float where=step(.5*fract(b.z*7.3)+.28,smoothstep(.10,.62,q.z))*(1.0-head)*smoothstep(.80,.92,q.y);coat*=1.0-.24*b.x*where;coat=mix(coat,vec3(.95,.94,.90),b.x*where);coat=mix(coat,vec3(.86,.58,.060),b.y*where);
  float leg=1.0-smoothstep(.44,.66,q.y+.09*bend.y);coat=mix(coat,vec3(.90,.855,.78),leg);coat=mix(coat,vec3(.92,.56,.46),smoothstep(1.34,1.46,q.z)*.70);
  vec2 at=vec2(q.z-1.330,q.y-1.900),st=vec2(q.x,dot(at,vec2(-.49,.87)));float far=length(st)/.050,petal=.66+.34*pow(abs(cos(atan(st.y,st.x)*2.5+1.5708*.0)),.6),brow=(1.0-smoothstep(petal-.05,petal+.05+e*20.0,far))*smoothstep(-.050,-.030,dot(at,vec2(.87,.49)));
  coat*=1.0-.25*(1.0-smoothstep(petal,petal+.4,far))*step(1.0,q.z);coat=mix(coat,vec3(.95,.94,.90),brow);coat=mix(coat,vec3(.86,.58,.060),brow*(1.0-smoothstep(.26,.32+e*20.0,far)));
  glow=vec3(1.0,.20,.12)*fres*.020;`},

 /* July. As tall as a barn door, and it turns its face to the sun all day long. */
 bigsunflower:{of:'solar',gain:.82,rough:.52,metal:0,sheen:['#ffe8a0',.13],skin:'#4a3318',eye:'#7a5220',hair:[.58,1.12,.01],legs:[.90,.56,.090],strands:{root:[.62,.240,.020],tip:[1.0,.72,.150],glow:.0},more:`
/* one sunflower about the middle of a place: x the petals, y the disc, z light and shade, w how far out */
vec4 fcSunOne(vec2 d,float id,float e){
 float l=length(d);if(l>1.05)return vec4(0.0,0.0,0.0,l);float a=atan(d.y,d.x)/6.28319+id,n=17.0+floor(id*5.0),p1=abs(fract(a*n)-.5)*2.0,p2=abs(fract(a*n+.5)-.5)*2.0;
 float long1=.44+.55*pow(max(1.0-pow(p1,1.9),0.0),.72)*(.88+.12*fcH(vec3(floor(a*n),id,1.0))),long2=.40+.50*pow(max(1.0-pow(p2,1.9),0.0),.72),front=1.0-smoothstep(long1-e,long1+e,l),behind=1.0-smoothstep(long2-e,long2+e,l);
 float ray=smoothstep(.30,1.0,l),lit=front>.5?.66+.34*(1.0-p1)+.14*ray-.34*smoothstep(.62,1.0,p1)-.10*smoothstep(.10,.0,p1):.40+.16*(1.0-p2)+.12*ray;
 return vec4(max(front,behind),1.0-smoothstep(.40-e,.40+e,l),lit*(.62+.38*smoothstep(.38,.60,l)),l);}
`,paint:`
  vec3 bend=fcV(q*2.2+5.0)-.5;vec2 k=fcSkin(q);float e=px*uFcScale;
  coat=mix(vec3(.030,.078,.016),vec3(.085,.190,.034),smoothstep(.60,1.40,q.y+.2*bend.x));
  for(float i=0.0;i<1.5;i+=1.0){vec3 l=fcLeaf(k+vec2(1.3+2.1*i,.7+1.4*i),3.9+.8*i,.95,e);coat*=1.0-.30*l.x;coat=mix(coat,mix(vec3(.060,.170,.026),vec3(.155,.330,.060),clamp(l.z*.7+.5*l.y,0.0,1.0)),l.x*.95);}
  coat=mix(coat,vec3(.150,.280,.070),(1.0-smoothstep(.62,.84,q.y))*.8);
  // the flowers stand close together; the nearer one hides the other
  float n=3.05;vec2 g=k*n+vec2(.20,.36),c=floor(g-.5);float over=-1.0;vec4 f=vec4(0.0);float id=0.0,near=9.0;
  for(float i=0.0;i<1.5;i+=1.0)for(float j=0.0;j<1.5;j+=1.0){vec2 b=c+vec2(i,j);float h=fcH(vec3(b,5.0)),s=.44+.24*fcH(vec3(b,8.0));vec2 d=(g-b-.5-.20*(vec2(fcH(vec3(b,1.0)),fcH(vec3(b,2.0)))-.5))/s;
   vec4 o=fcSunOne(d,h,e*n/s*.8+.008);near=min(near,o.w);if(o.x>.5&&h>over){over=h;f=o;id=h;g=g;}}
  float on=smoothstep(.74,.86,q.y)*(1.0-head);
  coat*=1.0-.45*(1.0-smoothstep(.96,1.16,near))*on;
  vec3 gold=mix(vec3(.74,.215,.004),vec3(1.0,.560,.014),clamp(f.z*1.1-.25,0.0,1.0))*clamp(f.z*.95+.10,0.0,1.1);
  coat=mix(coat,gold,f.x*on);
  // the seeds turn in two ways at once
  float l=max(f.w,.001),seeds=fcN(q*vec3(150.0,210.0,210.0)),ringy=.5+.5*sin(l*88.0);vec3 disc=mix(vec3(.300,.165,.030),vec3(.060,.022,.008),smoothstep(.05,.22,l));disc=mix(disc,vec3(.290,.110,.016),smoothstep(.27,.37,l));disc*=.55+.55*seeds+.35*ringy;
  coat=mix(coat,disc,f.y*on*f.x);
  coat=mix(coat,mix(vec3(.80,.330,.012),vec3(1.0,.540,.034),fcN(q*6.0)),max(head,1.0-smoothstep(.34,.52,q.y+.06*bend.y)));
  coat=mix(coat,vec3(.300,.160,.050),muzzle*.72);glow=vec3(1.0,.70,.16)*(f.x*on*.018+fres*.02);`},

 /* August. Lie down in the barley and look up: there, and there, and there! You have to be quick with your wishes. */
 wishingstar:{of:'galaxy',gain:.74,rough:.38,metal:.05,sheen:['#b8c4ff',.15],skin:'#191a26',eye:'#d8a840',hair:[.50,1.12,.05],legs:[.64,.380,.110],strands:{root:[.020,.028,.110],tip:[1.0,.74,.28],glow:.030},more:`
/* stars that fall across the side: each comes, draws its line and goes, and then another one somewhere else. x the line, y the head */
vec2 fcFall(vec2 p,float t,float e){vec2 o=vec2(0.0);
 for(int i=0;i<7;i++){float k=float(i),T=t*(.085+.011*k)+k*.377,n=floor(T),u=T-n;vec2 from=vec2(.90-1.05*fcH(vec3(n,k,1.0)),1.30+.30*fcH(vec3(n,k,2.0)));float a=.34+.34*fcH(vec3(n,k,3.0));vec2 way=vec2(-cos(a),-sin(a)),d=p-from-way*u*.95;
  float back=-dot(d,way),side=abs(d.x*way.y-d.y*way.x),tail=.20+.22*fcH(vec3(n,k,4.0)),w=.0075*(1.0-clamp(back/tail,0.0,1.0))+.0008,life=smoothstep(.0,.16,u)*smoothstep(1.0,.72,u);
  float line=(1.0-smoothstep(w,w+e+.0015,side))*step(0.0,back)*pow(clamp(1.0-back/tail,0.0,1.0),1.2)*min(1.0,(w*2.0+.003)/(e+.003)),r=length(d);
  o.x=max(o.x,line*life);o.y=max(o.y,((1.0-smoothstep(.008,.013+e,r))+.40*exp(-r*r*1500.0))*life);}
 return o;}
/* a star with five points: below 0 inside */
float fcFive(vec2 p,float r){float a=atan(p.x,p.y),s=1.25664;a=abs(mod(a+s*.5,s)-s*.5);vec2 k=length(p)*vec2(cos(a),sin(a));vec2 A=vec2(r,0.0),B=r*.42*vec2(cos(s*.5),sin(s*.5)),d=B-A;return -(d.x*(k.y-A.y)-d.y*(k.x-A.x))/length(d);}
`,paint:`
  vec3 bend=fcV(q*2.1+9.0)-.5;float e=px*uFcScale,lat=smoothstep(.050,.110,abs(q.x));
  coat=mix(vec3(.060,.085,.205),vec3(.008,.012,.052),smoothstep(.86,1.50,q.y+.14*bend.x));
  float way=q.y-1.27-.30*q.z+.12*bend.y,band=exp(-way*way*30.0),milk=band*smoothstep(.30,.76,fcF(q*vec3(4.2,5.4,4.2)+3.0)+.10*(fcN(q*23.0)-.5));coat+=vec3(.20,.215,.36)*milk*.62;
  // the last light low over the field
  float low=smoothstep(1.06,.74,q.y+.05*bend.y);coat=mix(coat,vec3(.34,.200,.140),low*.72);
  vec2 a=fcStar(P,13.0,.70,.050,.105,px),b=fcStar(P+3.0,27.0,.60,.055,.120,px),c=fcStar(P+7.0,50.0,.5,.08,.14,px);float st=(a.x+b.x*.6+c.x*(.15+.6*band))*(1.0-low);coat+=vec3(.84,.88,1.0)*st*.62;
  vec2 f=fcFall(vec2(q.z*(q.x<0.0?1.0:1.0),q.y),uTime+(q.x<0.0?0.0:31.0),e)*lat*(1.0-head)*smoothstep(.84,.96,q.y);
  coat=mix(coat,vec3(1.0,.86,.52),clamp(f.x*.95+f.y,0.0,1.0));
  // the one that was caught: a star of gold on the hip
  float five=fcFive(vec2(q.z+.560,q.y-1.215),.098),star=(1.0-smoothstep(-.001,.001+e,five))*smoothstep(.07,.12,abs(q.x)),halo=exp(-max(five,0.0)*26.0)*smoothstep(.07,.12,abs(q.x));
  coat=mix(coat,mix(vec3(.80,.420,.050),vec3(1.0,.800,.330),clamp(-five*26.0+.20*fcN(q*50.0),0.0,1.0)),star);
  // ripe barley as high as its knees
  float high=q.y+.13*(fcN(q*vec3(26.0,2.4,26.0))-.5)+.05*(fcN(q*vec3(70.0,5.0,70.0))-.5),field=1.0-smoothstep(.50,.90,high),straw=fcN(q*vec3(95.0,8.0,95.0))*.6+fcN(q*vec3(38.0,4.0,38.0))*.4;
  coat=mix(coat,mix(vec3(.40,.190,.040),vec3(.98,.640,.200),smoothstep(.25,.75,straw)),field*.96);
  vec2 dust=fcStar(q-vec3(0.0,uTime*.012,0.0),24.0,.60,.06,.14,e);float rise=dust.x*smoothstep(.60,.78,high)*smoothstep(1.16,.86,high);coat=mix(coat,vec3(1.0,.74,.30),rise);
  coat=mix(coat,vec3(.016,.020,.060),head*.45);coat=mix(coat,vec3(.050,.052,.105),muzzle*.5);
  glow=vec3(.74,.82,1.0)*st*(.34+.24*sin(uTime*(.7+a.y)+a.y*40.0))+vec3(1.0,.74,.34)*(f.x*.42+f.y*.85+rise*.30+star*(.120+.05*sin(uTime*1.3))+halo*.050*(1.0-star));`},

 /* September. Purple fingers, purple mouth, and a few scratches, but it was worth it. */
 brambleberry:{of:'thorn',gain:.84,rough:.44,metal:.02,sheen:['#ffe0f4',.13],skin:'#4a3140',eye:'#6a3a5a',hair:[.50,1.12,.01],legs:[.190,.075,.170],strands:{root:[.045,.010,.062],tip:[.50,.085,.300],glow:.0},more:`
/* one berry, made of many small balls: x the berry, y light on each ball, z its own number, w the small green star on top */
vec4 fcBerry(vec2 p,float n,float density,float seed,float px){
 vec2 g=p*n;g.x+=.5*mod(floor(g.y),2.0);vec2 c=floor(g),f=g-c;float id=fcH(vec3(c,seed));if(id>density)return vec4(0.0);id=fcH(vec3(c,seed+2.0));float s=.25+.09*fcH(vec3(c,seed+4.0)),a=(fcH(vec3(c,seed+6.0))-.5)*1.3,e=px*n/s;
 vec2 o=(f-.5-.18*(vec2(fcH(vec3(c,seed+8.0)),fcH(vec3(c,seed+9.0)))-.5))/s;vec2 d=vec2(cos(a)*o.x+sin(a)*o.y,cos(a)*o.y-sin(a)*o.x);
 float ang=atan(d.y-.92,d.x),rad=length(d-vec2(0.0,.92)),star=1.0-smoothstep(.0,.06+e,rad-.50*pow(abs(cos(ang*2.5+.4)),1.6)-.06);
 vec2 h=d*vec2(3.1,2.9);float row=floor(h.y);h.x+=.5*mod(row,2.0);vec2 b=floor(h),t=h-b-.5;vec2 mid=(b+vec2(.5-.5*mod(row,2.0),.5))/vec2(3.1,2.9);float wide=.82*sqrt(max(1.0-mid.y*mid.y*1.06,0.0))*(mid.y<0.0?1.0+.16*mid.y:1.0)+.03;
 float in1=step(abs(mid.x),wide)*step(abs(mid.y),1.0),r=length(t),ball=in1*(1.0-smoothstep(.54,.60+e*3.0,r)),body=1.0-smoothstep(.80,.84+e,length(d*vec2(1.14-.10*d.y,.98)));
 float lit=clamp(.42+.9*dot(t,vec2(-.55,.75))+.34*(1.0-r*2.0),0.0,1.0)+1.2*(1.0-smoothstep(.06,.15+e*2.0,length(t-vec2(-.14,.17))));
 return vec4(max(ball,body),mix(.12,lit,ball),id,star);}
`,paint:`
  vec3 bend=fcV(q*2.7+1.0)-.5;vec2 k=fcSkin(q)+.014*bend.xy;float e=px*uFcScale;
  coat=mix(vec3(.38,.235,.345),vec3(.66,.500,.560),smoothstep(.74,1.46,q.y+.16*bend.x));coat*=.93+.14*fcN(q*vec3(40.0,26.0,40.0));
  float on=smoothstep(.72,.88,q.y)*(1.0-head);
  // long arms with thorns
  float v=fcN(vec3(k*2.1,4.0))*.70+fcN(vec3(k*4.6,9.0))*.30,d=abs(v-.5),thorn=.010*pow(abs(sin(k.x*34.0+k.y*23.0)),14.0),arm=fcLine(d*e/max(length(vec2(dFdx(v),dFdy(v))),e*1.1),.0052+thorn*.5,.0015+e),v2=fcN(vec3(k*2.4+7.0,2.0))*.72+fcN(vec3(k*5.2,5.0))*.28,arm2=fcLine(abs(v2-.5)*e/max(length(vec2(dFdx(v2),dFdy(v2))),e*1.1),.0042+thorn*.5,.0015+e);
  coat=mix(coat,mix(vec3(.150,.060,.052),vec3(.250,.190,.070),fcN(q*9.0)),max(arm,arm2)*on*.92);
  for(float i=0.0;i<2.5;i+=1.0){vec3 l=fcLeaf(k+vec2(2.7*i+.4,1.9*i+.3),5.2+1.3*i,.74,e);vec3 c=mix(vec3(.050,.135,.034),vec3(.170,.290,.060),fract(l.z*5.1));c=mix(c,vec3(.52,.070,.040),smoothstep(.62,.74,l.z));c=mix(c,vec3(.80,.300,.050),smoothstep(.86,.92,l.z));coat*=1.0-.24*l.x*on;coat=mix(coat,mix(c,c*1.7,l.y*.5),l.x*on);}
  for(float i=0.0;i<1.5;i+=1.0){vec4 b=fcBerry(k+vec2(1.37*i+.11,.83*i+.05),4.7+.9*i,.56,21.0+i*11.0,e);vec3 ripe=mix(vec3(.020,.006,.034),vec3(.125,.030,.165),clamp(b.y,0.0,1.0))+vec3(.42,.36,.50)*max(b.y-1.0,0.0);vec3 red=mix(vec3(.300,.012,.020),vec3(.80,.085,.080),clamp(b.y,0.0,1.0))+vec3(.5)*max(b.y-1.0,0.0);
   coat*=1.0-.30*b.x*on;coat=mix(coat,b.z<.24?red:ripe,b.x*on);coat=mix(coat,vec3(.130,.260,.070),b.w*on);}
  coat=mix(coat,vec3(.155,.055,.140),(1.0-smoothstep(.40,.74,q.y+.10*bend.y))*.94);coat=mix(coat,vec3(.52,.355,.445),head*.6);
  coat=mix(coat,vec3(.130,.022,.110),smoothstep(1.30,1.44,q.z+.05*(fcF(q*vec3(14.0,14.0,14.0))-.5))*.86);
  glow=vec3(.9,.5,.9)*fres*.014;`},

 /* October. Somebody cut a face into it and put a candle inside. It thinks that is very funny. */
 lanternjack:{of:'fire',gain:.84,rough:.40,metal:0,sheen:['#ffc890',.13],skin:'#2a1a10',eye:'#e8a030',hair:[.50,1.14,.01],legs:[.040,.032,.022],strands:{root:[.030,.070,.014],tip:[.340,.400,.070],glow:.0},more:`
/* the face: below 0 where it is cut out */
float fcTri(vec2 p,float w,float h){p.x=abs(p.x);return max(-p.y,(p.x*h+p.y*w-w*h)/length(vec2(w,h)));}
float fcGrin(vec2 p){float eyes=fcTri(vec2(abs(p.x)-.098,p.y-.045),.052,.088),nose=fcTri(p-vec2(0.0,-.012),.024,.036);
 float up=-.052+1.55*p.x*p.x+.021*(step(.5,fract(p.x*9.0+.25))*2.0-1.0)*smoothstep(.175,.150,abs(p.x)),low=-.150+3.25*p.x*p.x+.020*(step(.5,fract(p.x*7.0))*2.0-1.0)*smoothstep(.165,.140,abs(p.x));
 return min(min(eyes,nose),max(max(p.y-up,low-p.y),abs(p.x)-.212));}
`,paint:`
  vec3 bend=fcV(q*vec3(2.0,1.6,2.0)+3.0)-.5;float e=px*uFcScale,neck=smoothstep(.42,.78,q.z)*smoothstep(1.18,1.42,q.y);
  // the ribs of a pumpkin, all about the body, and round the neck as well
  float way=q.z-.50*neck*(q.y-1.42)+.014*bend.x,r=fract(way*5.1+.20),c=abs(r-.5)*2.0,rib=floor(way*5.1+.20),deep=pow(c,5.0),tone=fcH(vec3(rib,step(0.0,q.x),3.0));
  coat=mix(vec3(.94,.300,.016),vec3(1.0,.400,.030),tone);coat=mix(coat,vec3(.66,.135,.008),smoothstep(.25,.95,c)*.72);coat=mix(coat,vec3(.270,.045,.005),deep*.80);
  coat*=.92+.16*(1.0-c);float streak=fcN(vec3(way*90.0,q.y*7.0,q.x*7.0));coat=mix(coat,vec3(1.0,.56,.150),smoothstep(.60,.80,streak)*.34*(1.0-deep));
  // green runs down the furrows from the top
  float top1=smoothstep(1.30,1.58,q.y+.12*c-.05*tone+.05*(fcN(vec3(way*40.0,q.y*4.0,1.0))-.5))*(1.0-neck);coat=mix(coat,mix(vec3(.050,.105,.016),vec3(.180,.240,.040),streak),top1*.88);
  float leg=1.0-smoothstep(.52,.86,q.y+.10*bend.y);coat=mix(coat,vec3(.022,.017,.013),leg*.96);
  // the face, and the candle behind it
  vec2 m=vec2(q.z+.545,q.y-1.205)*1.02;float cut=fcGrin(m),lat=smoothstep(.07,.13,abs(q.x)),open=(1.0-smoothstep(-.001,.002+e,cut))*lat,wall=smoothstep(.0,.018,cut+.018)*open;
  float flick=.80+.14*sin(uTime*7.3)+.10*sin(uTime*11.9+1.0)+.10*sin(uTime*3.1),fire=exp(-dot(m-vec2(0.0,-.06),m-vec2(0.0,-.06))*38.0);
  vec3 inside=mix(vec3(.90,.200,.010),vec3(1.0,.620,.080),clamp(fire*.9,0.0,1.0));coat=mix(coat,mix(inside,vec3(1.0,.52,.130),wall*.75),open);coat*=1.0-.34*(1.0-smoothstep(0.0,.010,cut))*lat*(1.0-open);
  coat=mix(coat,vec3(.050,.035,.022),muzzle*.80);
  glow=vec3(1.0,.44,.070)*(open*(.46+.70*fire)*(1.0-.55*wall)*flick+lat*exp(-max(cut,0.0)*24.0)*.045*flick*(1.0-open))+vec3(1.0,.30,.05)*fres*.014;`},

 /* November. First there is only the fog. Then there is a wood in it, and then it breathes. */
 mistfoot:{of:'gloom',gain:.84,rough:.64,metal:0,sheen:['#dfe6ee',.15],skin:'#25282d',eye:'#8a96a2',hair:[.55,1.10,.01],legs:[.66,.69,.72],strands:{root:[.030,.034,.042],tip:[.68,.71,.75],glow:.0},more:`
/* a row of firs: 1 on a tree. Their tops stand between base and base+high */
float fcFirs(float x,float y,float n,float base,float high,float seed,float e){float o=0.0;
 for(int i=-1;i<2;i++){float c=floor(x*n)+float(i),h=fcH(vec3(c,seed,1.0)),top=base+high*(.25+.75*h),t=top-y;if(t<0.0)continue;float tall=(high+.20)*(.7+.3*h),d=abs(x*n-c-.5-.5*(fcH(vec3(c,seed,2.0))-.5))/n,step1=t*(9.0+4.0*h)/tall,w=.19*t*(.62+.52*fract(step1))*(.8+.3*fcH(vec3(floor(step1),c,seed)))+.0016;w=min(w,.19*tall*.55);
  o=max(o,1.0-smoothstep(w-.001,w+.003+e,d));}
 return o;}
`,paint:`
  vec3 bend=fcV(q*vec3(1.8,2.6,1.6)+2.0)-.5;float e=px*uFcScale,x=q.z+(q.x<0.0?7.3:0.0),y=q.y+.030*bend.y,lat=smoothstep(.04,.13,abs(q.x));
  coat=mix(vec3(.42,.45,.48),vec3(.155,.172,.195),smoothstep(1.02,1.34,y));coat=mix(coat,vec3(.040,.045,.054),smoothstep(1.34,1.58,y));
  float drift=fcF(vec3(q.x*2.0,q.y*6.5,q.z*1.5+uTime*.022))+.20*(fcN(vec3(q.x*6.0,q.y*16.0,q.z*4.0+uTime*.05))-.5);
  // three rows of trees, and fog in front of each
  float side=lat*(1.0-smoothstep(.72,.98,q.z));
  float far=fcFirs(x,y,8.0,1.15,.30,3.0,e);coat=mix(coat,vec3(.235,.258,.282),far*.72*side);coat=mix(coat,vec3(.52,.55,.58),smoothstep(1.22,1.00,y+.16*(drift-.5))*.80);
  float mid=fcFirs(x,y,5.6,1.03,.36,7.0,e);coat=mix(coat,vec3(.098,.114,.126),mid*.86*side);coat=mix(coat,vec3(.60,.63,.66),smoothstep(1.10,.90,y+.20*(drift-.5))*.86);
  float near=fcFirs(x,y,3.7,.92,.42,13.0,e);coat=mix(coat,vec3(.026,.033,.037),near*.95*side);
  float fog=smoothstep(.98,.70,y+.34*(drift-.5));coat=mix(coat,mix(vec3(.66,.69,.72),vec3(.84,.86,.88),smoothstep(.35,.70,drift)),fog);
  float veil=smoothstep(.56,.74,drift)*smoothstep(1.40,1.05,y)*.50;coat=mix(coat,vec3(.70,.73,.76),veil);
  coat=mix(coat,vec3(.060,.067,.078),head*.80);coat=mix(coat,vec3(.45,.48,.51),head*smoothstep(.050,.012,abs(q.x))*smoothstep(1.05,1.20,q.z)*smoothstep(.30,.65,drift+.15)*.9);coat=mix(coat,vec3(.20,.215,.235),muzzle*.6);
  glow=vec3(.80,.88,1.0)*(fog*.012+fres*.020);`},

 /* December. Out of the oven, and the icing is still a little soft. Please do not nibble. */
 gingerbread:{of:'glimmer',gain:.84,rough:.66,metal:0,sheen:['#ffe2c0',.10],skin:'#3a1c0e',eye:'#3a2010',hair:[.74,1.08,.01],legs:[.93,.90,.86],strands:{root:[.90,.86,.82],tip:[.94,.42,.50],glow:.0},more:HEART+`
/* one of the sweets: red, green, yellow, white */
vec3 fcSweet(float h){return h<.34?vec3(.80,.018,.024):h<.62?vec3(.030,.360,.060):h<.84?vec3(1.0,.520,.030):vec3(.86,.180,.420);}
`,paint:`
  vec3 bend=fcV(q*2.6+6.0)-.5;float e=px*uFcScale,lat=smoothstep(.040,.090,abs(q.x));
  float crumb=fcN(q*vec3(70.0,70.0,70.0)),bake=fcF(q*vec3(3.4,3.4,3.4)+2.0);
  coat=mix(vec3(.400,.165,.046),vec3(.245,.084,.020),smoothstep(.34,.72,bake));coat*=.84+.30*crumb;vec2 pore=fcStar(q,30.0,.42,.10,.20,e);coat*=1.0-.45*pore.x;
  coat=mix(coat,vec3(.125,.040,.010),smoothstep(1.46,1.60,q.y)*(1.0-smoothstep(.5,.8,q.z))*.55);
  // everything that is piped on: d is how far it is to the middle of a line of icing
  float d=9.0,z=q.z,trunkOn=lat*(1.0-smoothstep(.70,.74,z+.55*(q.y-1.10)))*step(-.90,z);
  float arch=abs(fract(z*6.5)-.5)*2.0,low=abs(q.y-(.985+.052*sqrt(max(1.0-arch*arch,0.0))))*(.60+.0*arch);d=mix(9.0,low,trunkOn*step(-.44,z));
  float wave=abs(q.y-(1.452+.016*sin(z*46.0)-.05*smoothstep(.1,.6,z)*0.0))*.80;d=min(d,mix(9.0,wave,lat*step(-.86,z)*step(z,.60)));
  vec2 hip=vec2(z+.555,q.y-1.215),sh=vec2(z-.600,q.y-1.190);float h1=fcHeart(hip/.205+vec2(0.0,.56))*.205,h2=fcHeart(sh/.150+vec2(0.0,.56))*.150,h3=fcHeart(hip/.120+vec2(0.0,.56))*.120;
  d=min(d,mix(9.0,min(abs(h1),abs(h2)),lat));
  // a necklace of loops where the neck begins, and a line down the nose
  float n1=(z-.60)*.74+(q.y-1.42)*.52,along=(q.y-1.42)*.84-(z-.60)*.54,hang=abs(fract(along*7.0)-.5)*2.0,coll=min(abs(n1-.125),abs(n1-.125-.036*sqrt(max(1.0-hang*hang,0.0))));d=min(d,mix(9.0,coll,step(1.0,q.y)*(1.0-head)));
  float nose=abs(abs(q.x)-.030-.007*sin((z-q.y)*52.0));d=min(d,mix(9.0,nose,step(1.16,z)*step(z,1.47)*step(.58,(z-1.10)*.9+(q.y-1.30))*step(1.56,q.y)));
  float w=.0085,ice=(1.0-smoothstep(w,w+.0015+e,d))*min(1.0,.020/(e+.004)),dots=0.0;
  vec2 g=vec2(fract(z*15.0)-.5,(q.y-1.408)*15.0);dots=max(dots,(1.0-smoothstep(.17,.20+e*15.0,length(g)))*lat*step(-.82,z)*step(z,.56));g=vec2(fract(z*13.0)-.5,(q.y-.955)*13.0);dots=max(dots,(1.0-smoothstep(.15,.18+e*13.0,length(g)))*trunkOn*step(-.40,z)*step(z,.62));
  // icing poured over its feet
  float drip=.455+.060*fcN(vec3(q.x*26.0,2.0,q.z*26.0))+.055*pow(fcN(vec3(q.x*34.0,7.0,q.z*34.0)),2.0)*-1.9+.02*bend.x,pour=1.0-smoothstep(drip-.004,drip+.004+e,q.y),lip=exp(-pow((q.y-drip+.012)/.012,2.0));
  float sugar=max(max(ice,dots),pour),round=max(1.0-d/w,0.0);coat*=1.0-.42*(1.0-smoothstep(w,w+.014,d))*(1.0-sugar);coat*=1.0-.34*(1.0-smoothstep(drip,drip+.022,q.y))*(1.0-pour);
  coat=mix(coat,vec3(.95,.92,.88)*(.80+.20*clamp(round*1.6+dots+pour,0.0,1.0))*(.95+.08*lip),sugar);
  // sweets along its side, and one in the heart
  float cell=floor(z*6.5),sx=(fract(z*6.5)-.5)/6.5;vec2 s=vec2(sx,q.y-1.195);float on=lat*step(-.30,z)*step(z,.42),r=length(s),sweet=(1.0-smoothstep(.0245,.0260+e,r))*on,ringS=(1.0-smoothstep(.0330,.0350+e,r))*on;
  coat=mix(coat,vec3(.94,.91,.87),ringS*(1.0-sweet));vec3 c=fcSweet(fract(cell*.37+.11))*(.62+.55*clamp(.5+s.y*26.0-s.x*12.0,0.0,1.0));c+=vec3(.75)*(1.0-smoothstep(.004,.0075+e,length(s-vec2(-.008,.010))));coat=mix(coat,c,sweet);
  float love=(1.0-smoothstep(-.001,.001+e,h3))*lat;vec3 red=vec3(.80,.020,.030)*(.66+.50*clamp(.5+hip.y*7.0-hip.x*4.0,0.0,1.0))+vec3(.60)*(1.0-smoothstep(.008,.014+e,length(hip-vec2(-.030,.030))));coat=mix(coat,red,love);
  float love2=(1.0-smoothstep(-.001,.001+e,fcHeart(sh/.082+vec2(0.0,.56))))*lat;coat=mix(coat,vec3(.040,.360,.070)*(.66+.55*clamp(.5+sh.y*9.0,0.0,1.0))+vec3(.55)*(1.0-smoothstep(.006,.010+e,length(sh-vec2(-.020,.020)))),love2);
  coat=mix(coat,vec3(.150,.054,.016),muzzle*.55);
  glow=vec3(1.0,.62,.30)*fres*.012;`},
};
