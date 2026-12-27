/* Her horse beside her on the rein, as plain numbers: where he goes while she walks. She is at his cheek, he keeps her pace,
   is a moment behind when she sets off and a step ahead when she stops; his forehand follows her and his hind feet come after,
   round a bend as in a straight line; when she walks into him he gives way, when she goes backwards he backs up.
   Metres and seconds; heading h looks along (sin h, cos h), his left is (cos h, -sin h). side: 1 = she is on his left. */
export const LEAD=Object.freeze({beside:.62,ahead:.98,hind:.50,near:.44,back:.75,fast:3.5,turn:1.15});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>a-Math.PI*2*Math.round(a/(Math.PI*2));
/** Where she stands beside him: x on her side, z along him, and how far she is turned from where he looks. */
export function besideHim(e,her,side){const s=Math.sin(e.heading),c=Math.cos(e.heading),dx=her.x-e.x,dz=her.z-e.z;return {x:(dx*c-dz*s)*side,z:dx*s+dz*c,turn:wrap(her.heading-e.heading)};}
export function createFollow(){
 const S={side:1,size:1,over:0,vf:0,vl:0,w:0,wait:0,still:9,going:false,flip:0,stuck:0,free:0,gone:0,x:0,z:0};
 return {state:S,
  /** e {x,z,heading}, her {x,z,heading}; size: how big he is */
  begin(e,her,size){const p=besideHim(e,her,1);Object.assign(S,{side:p.x<0?-1:1,size,over:0,vf:0,vl:0,w:0,wait:0,still:9,going:false,flip:0,stuck:0,free:0,gone:0,x:Math.abs(p.x),z:p.z});return S;},
  /** One step: he is moved; her {x,z,heading,vx,vz}. Returns {speed, back}: how fast his feet go, and whether backwards. */
  step(dt,e,her){
   // something pushed the two of them past each other: then she leads him from the other side
   {const q=besideHim(e,her,S.side);S.over=q.x<-.20?S.over+dt:0;if(S.over>.12){S.over=0;S.side=-S.side;S.flip=0;}}
   const z0=S.size,D=LEAD.beside*(.45+.55*z0),A=LEAD.ahead*z0,sn=Math.sin(e.heading),cs=Math.cos(e.heading),p=besideHim(e,her,S.side),uf=her.vx*sn+her.vz*cs,ul=(her.vx*cs-her.vz*sn)*S.side,u=Math.hypot(uf,ul),moving=u>.12;
   S.x=p.x;S.z=p.z;S.still=moving?0:S.still+dt;S.wait=moving?S.wait+dt:0;
   const far=p.z-A;
   // he lets her take a step before he takes his, and does not shuffle about for a hand's breadth
   if(moving&&(S.wait>.30||Math.abs(far)>.16)||Math.abs(far)>.50||p.x>D+.75)S.going=true;else if(!moving&&S.still>.25&&Math.abs(far)<.24&&Math.abs(p.x-D)<.40&&Math.abs(S.vf)<.25)S.going=false;
   // which way round he comes when she has turned about: always the same way until he looks where she looks
   if(Math.abs(p.turn)>2.3){if(!S.flip)S.flip=S.side;}else if(Math.abs(p.turn)<1.6)S.flip=0;
   const turn=S.flip?S.flip*Math.abs(p.turn):p.turn;
   let w=0,vf=0,vl=0;
   if(S.going){
    const err=p.x-D,push=err<0?6*err:Math.abs(err)<.10&&!moving?0:2.4*err;
    // his forehand goes with her, his hind feet stay on their line: that is what turns him
    const lean=clamp((ul*(err<0||ul>0||err<.35?1:0)+push)/(A+LEAD.hind*z0),-1.1,1.1)*S.side;
    const own=moving?clamp((turn-Math.sign(turn)*Math.min(Math.abs(turn),.10))*1.25,-1,1)*Math.min(1,u/.7):0;
    w=clamp(lean+own,-LEAD.turn,LEAD.turn);
    vf=clamp(uf+S.w*p.x*S.side+2.4*far,-LEAD.back,u<1.9?Math.max(1.72,u*1.15):LEAD.fast);   // beside somebody who walks he does not break into a trot
    vl=clamp(ul*S.side-S.w*p.z+(err<0?5:2)*err*S.side,-1.1,1.1);
    if(!moving&&Math.abs(far)<.12)vf*=.5;
   }
   const go=S.vf<vf?2.6:4.6;S.vf+=clamp(vf-S.vf,-go*dt,go*dt);S.vl+=(vl-S.vl)*(1-Math.exp(-dt*9));S.w+=(w-S.w)*(1-Math.exp(-dt*7));
   if(!S.going&&Math.abs(S.vf)<.02){S.vf=0;if(Math.abs(S.vl)<.01)S.vl=0;if(Math.abs(S.w)<.01)S.w=0;}
   e.x+=(S.vf*sn+S.vl*cs)*dt;e.z+=(S.vf*cs-S.vl*sn)*dt;e.heading=wrap(e.heading+S.w*dt);S.gone+=Math.abs(S.vf)*dt;
   // never through her: whatever happens, he is moved off her
   {const q=besideHim(e,her,S.side),room=LEAD.near*(.40+.60*z0)-q.x;if(room>0&&q.z>-.8*z0&&q.z<1.35*z0){const g=Math.min(room,2.2*dt),s=Math.sin(e.heading),c=Math.cos(e.heading);e.x-=c*g*S.side;e.z+=s*g*S.side;}}
   let feet=Math.hypot(S.vf,S.vl*.75)+Math.abs(S.w)*.30*z0;if(Math.abs(S.vf)<1.85)feet=Math.min(feet,1.85);return {speed:feet<.05?0:feet,back:S.vf<-.05&&Math.abs(S.vf)>Math.abs(S.vl)*1.2};
  },
  /** How fast she may go (now: how fast she goes): at a jog he trots beside her, nobody drags a horse that cannot follow,
   * and out of a jog the two of them come to a halt together. */
  pace(want,now=0){if(now>1.7&&want<now)want=Math.max(want,now-.40);const far=S.z-LEAD.ahead*S.size,top=far>1.1||S.x>LEAD.beside+1.3?.15:far>.6?.9:Math.abs(S.w)>.7?1.2:2.9;return clamp(want,-.62,top);},
  /** Something stands in his way (moved: how far he was pushed off his line in this step): after a while he goes through. */
  held(dt,moved,far){S.stuck=moved>.2*dt&&far>1.2?S.stuck+dt:Math.max(0,S.stuck-dt*2);if(S.stuck>1.6){S.stuck=0;S.free=2.4;}S.free=Math.max(0,S.free-dt);return S.free>0;}};
}
