/* Everything the little one does that is not walking or flying: curling up, peeking, getting up on legs that are too
 * long, tripping, rolling, being afraid, being glad. Each act is a small function of time that gives a pose for
 * tale-foal-rig.mjs. Lengths are shares of her height, angles here are degrees. No drawing and no window.
 *
 * + pitch is nose down, + yaw to her left, + roll leans right, + ears are laid back, + tail is carried up. */
import {pack,blankPose,POSE} from './tale-foal-rig.mjs?v=tale-akhal-1';
const D=Math.PI/180,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,smooth=x=>{x=clamp(x);return x*x*(3-2*x);},mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2,sin=Math.sin;
const ANGLES=new Set(['pitch','yaw','roll','arch','bend','twist','neckLow','neckHigh','neckYaw','neckRoll','head','headYaw','headRoll','jaw','ears','earsOut','tail','tailSide','tip']);
export const TOP=Object.freeze(['neckLow','neckHigh','neckYaw','neckRoll','head','headYaw','headRoll','jaw','ears','earsOut','lids']);
/** Degrees in, a row of numbers out. */
export function degrees(o){const out={};for(const [k,v]of Object.entries(o))if(EXTRA.has(k))continue;else if(typeof v==='number')out[k]=ANGLES.has(k)?v*D:v;else{out[k]={};for(const [q,w]of Object.entries(v))out[k][q]=q==='tip'?w*D:w;}return pack(out);}
const EXTRA=new Set(['travel','rise','aim','wing','stance','cue','aside','air']);
/** A value that eases from mark to mark: key(t,[[0,0],[.3,1],[1,0]]). */
export function key(t,marks){if(t<=marks[0][0])return marks[0][1];for(let i=1;i<marks.length;i++)if(t<=marks[i][0]){const [a,x]=marks[i-1],[b,y]=marks[i];return x+(y-x)*smooth((t-a)/(b-a));}return marks.at(-1)[1];}
const hump=(t,a,b,c,d)=>smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)));
/* Down in the grass, legs under her. e: how far down she is. The knees go first, then the hocks. */
function down(e,{roll=7,side=1}={}){
 // The chest sinks over standing feet until the knees are down, then the hocks bend and she lets herself fall the last bit.
 const kneel=smooth(e/.42),front=smooth((e-.20)/.26),hind=smooth((e-.44)/.40),settle=smooth((e-.42)/.46);
 return {y:-.33*kneel-.41*settle,z:-.05*kneel*(1-settle),pitch:24*kneel*(1-settle)-5.5*settle,roll:side*roll*smooth((e-.60)/.40),ground:clamp(e*6),sit:smooth((e-.80)/.20),neckLow:-14*kneel*(1-settle)+4*settle,neckHigh:-4*kneel,head:4*kneel*(1-settle)-3*settle,tail:-6*settle,tailSide:10*side*settle,front:{fold:front,z:-.05*kneel},hind:{fold:hind,z:.10*kneel*(1-hind)}};
}
const over=(a,b)=>{const o={...a};for(const [k,v]of Object.entries(b))o[k]=typeof v==='object'&&v&&!Array.isArray(v)&&typeof o[k]==='object'?{...o[k],...v}:v;return o;};
/* front and hind mean both feet of the pair. */
const both=s=>{if(!s||!s.front&&!s.hind)return s||null;const {front,hind,...own}=s;return {...(front?{FL:front,FR:front}:{}),...(hind?{HL:hind,HR:hind}:{}),...own};};
/* From one pose into another, number by number. */
const blend=(a,b,k)=>{const o={};for(const q of new Set([...Object.keys(a),...Object.keys(b)])){const x=a[q],y=b[q];if(x&&typeof x==='object'||y&&typeof y==='object'){if(q==='wing'||q==='cue'||q==='stance')o[q]=k<.5?x:y;else o[q]=blend(x||{},y||{},k);}else if(typeof x==='string'||typeof y==='string')o[q]=k<.5?x:y;else o[q]=(x??0)+((y??0)-(x??0))*k;}return o;};
/* Getting up the way foals do: front legs out first, half up, down again, then all at once and swaying. u in seconds. */
function gettingUp(u,{side=1,tries=1}={}){
 const t=u+(tries?0:2.3);                      // without the failed try she begins at the second one
 const push=key(t,[[0,0],[.75,0],[1.45,1],[1.62,.92],[2.05,.08],[2.45,.10],[3.15,1],[9,1]]),reach=key(t,[[0,0],[.70,1],[9,1]])*(1-smooth((t-2.55)/.75)),stand=key(t,[[0,0],[3.05,0],[3.95,1],[9,1]]),sway=hump(t,3.2,3.8,4.5,5.7),plant=smooth((push-.15)/.55);
 const free=1-stand,out1=smooth(t/.34),forth=t<.10?0:1,out=1-smooth((t-3.35)/.25);
 // The forehooves are set down well in front of her; then she comes forward over them and takes her first steps.
 return {travel:.34*smooth((t-2.70)/1.05),stance:out>0?{FL:{z:(.50*forth-.06*(1-forth)+(side>0?.05:0))*out,x:.055},FR:{z:(.50*forth-.06*(1-forth)+(side>0?0:.05))*out,x:.055}}:sway>.1?{FL:{x:.03},FR:{x:.03},HL:{x:.05},HR:{x:.05}}:null,y:-.72*free+.30*push*free-.05*sway,z:.05*reach*free,pitch:-(11+14*push)*free+9*hump(t,3.0,3.45,3.6,4.1),roll:side*7*free*(1-push)+sin(t*7.3)*4.6*sway,bend:sin(t*5.1)*3*sway,ground:clamp(free*4),sit:1-smooth((t-2.62)/.50),
  neckLow:-6*free-12*push*free+10*hump(t,2.9,3.35,3.6,4.2),neckHigh:-8*push*free,head:8*push*free,headYaw:sin(t*3.1)*4*sway,ears:14*push*free,earsOut:18*sway,tail:22*push,tailSide:sin(t*6)*14*sway,
  front:{fold:(1-out1)*free,plant:Math.max(stand,plant,out1),x:.03*sway},hind:{fold:free,plant:stand,x:.06*sway,z:-.05*sway+.05*free}};
}
/* The acts. s: how long. pause: where it waits when it is to be held. top: may be laid over lying down.
   run(t,c) with t in seconds; c {side,at,size,seed,held}. Beside the pose it may say:
   travel (how far she has moved forward), rise (how high above the ground line), aim (how strongly the muzzle goes to c.at),
   wing {open,show,ruffle,flap,hang}, stance (where the hooves should be put), cue (a word for whoever makes the sound). */
