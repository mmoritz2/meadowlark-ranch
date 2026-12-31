/* Boards that lap over one another and roofs of split shingles, for the ranches built of timber (assets/homes/{loon,barleyfold}.js).
   Everything is laid into a Part of assets/homes/parts.js. */
const STRIP=[.924,.770,.616,.462,.308,.155],WIDE=.040;
export function createTimber(X){
 const {T,Part,PI,hash,wall}=X,made=new Map();
 const COLORS={white:['white paint','#f1ede2'],navy:['harbour blue paint','#42505d'],mist:['lake mist paint','#b1b2a8'],barn:['barn red paint','#8f3327'],butter:['butter paint','#e5c987'],leaf:['bottle green paint','#4c6350'],jute:['jute cloth','#b59b6e']};
 const mat=name=>{let m=made.get(name);if(!m)made.set(name,m=name==='cedar'||name==='slate'?shake(name):X.paint(...COLORS[name]));return m;};
 /* lapped boards are darker where the next one lies over them */
 const lapped=name=>{let m=made.get(name+' lapped');if(!m){m=X.paint(COLORS[name][0]+' lapped',COLORS[name][1]);m.vertexColors=true;made.set(name+' lapped',m);}return m;};
 /* the split wood takes its colour from every single shingle */
 function shake(name){const m=X.wood(name+' shingle','#ffffff',9.5,.62);m.vertexColors=true;m.userData.wood=false;m.userData.k=1;return m;}
 const TONES={cedar:['#8d7560','#7c6a59','#9a8067','#6f6257','#857464','#a08a72','#746a62'],slate:['#6f6d68','#5f5e5b','#7b7873','#5a5855','#69665f','#76695c','#636260']},tone={};for(const k in TONES)tone[k]=TONES[k].map(c=>new T.Color(c));
 const geo=(P,U,I,C)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));if(C)g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);const q=g.toNonIndexed();g.dispose();q.computeVertexNormals();return q;};
 /** Lapped boards on the face of a wall that stands in the frame's x-y plane, looking along +z turned by ry. holes {x,y,w,h} as in wall();
     wide(y) = half the width at that height (a gable), or left out for a plain wall of h. */
 function boards(b,{w,h,x=0,y=0,z=0,ry=0,color='white',holes=[],wide=null,pitch=.145,lap=.026,seed=1}){
  const n=Math.max(1,Math.round(h/pitch)),p=h/n,P=[],U=[],I=[],C=[];
  for(let i=0;i<n;i++){const y0=i*p,y1=y0+p,mid=y0+p/2,half=wide?Math.min(wide(y0),w/2):w/2,up=wide?Math.min(wide(y1),w/2):w/2;if(half<.06)continue;let runs=[[-half,half]];
   for(const o of holes){const lo=o.y||0;if(mid<lo||mid>lo+o.h)continue;const l=o.x-o.w/2,r=o.x+o.w/2;runs=runs.flatMap(([a,e])=>r<=a||l>=e?[[a,e]]:[[a,l],[r,e]].filter(([f,t])=>t-f>.03));}
   for(const [a,e]of runs){
    /* a board is 3 to 4.5 m long, the joints lie apart from row to row */
    const cuts=[a];let c=a+1.2+3*hash(i,seed);while(c<e-.8){cuts.push(c);c+=3+1.5*hash(i+cuts.length*7,seed+2);}cuts.push(e);
    for(let k=0;k<cuts.length-1;k++){const l=cuts[k]+(k?.002:0),r=cuts[k+1]-(k<cuts.length-2?.002:0),s=STRIP[hash(i*13+k,seed+5)*6|0],u=hash(i+k*31,seed+6)*6,lt=Math.max(l,-up),rt=Math.min(r,up),o=P.length/3,f=.78,ym=y0+p*f,zm=lap*(1-f)+.003*f,lm=l+(lt-l)*f,rm=r+(rt-r)*f,g=.90+.16*hash(i*17+k,seed+8);
     P.push(l,y0,lap, r,y0,lap, rm,ym,zm, lm,ym,zm, rt,y1,.003, lt,y1,.003, l,y0,lap, r,y0,lap, r,y0,0, l,y0,0);
     U.push(l/1.8+u,s-WIDE/2, r/1.8+u,s-WIDE/2, rm/1.8+u,s+WIDE*(f-.5), lm/1.8+u,s+WIDE*(f-.5), rt/1.8+u,s+WIDE/2, lt/1.8+u,s+WIDE/2, l/1.8+u,s, r/1.8+u,s, r/1.8+u,s+.004, l/1.8+u,s+.004);
     for(const c of[1.04,1.04,.97,.97,.40,.40,.34,.34,.26,.26])C.push(c*g,c*g,c*g);
     I.push(o,o+1,o+2,o,o+2,o+3,o+3,o+2,o+4,o+3,o+4,o+5,o+6,o+8,o+7,o+6,o+9,o+8);}}}
  if(P.length)b.put(geo(P,U,I,C),lapped(color),x,y,z,[0,ry,0],null);return b;}
 /** a floor of boards that run along z, w wide and d deep; its top lies at y */
 function deck(b,{w,d,x=0,y=0,z=0,kind='oak',pitch=.135}){const n=Math.round(w/pitch);for(let i=0;i<n;i++)b.box(w/n-.007,.036,d+.03*hash(i,3),kind,x-w/2+(i+.5)*w/n,y-.018-.004*hash(i,5),z,null,.006);return b;}
 /** Upright boards with a batten over every joint. high(x) = how tall the wall is there (a gable), or left out for a plain wall of h. */
 function upright(b,{w,h,x=0,y=0,z=0,ry=0,color='barn',holes=[],high=null,pitch=.27,seed=1}){
  const n=Math.max(1,Math.round(w/pitch)),p=w/n,P=[],U=[],I=[],top=q=>high?high(q):h;
  const quad=(l,r,f,a,e,d)=>{const s=STRIP[hash(l*31+seed,seed+5)*6|0],u=hash(l*17,seed+6)*6,o=P.length/3;P.push(l,f,d,r,f,d,r,e,d,l,a,d);U.push(f/1.8+u,s-WIDE/2,f/1.8+u,s+WIDE/2,e/1.8+u,s+WIDE/2,a/1.8+u,s-WIDE/2);I.push(o,o+1,o+2,o,o+2,o+3);};
  const bar=(m,f,t)=>{const o=P.length/3,l=m-.026,r=m+.026,d=.030,s=STRIP[hash(m*23,seed)*6|0],u=hash(m*11,seed)*6;P.push(l,f,.004,l,f,d,r,f,d,r,f,.004,l,t,.004,l,t,d,r,t,d,r,t,.004);for(const v of[f,t])for(const q of[-.5,-.3,.3,.5])U.push(v/1.8+u,s+q*WIDE*.4);for(let k=0;k<3;k++)I.push(o+k,o+k+1,o+k+5,o+k,o+k+5,o+k+4);};
  const cut=(l,r,tall)=>{let runs=[[0,tall]];for(const o of holes){if(r<=o.x-o.w/2+.01||l>=o.x+o.w/2-.01)continue;const f=o.y||0,t=f+o.h;runs=runs.flatMap(([a,e])=>t<=a||f>=e?[[a,e]]:[[a,f],[t,e]].filter(([q,k])=>k-q>.03));}return runs;};
  for(let i=0;i<n;i++){const l=-w/2+i*p,edges=[l];for(const o of holes)for(const e of[o.x-o.w/2,o.x+o.w/2])if(e>l+.02&&e<l+p-.02)edges.push(e);edges.push(l+p);edges.sort((a,c)=>a-c);
   for(let k=0;k<edges.length-1;k++){const a=edges[k],e=edges[k+1],ta=top(a),te=top(e);for(const [f,t]of cut(a,e,Math.max(ta,te)))quad(a,e,f,t>=Math.max(ta,te)-.001?ta:Math.min(t,ta),t>=Math.max(ta,te)-.001?te:Math.min(t,te),.003);}
   if(i)for(const [f,t]of cut(l-.02,l+.02,top(l)))bar(l,f,t);}
  b.put(geo(P,U,I),mat(color),x,y,z,[0,ry,0],null);return b;}
 /** A wall of lapped boards with real openings: the inside is a plain wall of planks as thick as t, the boards lie on its face. */
 function clad(b,{w,h,t=.18,x=0,y=0,z=0,ry=0,color='white',inner='cream',holes=[],top=null,wide=null,solid=true,...more}){
  wall(b,{w,h,t,mat:inner,holes,top,x,y,z,ry,solid});const f=t/2+.001;boards(b,{w,h:wide?more.tall:h,x:x+Math.sin(ry)*f,y,z:z+Math.cos(ry)*f,ry,color,holes,wide,...more});return b;}
 /** the plain board round an opening, and its little roof against the rain */
 function casing(b,{x,y=0,z,w,h,ry=0,color='white',proud=.055,wide=.115,sill=true}){const c=Math.cos(ry),s=Math.sin(ry),at=(u,v,q,W,H,D)=>b.box(W,H,D,mat(color),x+u*c+q*s,y+v,z-u*s+q*c,[0,ry,0],.008);
  for(const q of[-1,1])at(q*(w/2+wide/2-.01),h/2,proud/2,wide,h+(y>.2?.02:0),proud);at(0,h+wide*.55,proud/2+.004,w+wide*2+.05,wide*1.1,proud+.01);at(0,h+wide*1.15,proud*.7+.012,w+wide*2+.12,.028,proud+.05);if(sill&&y>.2)at(0,-.045,proud*.8,w+wide*2+.06,.075,proud+.06);}
 /** One slope of shingles: its upper edge at (x,y,z), falling along the frame's +z turned by ry. cutL/cutR(t) take metres off its ends (t 0 at the top … 1), for hips and valleys. */
 function shingles(b,{len,run,drop,x=0,y=0,z=0,ry=0,kind='cedar',row=.19,pitch=.165,seed=1,cutL=null,cutR=null}){
  const L=Math.hypot(run,drop),rows=Math.max(2,Math.round(L/row)),q=L/rows,dy=drop/L,dz=run/L,P=[],U=[],C=[],I=[],set=tone[kind];
  for(let r=0;r<rows;r++){const t0=r*q,t1=t0+q,f=(r+.5)/rows,a=-len/2+(cutL?cutL(f):0),e=len/2-(cutR?cutR(f):0);if(e-a<.08)continue;let u=a-pitch*hash(r,seed)*.8,k=0;
   while(u<e){const wide=pitch*(.68+.70*hash(r*57+k,seed+1)),l=Math.max(u,a)+.003,g=Math.min(u+wide,e)-.003;u+=wide;k++;if(g-l<.02)continue;
    const i=r*131+k,down=t1+.010+.030*hash(i,seed+3),lift=.018+.010*hash(i,seed+4),tilt=.006*(hash(i,seed+8)-.5),col=set[hash(i,seed+7)*set.length|0],sh=.86+.26*hash(i,seed+9),o=P.length/3,s=STRIP[hash(i,seed+2)*6|0]+(hash(i,seed+5)-.5)*.03,uu=hash(i,seed+6)*8,v=(g-l)*.12;
    const at=(X,t,n)=>P.push(X,-t*dy+n*dz,t*dz+n*dy);at(l,t0-.02,.003);at(g,t0-.02,.003);at(g,down,lift+tilt);at(l,down,lift-tilt);at(l,down,lift-tilt);at(g,down,lift+tilt);at(g,down,-.01);at(l,down,-.01);
    U.push(uu,s,uu,s+v,uu+q/1.8,s+v,uu+q/1.8,s, uu,s,uu,s+v,uu+.02,s+v,uu+.02,s);for(const w of[.74,.74,1,1,.42,.42,.36,.36])C.push(col.r*sh*w,col.g*sh*w,col.b*sh*w);
    I.push(o,o+2,o+1,o,o+3,o+2,o+4,o+6,o+5,o+4,o+7,o+6);}}
  if(P.length)b.put(geo(P,U,I,C),mat(kind),x,y,z,[0,ry,0],null);return b;}
 /** A gable roof whose ridge runs along x: two slopes, the boards under them, the edge boards and a cap on the ridge. bend = {at,rise}: a barn roof with a knee. */
 function gable(b,{len,half,rise,y,x=0,z=0,kind='cedar',trim='white',over=.0,bend=null,seed=1,cap=true,thick=.12}){
  const M=mat(trim);const slope=(r0,h0,r1,h1,s)=>{const run=r1-r0,drop=h0-h1,L=Math.hypot(run,drop);for(const q of[1,-1]){shingles(b,{len,run,drop,x,y:y+h0,z:z+q*r0,ry:q>0?0:PI,kind,seed:seed+s+(q>0?0:4)});
    /* the deck under the shingles closes the roof from below */
    const a=Math.atan2(drop,run),c=(r0+r1)/2,v=(h0+h1)/2;b.box(len-.04,thick,L-.02,X.M('oak'),x,y+v-thick*.56*Math.cos(a),z+q*(c-thick*.5*Math.sin(a)),[q*a,0,0],0);
    for(const e of[-1,1])b.box(.05,.20,L+.04,M,x+e*(len/2+.012),y+v-.055*Math.cos(a),z+q*(c-.05*Math.sin(a)),[q*a,0,0],.008);}};
  if(bend){slope(0,rise,half*bend.at,rise*bend.rise,1);slope(half*bend.at,rise*bend.rise,half,0,2);}else slope(0,rise,half,0,1);
  for(const q of[-1,1])b.box(len+.05,.17,.045,M,x,y-.075,z+q*(half+.004),null,.008);
  if(cap)for(const q of[-1,1]){const a=bend?Math.atan2(rise*(1-bend.rise),half*bend.at):Math.atan2(rise,half);b.box(len+.06,.026,.20,X.M('shingle'),x,y+rise+.028-.085*Math.sin(a),z+q*.085*Math.cos(a),[q*a,0,0],.006);}
  return b;}
 /** a little house on the ridge that lets the warm air out: four posts, slats, its own roof; the top of its spike is given back */
 function cupola(b,x,y,z,{w=1.1,h=1.0,trim='white',kind='cedar',slats='white'}={}){const M=mat(trim),S=mat(slats);b.box(w+.16,.5,w+.16,M,x,y+.05,z,null,.012);b.box(w+.30,.07,w+.30,M,x,y+.33,z,null,.015);
  for(const p of[-1,1])for(const q of[-1,1])b.box(.13,h,.13,M,x+p*(w/2-.065),y+.36+h/2,z+q*(w/2-.065),null,.01);b.box(w-.2,h,w-.2,'soot',x,y+.36+h/2,z,null,0);
  const n=Math.round(h/.115);for(let i=0;i<n;i++)for(const [dx,dz,r]of[[0,1,0],[0,-1,PI],[1,0,PI/2],[-1,0,-PI/2]])b.box(w-.27,.012,.10,S,x+dx*(w/2-.07),y+.42+(i+.5)*(h-.1)/n,z+dz*(w/2-.07),[dz*.62,r&&dz===0?0:0,dx*-.62].map((v,k)=>k===1?(dx?PI/2:0):k===0?(dx?.62*dx:.62*dz):0),0);
  b.box(w+.24,.10,w+.24,M,x,y+.36+h+.04,z,null,.015);const Y=y+.36+h+.08,R=(w+.44)/2,H=.72;for(let i=0;i<4;i++)X.turned(b,x,Y+H,z,i*PI/2,()=>shingles(b,{len:R*2,run:R,drop:H,kind,row:.15,pitch:.14,seed:i+3,cutL:t=>R*(1-t),cutR:t=>R*(1-t)}));
  b.ball(.07,.10,.07,'brass',x,Y+H+.05,z,null,10);b.box(.03,.9,.03,'iron',x,Y+H+.45,z,null,0);return[x,Y+H+.9,z];}
 /** a turned post with a foot and a collar, as porches have them */
 function post(b,x,y,z,h,{color='white',r=.075}={}){const M=mat(color);b.box(r*2.7,.34,r*2.7,M,x,y+.17,z,null,.015);b.lathe([[r*1.05,.34],[r*1.25,.38],[r*.95,.44],[r*.82,.60],[r*1.02,h*.42],[r*.86,h*.78],[r*1.12,h-.36],[r*1.35,h-.33],[r*.95,h-.28],[r*1.02,h-.18]],M,x,y,z,14);b.box(r*2.7,.18,r*2.7,M,x,y+h-.09,z,null,.012);}
 /** a rail with thin staves between two points at the same height */
 function rail(b,x0,z0,x1,z1,y,{color='white',h=.86}={}){const M=mat(color),L=Math.hypot(x1-x0,z1-z0),ry=Math.atan2(-(z1-z0),x1-x0),cx=(x0+x1)/2,cz=(z0+z1)/2;b.box(L,.06,.09,M,cx,y+h,cz,[0,ry,0],.012);b.box(L,.05,.06,M,cx,y+.12,cz,[0,ry,0],.008);const n=Math.round(L/.135);for(let i=1;i<n;i++){const t=i/n;b.box(.032,h-.15,.032,M,x0+(x1-x0)*t,y+.12+(h-.12)/2,z0+(z1-z0)*t,[0,ry,0],0);}b.solid(L,h,.12,cx,y,cz,ry);}
 return{deck,mat,boards,upright,clad,casing,shingles,gable,cupola,post,rail,COLORS};
}
