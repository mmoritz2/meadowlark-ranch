/* What a pet does when it shows a trick, as a function of time: pure numbers, no scene. pose(name,kind,u,t,side) gives the
   pose for assets/pet-pose.mjs (Q) and what the whole body does (body: up in metres of a pet of ordinary size, turns in
   radians). kind: 'quad' | 'bunny' | 'bird'; u runs 0..1 through the trick, t is in seconds, side is 1 or -1. */
const PI=Math.PI,TAU=PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);},hold=(u,a,b)=>ss(0,a,u)*(1-ss(b,1,u));
export const MOVE_T=Object.freeze({sit:4.2,speak:2.0,spin:1.9,lie:5.6,paw:4.4,jump:1.7,roll:3.4,tall:4.4,thump:1.8,nose:3.2,twirl:1.7,dip:3.0,nest:5.0,fluff:2.4,flap:2.4,hopdance:2.6,flip:1.5,bow:3.2,dig:2.6,pick:.9,happy:1.6});
const lieQ=k=>({k,deep:1,hip:-.60,sho:-.56,feet:[[.05,0,.42],[.05,0,.42],[.16,0,.46],[.16,0,.46]],head:.06,curl:.06});
const sitQ=(k,t)=>({k,hip:-.50,sho:.0,z:-.06,feet:[[-.02,0,-.10],[-.02,0,-.10],[.11,0,.22],[.11,0,.22]],head:-.04,curl:.16,wag:.34*Math.sin(t*9)});
export function pose(name,kind,u,t,side=1){
 const bird=kind==='bird',e=hold(u,.14,.86),body={y:0,pitch:0,roll:0,yaw:0,s:1};let Q=null,look=1,flap=0;
 const hop=(n,h)=>{const a=(u*n)%1,air=a>.18&&a<.82?Math.sin(PI*(a-.18)/.64):0;body.y=h*air;return{air,squat:a<=.18?Math.sin(PI*a/.18):a>=.82?Math.sin(PI*(a-.82)/.18):0};};
 switch(name){
  case'sit':Q=sitQ(e,t);break;
  case'happy':Q={k:e,wag:.5*Math.sin(t*14),head:-.12,sho:.02*Math.sin(t*14)};if(bird)hop(3,.05);break;
  case'speak':{const c=Math.max(0,Math.sin(u*PI*4))*(u<.02||u>.98?0:1);if(bird){body.pitch=-.16*e+.22*c*e;body.s=1+.03*c;}else Q={k:e,sho:.04+.05*c,hip:-.02,head:-.38-.16*c,wag:.4*Math.sin(t*12)};look=.4;break;}
  case'spin':look=0;break;                                     // the pet itself turns round on its feet (pet-models.js)
  case'lie':Q=lieQ(e);if(kind==='bunny'){Q.hip=-.34;Q.sho=-.32;Q.feet=null;}Q.head=.06+.05*Math.sin(t*1.7);Q.wag=.1*Math.sin(t*3);break;
  case'paw':{Q=sitQ(e,t);const p=ss(.22,.36,u)*(1-ss(.74,.86,u)),i=side>0?1:0,sh=.10*Math.sin(t*8)*ss(.4,.46,u)*(1-ss(.62,.68,u));Q.feet[i]=[.02,(.66+sh)*p,-.06+.62*p,.75*p];Q.sho=-.03+.02*p;Q.tilt=.16*p*side;Q.wag=.4*Math.sin(t*10);break;}
  case'bow':Q={k:e,deep:1,hip:.02,sho:-.55,feet:[[.06,0,.50],[.06,0,.50],[0,0,0],[0,0,0]],head:-.30,tail:-.5,wag:.5*Math.sin(t*12)};break;
  case'jump':{const h=hop(2,kind==='bunny'?.28:.17);if(!bird)Q={k:1,hip:-.20*h.squat,sho:-.20*h.squat,free:h.air,feet:[[0,.30*h.air,.12*h.air,.7*h.air],[0,.30*h.air,.12*h.air,.7*h.air],[0,.24*h.air,-.14*h.air,.6*h.air],[0,.24*h.air,-.14*h.air,.6*h.air]],head:-.15*h.air,wag:.3*Math.sin(t*12)};else{flap=h.air;}
   if(kind==='bunny'){body.yaw=.9*side*h.air;body.roll=.35*side*h.air;}look=.5;break;}
  case'roll':{const d=hold(u,.16,.84),r=ss(.22,.78,u);if(!bird){Q=lieQ(d);Q.free=Math.sin(PI*r);Q.feet=Q.feet.map((f,i)=>{const w=Math.sin(PI*r);return[f[0]*(1-w),f[1]+.30*w,f[2]*(1-w)+(i<2?-.05:.05)*w+.06*w*Math.sin(t*11+i)];});Q.head=.06;Q.line=Math.sin(PI*r);Q.curl=.06*(1-Math.sin(PI*r));}else body.y=-.02*d;body.roll=TAU*r*side;look=0;break;}
  /* (the hares are scans of sitting animals: there is no belly to show, so they never stand up or roll over) */
  case'tall':Q={k:e,hip:-.06,sho:.26,feet:[[0,0,.05],[0,0,.05],[0,0,0],[0,0,0]],head:-.12,turn:.5*Math.sin(u*TAU*1.5)*hold(u,.2,.75)};look=.3;break;
  case'nose':Q={k:e,sho:-.05,head:.10+.07*Math.sin(t*22),tilt:.18*Math.sin(t*3.2)};look=.6;break;
  case'twirl':{const a=clamp((u-.2)/.6),sq=u<.2?Math.sin(PI*u/.2):u>.8?Math.sin(PI*(u-.8)/.2):0;body.y=.42*Math.sin(PI*a);body.yaw=TAU*2*side*ss(0,1,a);body.roll=.22*side*Math.sin(PI*a);Q={k:1,hip:-.16*sq,sho:-.16*sq,free:Math.sin(PI*a)};look=0;break;}
  case'thump':{const b=Math.max(0,Math.sin(u*PI*6));Q={k:e,hip:.05*b,feet:[[0,0,0],[0,0,0],[0,.22*b,-.06*b],[0,.22*b,-.06*b]],head:-.06};break;}
  case'nest':if(bird){body.y=-.07*e;body.s=1+.05*e*Math.sin(PI*clamp(u*1.4));}else Q=lieQ(e);break;
  case'fluff':{const w=hold(u,.2,.7);body.s=1+.11*w;body.roll=.10*Math.sin(t*34)*ss(.62,.68,u)*(1-ss(.86,.95,u));look=.4;break;}
  case'dip':{const d=hold(u,.3,.7);body.pitch=.42*d;body.y=.02*d;look=.1;break;}
  case'flap':flap=e;body.y=.05*e*Math.abs(Math.sin(t*9));body.pitch=-.18*e;look=.3;break;
  case'hopdance':{hop(4,.11);body.yaw=.6*side*Math.sin(u*TAU*2)*e;body.roll=.12*Math.sin(u*TAU*4)*e;if(!bird)Q={k:e,wag:.4*Math.sin(t*12),head:-.1};break;}
  case'flip':{const a=clamp((u-.16)/.68);body.y=.40*Math.sin(PI*a);body.pitch=-TAU*ss(0,1,a);flap=a>0&&a<1?.8:0;look=0;break;}
  case'pick':{const d=hold(u,.45,.6);if(bird){body.pitch=.55*d;}else Q={k:d,sho:kind==='bunny'?-.08:-.30,feet:kind==='bunny'?null:[[.03,0,.10],[.03,0,.10],[0,0,0],[0,0,0]],head:.55};look=0;break;}
  case'dig':{const s=Math.sin(t*17);if(bird){body.pitch=(.45+.25*Math.max(0,Math.sin(t*10)))*e;}else Q={k:e,hip:.04,sho:-.34,feet:[[0,Math.max(0,.24*s),.30+.16*s],[0,Math.max(0,-.24*s),.30-.16*s],[.04,0,0],[.04,0,0]],head:.42,tail:-.4,wag:.5*Math.sin(t*13)};look=0;break;}
 }
 return{Q,body,look,flap};
}
/* the height at which a body of height h, width w and middle c turns over its own back without sinking into the grass */
export const rollLift=(a,h,w,c)=>{const co=Math.cos(a),si=Math.abs(Math.sin(a));return (co>=0?c*co:(h-c)*-co)+si*w*.5;};