export const ACTS=Object.freeze({
 // ---- held
 hide:{held:true,into:2.3,out:1.6,hold:(e,t,c)=>over(down(e,{side:c.side}),{y:-.72*smooth(e*1.05),bend:16*c.side*e,neckLow:64*smooth((e-.40)/.6),neckHigh:6*smooth((e-.4)/.6),neckYaw:52*c.side*smooth((e-.35)/.65),neckRoll:-14*c.side*e,head:-24*smooth((e-.4)/.6),headYaw:16*c.side*e,ears:34*e,earsOut:22*e,lids:.10*e,wing:{snug:e}})},
 lie:{held:true,into:2.3,out:1.6,hold:(e,t,c)=>over(down(e,{side:c.side}),{neckYaw:6*sin(t*.31)*e,headYaw:5*sin(t*.47+1)*e,ears:6*sin(t*.9)*e})},
 sleep:{held:true,into:3.0,out:2.2,hold:(e,t,c)=>{const n=smooth((e-.45)/.55),b=sin(t*TAU/5.2);return over(down(e,{side:c.side,roll:12}),{y:-.72*smooth(e*1.05)+.004*b*n,bend:20*c.side*n,neckLow:82*n+.7*b*n,neckHigh:16*n,neckYaw:108*c.side*n,neckRoll:-12*c.side*n,head:-34*n+.4*b*n,headYaw:26*c.side*n,ears:26*n,earsOut:30*n,lids:n,wing:{snug:.4*n}});}},
 restHead:{held:true,into:1.5,out:1.1,hold:(e,t,c)=>({neckLow:14*e,neckHigh:6*e,head:-6*e,ears:14*e,earsOut:16*e,lids:(.42+.10*sin(t*.7))*e,aim:.92*e,y:-.006*e+.004*sin(t*1.3)*e})},
 dryWings:{held:true,into:1.4,out:1.3,hold:(e,t,c)=>({neckLow:10*e,neckHigh:4*e,head:6*e,neckYaw:12*sin(t*.42)*e,ears:10*e,earsOut:14*e,y:-.012*e,tail:8*e,wing:{open:.62*e+.05*sin(t*1.7)*e,hang:.55*e,fan:e}})},
 bracedStand:{held:true,into:.55,out:.9,hold:(e,t,c)=>{const shake=sin(t*39)*.9+sin(t*53)*.5;return {y:-.055*e,z:-.02*e,neckLow:-13*e+.35*shake*e,neckHigh:-3*e,head:-7*e,roll:.35*shake*e,ears:20*e+8*sin(t*2.3)*e,earsOut:12*e,tail:-14*e,lids:-.2*e,stance:{FL:{x:.05*e,z:.06*e},FR:{x:.05*e,z:.05*e},HL:{x:.035*e,z:-.05*e},HR:{x:.035*e,z:-.04*e}},wing:{snug:.6*e}};}},
 lean:{held:true,into:1.1,out:.9,hold:(e,t,c)=>({x:.055*c.side*e,roll:-5.5*c.side*e,neckLow:8*e,neckHigh:3*e,neckYaw:24*c.side*e,neckRoll:-5*c.side*e,head:3*e,ears:12*e,earsOut:14*e,lids:.32*e,y:-.010*e})},
 // ---- once, head and neck
 peek:{s:3.4,pause:.42,top:true,run:(t,c)=>{const up=hump(t,0,.8,2.7,3.4);return {neckLow:(c.held?-24:-4)*up,neckHigh:-6*up,head:-4*up,neckYaw:key(t,[[0,0],[.8,14],[1.3,14],[1.8,-16],[2.4,-14],[3.4,0]]),headRoll:key(t,[[0,0],[1.0,9],[1.4,9],[1.9,-8],[2.5,-6],[3.4,0]]),ears:-9*up,lids:-.25*up};}},
 sniffHand:{s:3.6,pause:.5,top:true,run:(t,c)=>{const e=key(t,[[0,0],[.75,.55],[1.05,.45],[1.7,1],[2.9,1],[3.6,0]]);return {neckLow:20*e,neckHigh:8*e,head:-14*e+sin(t*13)*1.2*hump(t,1.6,1.8,2.7,3),ears:-8*e,aim:e,z:.02*e,jaw:1.2*hump(t,1.6,1.8,2.7,3)*(.5+.5*sin(t*17)),lids:.05*e};}},
 nuzzle:{s:3.4,pause:.5,top:true,run:(t,c)=>{const e=hump(t,0,.9,2.6,3.4),r=sin(t*4.6)*hump(t,.8,1.1,2.4,2.8);return {neckLow:18*e,neckHigh:7*e,head:-6*e+3.5*r,headRoll:7*r,headYaw:3*r,ears:12*e,earsOut:14*e,lids:.55*hump(t,.9,1.3,2.3,2.9),aim:e*.96,z:.025*e};}},
 lipHair:{s:3.8,pause:.5,top:true,run:(t,c)=>{const e=hump(t,0,1,3.0,3.8),n=hump(t,1,1.2,2.8,3.1);return {neckLow:-4*e,neckHigh:6*e,head:-16*e+sin(t*9)*1.6*n,headRoll:5*sin(t*2.2)*n,jaw:n*(2.5+2.5*sin(t*15)),ears:-6*e,aim:e,cue:n>.5?'lips':null};}},
 sneeze:{s:1.7,top:true,run:(t,c)=>{const back=key(t,[[0,0],[.55,1],[.72,1],[.86,0],[1.7,0]]),out=key(t,[[0,0],[.70,0],[.84,1],[1.0,.8],[1.7,0]]);return {neckLow:-9*back+16*out,neckHigh:-5*back+8*out,head:-13*back+15*out,jaw:4*back+7*hump(t,.74,.82,.9,1.1),ears:10*back+22*out,earsOut:26*out,lids:hump(t,.4,.7,.95,1.2),y:-.020*out,headRoll:sin(t*34)*3*hump(t,1.0,1.08,1.3,1.6),cue:t>.76&&t<.9?'sneeze':null,wing:{ruffle:out}};}},
 call:{s:2.3,top:true,run:(t,c)=>{const e=hump(t,0,.42,1.7,2.3),n=[.45,.85,1.25].reduce((a,b)=>Math.max(a,hump(t,b,b+.09,b+.24,b+.38)),0);return {neckLow:-3*e,neckHigh:-9*e,head:-20*e+2*n,jaw:3*e+9*n,ears:-6*e,y:.004*n,arch:-1.5*n,cue:n>.4?'call':null};}},
 callNoSound:{s:2.3,top:true,run:(t,c)=>{const o=ACTS.call.run(t,c);return {...o,cue:o.cue?'nocall':null,ears:(o.ears||0)+10*hump(t,1.7,1.9,2.1,2.3)};}},
 // ---- once, the whole of her
 rise:{s:5.7,from:'lie',run:(t,c)=>gettingUp(t,{side:c.side,tries:1})},
 riseSoon:{s:3.4,from:'lie',run:(t,c)=>gettingUp(t,{side:c.side,tries:0})},
 shake:{s:2.0,run:(t,c)=>{const a=hump(t,.05,.35,1.35,1.95),w=sin(t*TAU*5.2),lag=k=>sin(t*TAU*5.2-k);return {neckLow:11*a,neckHigh:4*a,head:5*a,neckRoll:15*w*a*(1-smooth((t-.9)/.9)),headRoll:9*lag(.5)*a,twist:4.5*lag(1.3)*a,roll:2.4*lag(2.2)*a,tail:16*a,tailSide:26*lag(3)*hump(t,.4,.7,1.6,2),ears:16*a,earsOut:22*a+14*w*a,lids:.6*a,y:-.022*a,wing:{ruffle:a,show:.22*a},stance:{front:{x:.03},hind:{x:.025}},cue:a>.5?'shake':null};}},
 startle:{s:1.9,run:(t,c)=>{const j=hump(t,.06,.15,.22,.36),low=hump(t,.30,.42,.75,1.3),frozen=hump(t,.08,.2,1.2,1.9);return {travel:-.20*smooth((t-.07)/.26),rise:.075*sin(Math.PI*clamp((t-.07)/.27)),y:-.055*key(t,[[0,0],[.06,1],[.12,0],[1.9,0]])-.045*low,pitch:-7*j+2*low,neckLow:-17*frozen,neckHigh:-4*frozen,head:-6*frozen,neckYaw:-9*c.side*frozen,ears:-10*frozen,lids:-.3*frozen,tail:30*frozen,legs:{plant:1-j,x:.03*frozen},hind:{plant:1-j,z:.02*j},front:{plant:1-j,z:.05*j,y:.05*j},wing:{show:.55*hump(t,.05,.18,.4,1.2),ruffle:.5*frozen},aside:1,cue:t<.1?'startle':null};}},
 stumble:{s:1.7,run:(t,c)=>{const e=hump(t,.05,.34,.62,1.35),k=c.side>0?'FL':'FR',o=c.side>0?'FR':'FL';return {travel:.30*smooth((t-.1)/.9),y:-.115*e,pitch:15*e,roll:5*c.side*e,neckLow:-14*e+9*hump(t,.05,.2,.3,.5),neckHigh:-6*e,head:-9*e,ears:14*e,earsOut:12*e,tail:16*e,[k]:{y:.055*hump(t,.0,.16,.42,.7),tip:62*hump(t,.05,.22,.5,.85),z:-.10*hump(t,0,.2,.45,.85)},[o]:{z:.10*hump(t,.25,.45,.7,1.1),y:.03*hump(t,.22,.32,.4,.5)},wing:{show:.7*hump(t,.12,.34,.7,1.4)},cue:t>.1&&t<.2?'trip':null};}},
 tumble:{s:5.5,run:(t,c)=>{
  // over her nose and once round, then a moment of wondering, then up again
  const go=smooth((t-.18)/1.17),turn=360*key(t,[[0,0],[.14,.01],[.62,.34],[1.00,.74],[1.38,1],[9,1]]),rolling=hump(t,.12,.34,1.05,1.36),lie=key(t,[[0,0],[1.0,0],[1.32,1],[9,1]]),up=t-2.15;
  const dazed=hump(t,1.3,1.5,2.0,2.4);
  const rolled=(()=>({travel:1.12*go,pitch:turn,y:-.62*smooth(t/.45)-.12*lie,ground:1,sit:lie,arch:9*rolling,neckLow:62*rolling+4*lie,neckHigh:24*rolling,head:30*rolling+sin(t*9)*3*dazed,neckRoll:sin(t*8)*6*dazed,legs:{plant:0},front:{plant:0,fold:clamp(.62*rolling+lie),x:.02},hind:{plant:0,fold:clamp(.55*rolling+lie),x:.03*rolling},ears:18*rolling+22*dazed,earsOut:30*dazed,lids:.8*rolling+.2*dazed,tail:30*rolling,wing:{open:.30*rolling,show:.4*lie},cue:t>.5&&t<.6?'thump':null}))();if(up<=0)return rolled;
  // and up again: out of the pose she came to lie in
  const o=gettingUp(up,{side:c.side,tries:0}),k=smooth(up/.55),q=blend({...rolled,pitch:0,front:{...rolled.front,plant:0},hind:{...rolled.hind,plant:0},legs:undefined},{...o,travel:1.12+o.travel},k);delete q.legs;
  return {...q,wing:{show:.4*(1-smooth((up-.3)/1.2)),ruffle:hump(up,1.4,1.7,2.2,2.7)},cue:null};}},
 hopUp:{s:1.35,run:(t,c)=>{const crouch=hump(t,0,.24,.30,.40),air=clamp((t-.34)/.46),fly=t>.34&&t<.80?1:0,land=hump(t,.78,.88,.95,1.3);return {travel:key(t,[[0,0],[.30,.04],[.86,.98],[1.35,1.02]])*(c.reach||.95),rise:.30*4*air*(1-air),y:-.105*crouch-.075*land,pitch:4*crouch-20*hump(t,.28,.42,.52,.70)+9*hump(t,.62,.76,.82,1.05),neckLow:8*crouch-9*hump(t,.3,.45,.55,.75)+6*land,head:-3*crouch,ears:-8,tail:26*hump(t,.3,.5,.8,1.2),front:{plant:t<.30?1:t<.46?1-smooth((t-.30)/.16):smooth((t-.72)/.08),fold:.42*hump(t,.32,.46,.60,.76)},hind:{plant:t<.36?1:t<.54?1-smooth((t-.36)/.18):smooth((t-.80)/.08),fold:.30*hump(t,.44,.56,.70,.82)},wing:{open:.60*hump(t,.2,.45,.8,1.25),flap:hump(t,.3,.4,.7,.9)},air:fly};}},
 hopDown:{s:1.25,run:(t,c)=>{const crouch=hump(t,0,.22,.28,.38),air=clamp((t-.30)/.42),land=hump(t,.70,.82,.92,1.22);return {travel:key(t,[[0,0],[.26,.04],[.78,.92],[1.25,.98]])*(c.reach||.9),rise:.14*4*air*(1-air),y:-.09*crouch-.10*land,pitch:9*crouch+5*hump(t,.3,.45,.7,.95),neckLow:12*crouch-8*hump(t,.35,.5,.7,1.0),head:3*crouch-4*land,ears:-6+10*land,tail:24*hump(t,.3,.5,.8,1.15),front:{plant:t<.26?1:t<.42?1-smooth((t-.26)/.16):smooth((t-.64)/.08),fold:.22*hump(t,.28,.42,.5,.64),z:.04*hump(t,.4,.6,.7,.9)},hind:{plant:t<.32?1:t<.50?1-smooth((t-.32)/.18):smooth((t-.74)/.08),fold:.28*hump(t,.40,.52,.62,.76)},wing:{open:.75*hump(t,.18,.42,.8,1.2),flap:.4*hump(t,.3,.4,.7,.9)}};}},
 flutter:{s:2.6,run:(t,c)=>{const crouch=hump(t,.1,.34,.40,.52),up=key(t,[[0,0],[.44,0],[.80,1],[1.15,.62],[1.45,.80],[1.95,0],[9,0]]),fly=smooth((t-.42)/.12)*(1-smooth((t-1.86)/.1)),land=hump(t,1.9,2.02,2.1,2.5);return {rise:.24*up,y:-.10*crouch-.08*land,pitch:(5*crouch-9*hump(t,.42,.6,1.5,1.9)),roll:sin(t*8.3)*3.2*fly,yaw:sin(t*3.7)*4*fly,neckLow:-7*fly+6*land,head:2*fly,ears:-6*fly+12*land,tail:26*fly,front:{plant:1-fly,fold:.38*fly,y:.0},hind:{plant:1-fly,fold:.16*fly,z:-.05*fly},wing:{open:hump(t,.12,.4,1.95,2.5),flap:hump(t,.34,.44,1.8,2.0),quick:1},cue:fly>.5?'flap':null};}},
 stamp:{s:1.7,run:(t,c)=>{const k=c.side>0?'FL':'FR',a=hump(t,.05,.26,.31,.38),b=hump(t,.72,.92,.97,1.04),e=hump(t,0,.2,1.3,1.7);return {neckLow:-7*e,head:7*e,ears:16*e,tail:10*e,tailSide:22*sin(t*7)*e,x:-.018*c.side*(a+b),[k]:{y:.17*(a+b),z:.06*(a+b),tip:34*(a+b)},cue:t>.36&&t<.44||t>1.02&&t<1.1?'stamp':null};}},
 splash:{s:3.0,pause:.5,run:(t,c)=>{const k=c.side>0?'FL':'FR',e=hump(t,0,.35,2.5,3),u=(t-.3)/.72,n=clamp(Math.floor(u),0,2),f=clamp(u-n),work=t>.3&&t<2.46?1:0,l=work*Math.pow(sin(Math.PI*clamp(f/.78)),.8),r=work*key(f,[[0,-.05],[.45,.16],[.74,.20],[1,-.05]]);return {neckLow:30*e,neckHigh:10*e,head:2*e+3*l,ears:-6*e,y:-.012*e,x:-.02*c.side*e,tail:12*e,[k]:{y:.20*l,z:r,tip:(40*l)*(f<.5?1:.3)},cue:work&&f>.72&&f<.84?'splash':null,wing:{ruffle:.3*l}};}},
 scrape:{s:2.4,pause:.5,run:(t,c)=>{const k=c.side>0?'FL':'FR',e=hump(t,0,.35,2,2.4),u=clamp((t-.35)/1.55),l=hump(u,0,.12,.2,.34),r=key(u,[[0,0],[.26,.17],[.92,-.10],[1,0]]);return {neckLow:34*e,neckHigh:12*e,head:4*e,neckYaw:5*c.side*e,ears:-5*e,x:-.02*c.side*e,y:-.012*e,[k]:{y:.075*l+.03*hump(u,.92,.96,.98,1),z:r,tip:18*l+10*hump(u,.3,.5,.8,.95)},cue:u>.3&&u<.9?'scrape':null};}},
 lowerShoulder:{s:3.6,pause:.5,run:(t,c)=>{const e=hump(t,0,1.1,2.5,3.6),k=c.side>0?'FL':'FR',o=c.side>0?'FR':'FL';return {y:-.15*e,z:-.03*e,pitch:10*e,roll:-7*c.side*e,neckLow:14*e,neckHigh:2*e,head:-4*e,neckYaw:26*c.side*e,ears:8*e,[k]:{z:.17*e,y:.03*hump(t,.1,.4,.6,1.0)+.03*hump(t,2.6,2.9,3.1,3.5)},[o]:{y:0},wing:{open:0,show:.12*e}};}},
});
export const ACT_NAMES=Object.freeze(Object.keys(ACTS));
export const LYING=new Set(['hide','lie','sleep']);
/** One act from its beginning to its end. step(dt) -> {pose, ...what else it says}; phase: in, hold, out, done. */
export function createAct(name,{hold=false,side=1,at=null,size=1,seed=7,held=null,reach=0}={}){
 const A=ACTS[name];if(!A)return null;const c={side:side<0?-1:1,at,size,seed,held,reach};let t=0,phase='in',out=0,deep=0,waited=0;const keeps=A.held||hold;
 const pauseAt=(A.pause||.5)*(A.s||0);
 return {name,act:A,ctx:c,top:!!A.top,get phase(){return phase;},get time(){return t;},get lying(){return LYING.has(name)&&deep>.5;},get deep(){return deep;},
  release(){if(phase==='in'||phase==='hold'){if(A.held){phase='out';out=deep;}else{hold=false;if(phase==='hold')phase='out';}}},
  step(dt){
   t+=dt;let o;
   if(A.held){if(phase==='in'){deep=Math.min(1,deep+dt/A.into);if(deep>=1)phase='hold';}else if(phase==='out'){deep=Math.max(0,deep-dt/A.out);if(deep<=0)phase='done';}o=A.hold(deep,t,c);}
   else{if(phase==='in'&&hold&&t>=pauseAt){t=pauseAt;phase='hold';}if(phase==='hold'){waited+=dt;t=pauseAt;}if(t>=A.s){t=A.s;phase='done';}else if(phase==='out')phase='out';o=A.run(t+(phase==='hold'?sin(waited*1.5)*.05:0),c);}
   return {pose:degrees(o),travel:o.travel||0,rise:o.rise||0,aim:o.aim||0,wing:o.wing||null,stance:both(o.stance),cue:o.cue||null,air:!!o.air,keeps};}};
}
export {pack,blankPose,POSE};
