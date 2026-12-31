/* The posts of the four houses (features/season-quests.js): an oak post with an iron arm, a painted shield that hangs from it and stirs in the wind,
   the name on a board below and a small box with a slot, where the house leaves its riders their tokens. All pictures are painted here. */
const PI=Math.PI,TOP=.50,LOW=-.64,HALF=.50,W0=560,H0=640;
/* what each house carries, and where riders come from (the sign looks that way) */
const SIGN=Object.freeze({
 cottonwood:{from:[47,-50],ground:['#5d8a4d','#2f5a33'],paint:tree},
 barleyfold:{from:[220,-110],ground:['#cf9235','#94591c'],paint:sheaf},
 coyote:{from:[-220,130],ground:['#cc6d3c','#82321d'],paint:coyote},
 hollowpeak:{from:[-160,-210],ground:['#7fb4d2','#2f5c80'],paint:peaks}});
const CREAM='#f5ead0',GOLD='#e4b95a',INK='#2b1d14';
/* ---- the four pictures; the middle of the shield is 0,0 and it is about 5 wide and 6 high ---- */
function tree(c,die){
 c.strokeStyle=CREAM;c.lineCap='round';
 const limb=(x,y,a,l,w)=>{const x1=x+Math.sin(a)*l,y1=y-Math.cos(a)*l;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.sin(a*.6)*l*.5,y-Math.cos(a*.6)*l*.55,x1,y1);c.stroke();if(w<.05)return;for(const s of[-1,1])limb(x1,y1,a+s*(.34+.2*die()),l*(.70+.1*die()),w*.6);};
 limb(0,1.75,0,1.05,.34);c.lineWidth=.12;for(const[x,b]of[[-.75,.25],[.8,.22],[-.35,.35],[.4,.36]]){c.beginPath();c.moveTo(0,1.45);c.quadraticCurveTo(x*.35,1.75,x,1.75+b*.4);c.stroke();}
 const leaf=(x,y,s,a,col)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.fillStyle=col;c.beginPath();c.moveTo(0,-1);c.bezierCurveTo(.35,-.55,1,-.1,.62,.42);c.bezierCurveTo(.4,.68,.12,.52,0,.42);c.bezierCurveTo(-.12,.52,-.4,.68,-.62,.42);c.bezierCurveTo(-1,-.1,-.35,-.55,0,-1);c.fill();c.restore();};
 for(let i=0;i<150;i++){const a=die()*6.283,r=Math.sqrt(die()),x=Math.cos(a)*r*1.62,y=-.72+Math.sin(a)*r*1.12;leaf(x,y,.17+.07*die(),die()*6.283,[CREAM,CREAM,GOLD,'#cfe0a4','#f1d58a'][die()*5|0]);}
}
function sheaf(c,die){
 for(let i=-3;i<=3;i++){const top=[i*.52,-1.55+Math.abs(i)*.24],foot=[-i*.30,1.75];c.strokeStyle='#f3dfae';c.lineWidth=.075;c.lineCap='round';c.beginPath();c.moveTo(...foot);c.quadraticCurveTo(0,.65,top[0]*.62,top[1]+1.25);c.lineTo(...top);c.stroke();
  const dx=top[0]-top[0]*.62,dy=-1.25,l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l;c.strokeStyle=GOLD;c.lineWidth=.026;for(let k=0;k<9;k++)for(const s of[-1,1]){const q=k*.135,x=top[0]-ux*q,y=top[1]-uy*q;c.beginPath();c.moveTo(x,y);c.lineTo(x+ux*.62+s*-uy*(.10+.05*k*.3),y+uy*.62+s*ux*(.10+.05*k*.3));c.stroke();}
  for(let k=8;k>=0;k--)for(const s of[-1,1]){const q=k*.135,x=top[0]-ux*q-uy*s*.085,y=top[1]-uy*q+ux*s*.085;c.fillStyle=k%2?CREAM:'#f8dc95';c.beginPath();c.ellipse(x,y,.15,.072,Math.atan2(uy,ux)+s*.42,0,6.3);c.fill();c.lineWidth=.018;c.strokeStyle='#8a5a22';c.stroke();}}
 c.fillStyle='#a43d2c';c.beginPath();c.ellipse(0,.72,.40,.15,0,0,6.3);c.fill();for(const s of[-1,1]){c.beginPath();c.moveTo(0,.72);c.quadraticCurveTo(s*.55,.30,s*.72,.62);c.quadraticCurveTo(s*.55,.90,0,.74);c.fill();c.beginPath();c.moveTo(s*.05,.78);c.lineTo(s*.34,1.42);c.lineTo(s*.56,1.28);c.closePath();c.fill();}
}
function coyote(c,die){
 const g=c.createRadialGradient(.35,-.7,.1,.35,-.7,1.35);g.addColorStop(0,'#fff1c8');g.addColorStop(.72,'#f7c667');g.addColorStop(1,'#eda13e');c.fillStyle=g;c.beginPath();c.arc(.35,-.7,1.28,0,6.3);c.fill();
 c.fillStyle='#54201a';c.beginPath();c.moveTo(-3,1.35);c.lineTo(-2.0,1.02);c.lineTo(-1.1,1.12);c.lineTo(-.2,.86);c.lineTo(.9,1.06);c.lineTo(1.7,.9);c.lineTo(3,1.3);c.lineTo(3,3);c.lineTo(-3,3);c.fill();
 /* it sits on its heels, the nose to the sky */
 c.fillStyle=INK;c.beginPath();c.moveTo(-.96,-1.50);c.lineTo(-.80,-1.56);c.bezierCurveTo(-.56,-1.36,-.36,-1.16,-.18,-1.06);c.lineTo(.10,-1.16);c.bezierCurveTo(.12,-.98,.06,-.86,.0,-.78);c.bezierCurveTo(.10,-.50,.34,-.22,.52,.10);c.bezierCurveTo(.72,.44,.76,.76,.72,1.0);c.bezierCurveTo(1.06,1.02,1.40,.84,1.52,.52);c.bezierCurveTo(1.70,.90,1.36,1.24,.86,1.24);c.lineTo(.02,1.22);c.lineTo(.12,1.06);c.lineTo(.32,1.02);c.bezierCurveTo(.16,.86,.10,.66,.02,.50);c.lineTo(-.02,1.02);c.lineTo(.0,1.20);c.lineTo(-.42,1.20);c.lineTo(-.38,1.08);c.lineTo(-.24,1.02);c.bezierCurveTo(-.36,.60,-.52,.20,-.50,-.22);c.bezierCurveTo(-.50,-.48,-.44,-.66,-.46,-.82);c.bezierCurveTo(-.56,-.90,-.68,-1.0,-.74,-1.08);c.lineTo(-.90,-1.20);c.lineTo(-.76,-1.24);c.closePath();c.fill();
 c.strokeStyle='#e9963f';c.lineWidth=.035;for(const l of[[-.36,-.6,-.30,.1,-.18,.6],[.12,-.42,.46,.06,.56,.5]]){c.beginPath();c.moveTo(l[0],l[1]);c.quadraticCurveTo(l[2],l[3],l[4],l[5]);c.stroke();}
 for(const[x,h]of[[-1.62,.95],[1.95,.7]]){c.strokeStyle=INK;c.lineCap='round';c.lineWidth=.17;c.beginPath();c.moveTo(x,1.5);c.lineTo(x,1.5-h*1.35);c.stroke();c.lineWidth=.12;for(const s of[-1,1]){c.beginPath();c.moveTo(x,1.5-h*(.55+.16*s));c.lineTo(x+s*.27,1.5-h*(.55+.16*s));c.lineTo(x+s*.27,1.5-h*(.95+.16*s));c.stroke();}}
}
function peaks(c,die){
 const hill=(pts,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(-3,3);for(const p of pts)c.lineTo(...p);c.lineTo(3,3);c.fill();};
 hill([[-3,.9],[-1.9,-.05],[-1.35,.35],[1.4,.2],[2.1,-.35],[3,.7]],'#9cc6dc');
 hill([[-3,1.25],[-1.75,.20],[-.62,-1.18],[.16,-.10],[.78,-.74],[1.9,.65],[3,1.3]],'#27435c');
 c.fillStyle=CREAM;for(const p of[[[-.62,-1.18],[-1.16,-.52],[-.93,-.60],[-.80,-.30],[-.60,-.62],[-.42,-.22],[-.26,-.56],[-.14,-.50]],[[.78,-.74],[.44,-.39],[.58,-.38],[.72,-.10],[.90,-.40],[1.06,-.18],[1.18,-.24]]]){c.beginPath();p.forEach((q,i)=>c[i?'lineTo':'moveTo'](...q));c.fill();}
 hill([[-3,1.5],[-1.2,1.02],[.3,1.28],[1.6,.98],[3,1.5]],'#e4eef2');
 for(const[x,y,s]of[[-1.55,1.42,.72],[-1.05,1.38,.5],[1.32,1.36,.62],[1.72,1.42,.8],[.86,1.44,.42]]){c.fillStyle='#1d3a3c';for(let k=0;k<4;k++){const w=s*(.17+.11*k),t=y-s*(1.35-.31*k);c.beginPath();c.moveTo(x,t-s*.12);c.lineTo(x+w,t+s*.36);c.lineTo(x-w,t+s*.36);c.fill();}c.fillRect(x-.03,y,.06,.12);}
 c.save();c.translate(.55,-1.55);c.strokeStyle=CREAM;c.lineCap='round';for(let i=0;i<6;i++){c.rotate(PI/3);c.lineWidth=.062;c.beginPath();c.moveTo(0,0);c.lineTo(0,-.50);for(const[y,l]of[[-.22,.13],[-.36,.10]])for(const s of[-1,1]){c.moveTo(0,y);c.lineTo(s*l,y-l*.8);}c.stroke();}c.restore();
}
/* ---- wood under paint ---- */
const dice=n=>()=>(n=(n*16807)%2147483647)/2147483647;
function planks(c,w,h,[a,b],die,n){
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let i=0;i<n;i++){c.fillStyle=`rgba(${die()<.5?'0,0,0':'255,240,210'},${.03+.05*die()})`;c.fillRect(i*w/n,0,w/n,h);}
}
function worn(c,w,h,die,n){
 for(let i=0;i<520;i++){const x=die()*w,l=20+110*die();c.strokeStyle=`rgba(${die()<.6?'30,18,8':'255,238,205'},${.03+.07*die()})`;c.lineWidth=.6+1.2*die();c.beginPath();const y=die()*h;c.moveTo(x,y);c.bezierCurveTo(x+2*die(),y+l*.3,x-2*die(),y+l*.6,x+1.5*die(),y+l);c.stroke();}
 for(let i=1;i<n;i++){const x=i*w/n;c.fillStyle='rgba(20,10,4,.62)';c.fillRect(x-1.3,0,2.6,h);c.fillStyle='rgba(255,235,200,.16)';c.fillRect(x+1.5,0,1.4,h);}
 for(let i=0;i<46;i++){const k=i<30?Math.round(die()*n)*w/n+(die()-.5)*9:die()*w,y=die()*h,s=2+7*die();c.fillStyle=`rgba(${120+40*die()|0},${88+26*die()|0},58,.55)`;c.beginPath();c.ellipse(k,y,s*.35,s*1.5,(die()-.5)*.3,0,6.3);c.fill();}
}
const canvas=(w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e;};
export function buildHousePost(G,h){
 const T=G.THREE,art=G.world.ranchBuilderArt,K=art?.kit,S=SIGN[h.id];if(!K||!S)return null;
 const root=new T.Group(),{oak,aged,iron,brass,stone}=K.mats;root.name='House post | '+h.name;
 /* ---- the post: laid stones round its foot, chamfered oak, a cap, the iron arm and the token box ---- */
 {const b=new K.Model('House post | timber'),die=dice(77+h.id.length*13);
  for(let i=0;i<9;i++){const a=i/9*2*PI+.2*die(),r=.25+.03*die();b.box(.20+.05*die(),.17+.08*die(),.17,stone,Math.sin(a)*r,.06,Math.cos(a)*r,[0,a,0],.035);}
  b.box(.17,3.02,.17,aged,0,1.45,0,null,.022);b.box(.235,.05,.235,oak,0,2.965,0);b.mesh(new T.ConeGeometry(.155,.13,4,1),oak,0,3.055,0,[0,PI/4,0]);
  for(const y of[2.80,2.56])b.box(.182,.035,.182,iron,0,y,0,null,.004);
  b.box(1.20,.045,.045,iron,.62,2.80,0,null,.008);b.tube([[.09,2.22,0],[.20,2.40,0],[.42,2.54,0],[.62,2.62,0],[.74,2.78,0]],.016,iron);
  b.torus(.075,.013,iron,.215,2.585,0,null,PI*1.7);b.torus(.05,.011,iron,1.245,2.845,0,null,PI*1.55);
  /* the box: a slot in front, a sloping lid, a strap round the post */
  b.box(.30,.30,.20,oak,0,1.18,.185,null,.012);b.box(.35,.035,.27,aged,0,1.355,.195,[.22,0,0]);b.box(.15,.02,.012,iron,0,1.255,.289);b.box(.17,.045,.006,brass,0,1.255,.286);b.cylinder(.016,.016,.02,brass,0,1.10,.292,[PI/2,0,0],12);b.box(.184,.03,.184,iron,0,1.10,0,null,.003);
  root.add(b.finish());}
 /* ---- the shield and the name, hanging ---- */
 const swing=new T.Group();swing.position.set(.70,2.775,0);root.add(swing);const drop=-.155-TOP;
 {const c=new K.Model('House post | hangers');for(const x of[-.33,.33]){for(let i=0;i<3;i++)c.torus(.022,.006,iron,x,-.028-i*.036,0,[0,i%2?PI/2:0,0]);}
  for(const x of[-.27,.27])for(let i=0;i<2;i++)c.torus(.018,.005,iron,x,drop+LOW*.80-.062-.03*i+.10,0,[0,i%2?PI/2:0,0]);swing.add(c.finish());}
 const outline=k=>{const s=new T.Shape(),x=HALF*k,t=TOP+(k-1)*.5,l=LOW-(k-1)*.62;s.moveTo(-x,t);s.quadraticCurveTo(-x*.5,t-.035,0,t+.022);s.quadraticCurveTo(x*.5,t-.035,x,t);s.lineTo(x,.02);s.bezierCurveTo(x,-.30,x*.55,l+.17,0,l);s.bezierCurveTo(-x*.55,l+.17,-x,-.30,-x,.02);s.closePath();return s;};
 const die=dice(1009+h.name.length*37+h.id.charCodeAt(0)),face=canvas(W0,H0),c=face.getContext('2d');planks(c,W0,H0,S.ground,die,5);
 c.save();c.translate(W0/2,H0*TOP/(TOP-LOW)+18);c.scale(W0/5.6,W0/5.6);S.paint(c,die);c.restore();worn(c,W0,H0,die,5);
 /* a gilded line inside the rim */
 {const px=(x,y)=>[(x+HALF)*W0,(TOP-y)*H0/(TOP-LOW)],pts=outline(.90).getPoints(24);for(const[col,w]of[['rgba(30,16,6,.55)',12],[GOLD,7],['rgba(255,240,190,.55)',2]]){c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.beginPath();pts.forEach((p,i)=>c[i?'lineTo':'moveTo'](...px(p.x,p.y)));c.closePath();c.stroke();}}
 const tex=e=>{const t=new T.CanvasTexture(e);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;},paint=(e,name)=>new T.MeshStandardMaterial({name:'House post | '+name,map:tex(e),roughness:.68,normalMap:aged.normalMap,normalScale:new T.Vector2(.22,.22)});
 const flat=(g,m,z,turn,hw,t,l)=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+hw)/(2*hw),(p.getY(i)-l)/(t-l));const o=new T.Mesh(g,m);o.position.z=turn?-z:z;if(turn)o.rotation.y=PI;o.receiveShadow=true;return o;};
 const board=new T.Group();board.position.y=drop;swing.add(board);
 {const m=paint(face,h.id);for(const back of[false,true])board.add(flat(new T.ShapeGeometry(outline(.985),14),m,.026,back,HALF,TOP,LOW));
  const rim=outline(1.045);rim.holes.push(new T.Path(outline(.955).getPoints(18).reverse()));const g=new T.ExtrudeGeometry(rim,{depth:.062,bevelEnabled:true,bevelThickness:.010,bevelSize:.010,bevelSegments:2,curveSegments:14});g.translate(0,0,-.031);
  const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getY(i)/1.8,p.getX(i)/1.8);const o=new T.Mesh(g,oak);o.castShadow=o.receiveShadow=true;board.add(o);}
 {const w=1.02,hh=.17,y=LOW-.075,e=canvas(720,120),x=e.getContext('2d'),d=dice(311+h.id.length);planks(x,720,120,['#7a5a38','#5a3f26'],d,1);for(let i=0;i<220;i++){x.strokeStyle=`rgba(${d()<.6?'24,12,4':'235,205,160'},${.05+.10*d()})`;x.lineWidth=.8+d();const Y=d()*120,X=d()*700;x.beginPath();x.moveTo(X,Y);x.bezierCurveTo(X+60,Y+3*d(),X+120,Y-3*d(),X+180*d()+60,Y);x.stroke();}
  x.textAlign='center';x.textBaseline='middle';x.font='600 68px "Baloo 2","Nunito",Georgia,serif';const word=h.id.toUpperCase().split('').join('\u200a');const k=Math.min(1,630/x.measureText(word).width);x.translate(360,66);x.scale(k,1);x.fillStyle='rgba(20,8,2,.75)';x.fillText(word,1.5,3.5);x.fillStyle=CREAM;x.fillText(word,0,0);
  const m=paint(e,h.id+' name'),q=new K.Model('House post | name board');q.box(w+.03,hh+.03,.036,aged,0,0,0);const o=q.finish();o.position.y=drop+y;swing.add(o);for(const back of[false,true]){const f=flat(new T.PlaneGeometry(w,hh),m,.0195,back,w/2,hh/2,-hh/2);f.position.y=drop+y;swing.add(f);}}
 swing.traverse(o=>{if(o.isMesh)o.onBeforeRender=()=>{};});   // it moves, so it stays out of the bundles of standing things
 root.rotation.y=Math.atan2(S.from[0]-h.x,S.from[1]-h.z);
 let t=Math.abs(h.x);return {group:root,stir(dt,wind=1){t+=dt;swing.rotation.x=(.022+.030*wind)*Math.sin(t*1.7)+.012*wind*Math.sin(t*3.1);swing.rotation.z=.008*wind*Math.sin(t*2.3);}};
}