/* the ten steps of friendship, and what each kind of animal learns at every step */
export const STEPS=Object.freeze([0,30,80,160,270,420,620,880,1200,1600]);
export const stepOf=p=>{let n=1;for(let i=1;i<STEPS.length;i++)if(p>=STEPS[i])n=i+1;return n;};
const T=(id,name,move)=>Object.freeze({id,name,move:move||id}),COMMON={spin:T('spin','Turn around'),fetch:T('fetch','Fetch the ball'),nose:T('nose','Treasure nose','dig')};
/* key: which pet, kind: 'quad' | 'bunny' | 'bird', small: light enough to ride behind the saddle */
export function ladder(key,kind,small){
 const L=kind==='bunny'?[T('sit','Perk up','tall'),T('speak','Thump','thump'),COMMON.spin,T('lie','Lie down'),T('paw','Wiggle your nose','nose'),T('jump','Jump for joy'),COMMON.fetch,T('roll','Twirl in the air','twirl')]
  :key==='wyvern'?[T('sit','Stretch','fluff'),T('speak','Roar'),COMMON.spin,T('lie','Lie low','nest'),T('paw','Spread your wings','flap'),T('jump','Stomp dance','hopdance'),COMMON.fetch,T('roll','Somersault','flip')]
  :kind==='bird'?[T('sit','Fluff up','fluff'),T('speak','Speak'),COMMON.spin,T('lie','Make a nest','nest'),T('paw','Flap your wings','flap'),T('jump','Hop dance','hopdance'),COMMON.fetch,T('roll','Somersault','flip')]
  :[T('sit','Sit'),T('speak',key==='emberling'?'Roar':'Speak','speak'),COMMON.spin,T('lie','Lie down'),T('paw',key==='goat'||key==='lamb'||key==='mossfawn'||key==='piglet'?'Give a hoof':'Give a paw','paw'),T('jump','Jump for joy'),COMMON.fetch,key==='emberling'?T('roll','Spread your wings','flap'):T('roll','Roll over')];
 return[...L,small?T('ride','Ride along'):T('ride','Take a bow',kind==='bird'||key==='wyvern'?'dip':'bow'),COMMON.nose];}
