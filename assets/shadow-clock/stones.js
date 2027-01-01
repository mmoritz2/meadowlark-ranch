/* What the Shadow Clock looks like: the tall stones, the slabs, the old clock table, the light through an eye. The shapes come
   from tools/shadow-clock/bake.mjs, the rock pictures are the ones the waterfall already uses. No lights are added to the scene. */
import {EYE,EYE_R,FACE,STONES,HOURS,HOLLOWS,sunAt,spotOf} from './rules.mjs?v=valley-tales-3';
import {PICTURES,SIGNS,carve,grooves} from './pictures.mjs?v=1';
const FILE=new URL('../models/shadow-clock/stones.bin?v=1',import.meta.url).href;
/** the rocks: colour, how much moss, lichen and snow, and what lies on it */
const ROCK={grey:{tint:'#d3cfc4',moss:.62,lichen:.55,snow:0},dark:{tint:'#a9aaa6',moss:.80,lichen:.75,snow:0},red:{tint:'#d99467',moss:0,lichen:.16,snow:0},snow:{tint:'#b4b9bd',moss:.10,lichen:.45,snow:1},home:{tint:'#d8d2c4',moss:.30,lichen:.50,snow:0}};
export async function loadShapes(T,url=FILE){
 const a=await(await fetch(url)).arrayBuffer(),v=new DataView(a),len=v.getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(a,4,len))),base=4+len,out={};
 for(const p of head.parts){const q=new Uint16Array(a,base+p.pos,p.n*3),pos=new Float32Array(p.n*3);for(let i=0;i<q.length;i++)pos[i]=p.lo[i%3]+q[i]/65535*(p.hi[i%3]-p.lo[i%3]);
  const g=new T.BufferGeometry(),n=new T.InterleavedBuffer(new Int8Array(a,base+p.nor,p.n*4),4);g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.InterleavedBufferAttribute(n,3,0,true));g.setAttribute('shade',new T.InterleavedBufferAttribute(n,1,3,true));
  g.setIndex(new T.BufferAttribute(p.wide?new Uint32Array(a,base+p.ix,p.t*3):new Uint16Array(a,base+p.ix,p.t*3),1));g.computeBoundingSphere();g.computeBoundingBox();g.name='Shadow Clock | '+p.name;out[p.name]=g;}
 return out;}
const NOISE=`
float scH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float scN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(scH(i),scH(i+vec3(1,0,0)),f.x),mix(scH(i+vec3(0,1,0)),scH(i+vec3(1,1,0)),f.x),f.y),mix(mix(scH(i+vec3(0,0,1)),scH(i+vec3(1,0,1)),f.x),mix(scH(i+vec3(0,1,1)),scH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float scF(vec3 p){return scN(p)*.5+scN(p*2.1+3.7)*.27+scN(p*4.3+9.1)*.15+scN(p*9.1+1.3)*.08;}`;
export function createStones({THREE:T,map,normal}){
 const blank=new T.DataTexture(new Uint8Array([128,128,0,255]),1,1);blank.needsUpdate=true;
 /** one program for every stone; what differs are numbers */
 function material(rock){
  const r=ROCK[rock],u={scNor:{value:normal},scCarve:{value:blank},scSize:{value:1},scGlow:{value:0},scMoss:{value:r.moss},scLichen:{value:r.lichen},scSnow:{value:r.snow},scWild:{value:0},scFace:{value:0},scSpot:{value:new T.Vector3(0,0,0)}};
  const m=new T.MeshStandardMaterial({name:'Shadow Clock | '+rock+' stone',map,color:r.tint,roughness:.93,metalness:0,envMapIntensity:.55});m.userData.u=u;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
   sh.vertexShader='attribute float shade;varying vec3 scP;varying vec3 scO;varying float scA;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nscP=position;scO=normal;scA=shade;');
   sh.fragmentShader='uniform mat3 normalMatrix;uniform sampler2D scNor,scCarve;uniform float scSize,scGlow,scMoss,scLichen,scSnow,scWild,scFace;uniform vec3 scSpot;varying vec3 scP;varying vec3 scO;varying float scA;vec3 scNn;vec4 scC;float scTop,scSoft,scWhite;\n'+NOISE+'\n'+sh.fragmentShader
    .replace('#include <map_fragment>',`
    vec3 scB=normalize(scO),scW=pow(abs(scB),vec3(5.));scW/=scW.x+scW.y+scW.z;vec3 scQ=scP*vec3(.17,.125,.17)+.11,scQf=scP*vec3(.62,.50,.62);
    vec3 scRock=texture2D(map,scQ.zy).rgb*scW.x+texture2D(map,scQ.xz+.37).rgb*scW.y+texture2D(map,scQ.xy+.71).rgb*scW.z;
    vec3 scGrain=texture2D(map,scQf.zy+.2).rgb*scW.x+texture2D(map,scQf.xz+.6).rgb*scW.y+texture2D(map,scQf.xy+.9).rgb*scW.z;
    float scL=dot(scRock,vec3(.2126,.7152,.0722)),scG=dot(scGrain,vec3(.2126,.7152,.0722));
    // one grown block: the cracks of the picture are only a little darker, the grain is fine
    scL=mix(.36,scL,.62);scRock=mix(vec3(scL),scRock,.22)*mix(1.,.62+scG*1.05,.55)*1.32;
    vec3 tx=(texture2D(scNor,scQ.zy).xyz+texture2D(scNor,scQf.zy+.2).xyz*.75)*2.-1.75,ty=(texture2D(scNor,scQ.xz+.37).xyz+texture2D(scNor,scQf.xz+.6).xyz*.75)*2.-1.75,tz=(texture2D(scNor,scQ.xy+.71).xyz+texture2D(scNor,scQf.xy+.9).xyz*.75)*2.-1.75;
    vec3 scD=vec3(0.,tx.y,tx.x)*scW.x+vec3(ty.x,0.,ty.y)*scW.y+vec3(tz.x,tz.y,0.)*scW.z;
    // a carving lies on top of a slab, or stands on both faces of a tall stone round its eye
    scTop=scFace>.5?smoothstep(.45,.75,abs(scB.z)):step(.7,scB.y)*step(0.,scP.y-(scSize>1.2?.6:-.2));vec2 cu=(scFace>.5?vec2(scP.x,scFace-scP.y):scP.xz)/(2.*scSize)+.5;scC=vec4(.5,.5,0.,1.);
    if(scTop>.01&&max(abs(cu.x-.5),abs(cu.y-.5))<.5)scC=texture2D(scCarve,cu);else scTop=0.;float dress=scFace>.5?1.-smoothstep(.85,1.12,distance(scP.xy,vec2(0.,scFace))):scTop*(1.-smoothstep(.86,1.02,length(scP.xz)/scSize));
    scRock=mix(scRock,vec3(.40+.10*(scL-.4)),dress*(scFace>.5?.35:.72));
    float big=scF(scP*1.3+2.),mid=scF(scP*4.7),fine=scF(scP*17.);
    diffuseColor.rgb*=scRock*mix(.80,1.16,big)*mix(.42,1.,scA);
    diffuseColor.rgb*=mix(1.,.52,smoothstep(.25,.95,scC.b)*scTop*(scFace>.5?.72:1.));
    // rain has run down for a thousand years
    float run=smoothstep(.52,.78,scN(vec3(scP.x*5.5,scP.y*.55,scP.z*5.5)))*(1.-abs(scB.y))*smoothstep(6.,2.,scP.y);diffuseColor.rgb*=1.-.26*run;
    float split=scN(vec3(scP.x*2.3+scP.y*.35,scP.y*.42,scP.z*2.3)),cr=smoothstep(.035,.0,abs(split-.5))*(1.-abs(scB.y))*smoothstep(.35,.7,scN(scP*.9+4.));diffuseColor.rgb*=1.-.5*cr;
    // lichen: pale rings and a little rust
    float li=smoothstep(.60,.68,scN(scP*3.1+5.)*.62+fine*.42)*scLichen,ri=smoothstep(.70,.76,scN(scP*4.3+15.)*.66+fine*.40)*scLichen;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.52,.42)*(.75+.5*fine),li*.62);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.33,.09)*(.7+.6*fine),ri*.55);
    // moss: on top, near the ground, in the hollows
    float mo=scB.y*.55+smoothstep(1.3,-.1,scP.y)*.42+(1.-scA)*.55+(mid-.5)*1.1+(big-.5)*.9;scSoft=smoothstep(.62,.86,mo+scMoss*.60-.30)*step(.01,scMoss);
    float wild=smoothstep(.02,.16,scWild*1.25-.12-(mid*.6+big*.45-.12)*(1.-.55*length(scP.xz)));scSoft=max(scSoft,wild*step(.5,scB.y));float slab_=step(scSize,1.2)*step(scFace,.5),sand_=step(scMoss,.01)*step(scSnow,.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(mix(vec3(.040,.058,.016),vec3(.135,.165,.046),smoothstep(.2,.8,scN(scP*38.)*.55+fine*.6)),vec3(.24,.235,.085),smoothstep(.66,.95,scN(scP*24.+7.)*.6+mid*.55)*.7)*(.62+.6*scA),scSoft*.95*(1.-sand_));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.215,.085)*(.72+.5*fine+.25*mid),scSoft*sand_);
    scWhite=smoothstep(.42,.66,scB.y+(mid-.5)*.8)*scSnow*step(.3,scP.y+scSize)*mix(1.,wild,slab_);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.84,.90),scWhite);
    float flat_=(1.-max(scSoft*.75,scWhite*.85))*(1.-(scFace>.5?.55:.82)*dress);
    scNn=scB+scD*.62*flat_+vec3(fine-.5+.8*(scN(scP*46.)-.5)*scSoft,0.,scN(scP*21.)-.5+.8*(scN(scP*46.+9.)-.5)*scSoft)*(.22+scSoft*1.5)*(1.-scWhite);
    if(scTop>.01){float open_=1.-max(scSoft*.8,0.);vec2 lean_=(scC.rg-.502)*3.6*open_*scTop*step(.004,abs(scC.r-.502)+abs(scC.g-.502));scNn+=scFace>.5?vec3(lean_.x,-lean_.y,0.):vec3(lean_.x,0.,lean_.y);}
    scNn=normalize(scNn);`)
    .replace('#include <normal_fragment_maps>','normal=normalize(normalMatrix*scNn);')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(scTop>.01)totalEmissiveRadiance+=vec3(1.,.62,.20)*smoothstep(.35,1.,scC.b)*scGlow*(1.-scSoft)*scTop;
    if(scSpot.z>.003){vec2 q=(scP.xz-scSpot.xy)/vec2(.31,1.24);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.70,.36)*(1.-smoothstep(.45,1.12,length(q)))*scSpot.z*mix(2.3,.75,max(scWhite,sand_*.6))*step(.35,scB.y)*mix(1.,.45,smoothstep(.35,.95,scC.b)*scTop*(1.-scSoft));}`);};
  m.customProgramCacheKey=()=>'shadow-clock-stone-3';return m;}
 const cut=(size,draw)=>{const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d',{willReadFrequently:true});grooves(x,size,draw);const t=new T.DataTexture(carve(x.getImageData(0,0,size,size).data,size),size,size);t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.needsUpdate=true;return t;};
 const kept=new Map();
 /** a picture, cut for the slab */
 const picture=id=>{if(!kept.has(id))kept.set(id,cut(768,(c,k)=>{c.save();c.scale(7.68,7.68);c.translate(50,50);c.scale(.80,.80);c.translate(-50,-50);for(const [d,w]of PICTURES[id]){c.lineWidth=w*k*1.35;c.stroke(new Path2D(d));}c.restore();}));return kept.get(id);};
 /** the words round the table and the sign of each hour beside its hollow */
 const face=()=>{if(!kept.has('face'))kept.set('face',cut(1024,(c,k)=>{const S=1024/3.16;c.save();c.translate(512,512);c.scale(S,S);
  HOURS.forEach(h=>{const a=sunAt(h.day).turn+Math.PI;
   c.save();c.translate(Math.sin(a)*.70,Math.cos(a)*.70);c.rotate(-a);c.scale(.0115,.0115);c.translate(-12,-12);c.lineWidth=1.9*k;for(const d of SIGNS[h.id])c.stroke(new Path2D(d));c.restore();
   c.lineWidth=.020*k;c.beginPath();c.moveTo(Math.sin(a)*.34,Math.cos(a)*.34);c.lineTo(Math.sin(a)*.53,Math.cos(a)*.53);c.stroke();});
  c.restore();}));return kept.get('face');};
 /** rings and rays round an eye */
 const eye=()=>{if(!kept.has('eye'))kept.set('eye',cut(768,(c,k)=>{const S=768/2;c.save();c.translate(384,384);c.scale(S,S);const m=1/1.1;for(const [r,w]of[[.46,.050],[.60,.040]]){c.lineWidth=w*k*m;c.beginPath();c.arc(0,0,r*m,0,7);c.stroke();}
  c.lineWidth=.042*k*m;for(let i=0;i<16;i++){const a=(i+.5)/16*Math.PI*2,l=i%4===3||i%4===0?.90:.82;c.beginPath();c.moveTo(Math.cos(a)*.70*m,Math.sin(a)*.70*m);c.lineTo(Math.cos(a)*l*m,Math.sin(a)*l*m);c.stroke();}c.restore();}));return kept.get('eye');};
 return {material,picture,face,eye,blank,dispose(){for(const t of kept.values())t.dispose();blank.dispose();}};}

/* ---- the bronze hours ---- */
let hourArt=null;
/** the pictures of the five signs, drawn once for the clock, the round door and the cave */
function drawHours(T){if(hourArt)return hourArt;
 const N=256,cv=document.createElement('canvas');cv.width=N*5;cv.height=N;const c=cv.getContext('2d',{willReadFrequently:true}),col=document.createElement('canvas');col.width=N*5;col.height=N;const p=col.getContext('2d');
 HOURS.forEach((h,i)=>{c.save();c.beginPath();c.rect(i*N,0,N,N);c.clip();c.translate(i*N,0);grooves(c,N,(x,k)=>{x.save();x.scale(N/24,N/24);x.translate(12,12);x.scale(.62,.62);x.translate(-12,-12);x.lineWidth=2.1*k;for(const d of SIGNS[h.id])x.stroke(new Path2D(d));x.restore();x.lineWidth=7*k;x.beginPath();x.arc(N/2,N/2,N*.44,0,7);x.stroke();});c.restore();});
 const im=c.getImageData(0,0,N*5,N).data;const q=p.createImageData(N*5,N),o=q.data;let k=9301;for(let i=0;i<o.length;i+=4){k=Math.imul(k^k>>>15,0x2c1b3c6d)+i|0;const d=im[i]/255,n=.86+.28*((k>>>8&1023)/1023);o[i]=185*(1-.62*d)*n+30*d;o[i+1]=138*(1-.45*d)*n+42*d;o[i+2]=69*(1-.35*d)*n+34*d;o[i+3]=255;}p.putImageData(q,0,0);
 const map=new T.CanvasTexture(col),bump=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=bump.anisotropy=4;return hourArt={map,bump};}
export function hourMarks(T){const {map,bump}=drawHours(T);
 const mat=new T.MeshStandardMaterial({name:'Shadow Clock | bronze hours',map,bumpMap:bump,bumpScale:-3.2,metalness:.82,roughness:.40,envMapIntensity:1.15,emissive:'#ff9a2e',emissiveIntensity:0});
 return HOURS.map((h,i)=>{const g=new T.CylinderGeometry(.158,.162,.034,44,1),uv=g.attributes.uv,po=g.attributes.position,no=g.attributes.normal;for(let k=0;k<uv.count;k++){const top=no.getY(k)>.5;uv.setXY(k,(i+(top?.5+po.getX(k)/.162*.488:.035))/5,top?.5-po.getZ(k)/.162*.488:.5);}
  const m=new T.Mesh(g,mat);m.name='Shadow Clock | '+h.name;m.castShadow=m.receiveShadow=true;m.userData.hour=h.id;return m;});}

/* ---- the light through the eye ---- a soft shaft with dust in it, and the pool of light it makes on the grass ---- */
export function createBeam(T){
 const g=new T.CylinderGeometry(1,1,1,28,1,true);g.translate(0,.5,0);
 const mat=new T.ShaderMaterial({name:'Shadow Clock | evening light',transparent:true,depthWrite:false,side:T.FrontSide,blending:T.AdditiveBlending,premultipliedAlpha:true,uniforms:{on:{value:0},t:{value:0},low:{value:0},hue:{value:new T.Color(1,.70,.34)}},
  vertexShader:'varying vec3 vN;varying vec3 vP;varying vec2 vU;varying vec3 vA;void main(){vU=vec2(uv.x,position.y);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*vec3(normal.x,0.,normal.z));vA=normalize(mat3(modelMatrix)*vec3(0.,1.,0.));gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:NOISE+'uniform float on,t,low;uniform vec3 hue;varying vec3 vN;varying vec3 vP;varying vec2 vU;varying vec3 vA;void main(){vec3 v=normalize(cameraPosition-vP);v=normalize(v-vA*dot(v,vA)*.98);float c=clamp(dot(normalize(vN),v),0.,1.),far=distance(cameraPosition,vP);float body=c*c*c*(1.5-.5*c);float dust=.55+.80*scF(vP*1.3+vec3(t*.10,-t*.05,t*.07));float mote=smoothstep(.86,.97,scN(vP*64.+vec3(t*.7,t*.3,-t*.5)))*.55*smoothstep(1.5,5.,far)*smoothstep(26.,12.,far);float ends=smoothstep(0.,.02,vU.y)*mix(1.,.50,vU.y)*smoothstep(-.02,.62,vP.y-low);float near=smoothstep(.6,4.5,far);gl_FragColor=vec4(hue*body*(dust+mote)*ends*on*near*.27,0.);}'});
 const m=new T.Mesh(g,mat);m.name='Shadow Clock | light through the eye';m.frustumCulled=false;m.renderOrder=6;m.visible=false;m.raycast=()=>{};
 const p=new T.PlaneGeometry(2,2);p.rotateX(-Math.PI/2);const pm=new T.ShaderMaterial({name:'Shadow Clock | pool of light',transparent:true,depthWrite:false,blending:T.AdditiveBlending,premultipliedAlpha:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,uniforms:{on:{value:0},hue:{value:new T.Color(1,.72,.32)}},
  vertexShader:'varying vec2 vU;varying vec3 vP;void main(){vU=position.xz;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:NOISE+'uniform float on;uniform vec3 hue;varying vec2 vU;varying vec3 vP;void main(){float r=length(vU),k=1.-smoothstep(.40,.98,r);gl_FragColor=vec4(hue*vec3(.62,.80,.62)*k*on*.115*(.55+.9*scF(vP*9.)),0.);}'});
 const pool=new T.Mesh(p,pm);pool.name='Shadow Clock | pool of light';pool.renderOrder=5;pool.visible=false;pool.raycast=()=>{};pool.scale.set(.36,1,1.38);
 const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),up=new T.Vector3(0,1,0);
 return {mesh:m,pool,
  /** from the eye to the ground; `lie` is how the ground lies there, `over` how high the pool hangs over it */
  set(from,to,on,t,lie){m.visible=on>.004;pool.visible=m.visible;if(!m.visible)return;a.copy(from);b.copy(to);d.subVectors(b,a);const l=d.length();m.position.copy(a);m.quaternion.setFromUnitVectors(up,d.normalize());m.scale.set(EYE_R*.93,l+1.0,EYE_R*.93);m.updateMatrix();mat.uniforms.on.value=on;mat.uniforms.t.value=t;mat.uniforms.low.value=to.y;pm.uniforms.on.value=on;pool.position.copy(to);if(lie)pool.quaternion.copy(lie);},
  hide(){m.visible=pool.visible=false;}};}
/** a spark where the sun looks through, seen from far off */
export function createGlint(T){
 const N=128,cv=document.createElement('canvas');cv.width=cv.height=N;const c=cv.getContext('2d');let g=c.createRadialGradient(64,64,0,64,64,62);g.addColorStop(0,'rgba(255,250,232,1)');g.addColorStop(.10,'rgba(255,226,160,.85)');g.addColorStop(.32,'rgba(255,180,84,.22)');g.addColorStop(1,'rgba(255,150,50,0)');c.fillStyle=g;c.fillRect(0,0,N,N);
 c.globalCompositeOperation='lighter';for(const [a,l,w]of[[0,62,2.6],[Math.PI/2,62,2.6],[Math.PI/4,34,1.6],[-Math.PI/4,34,1.6]]){c.save();c.translate(64,64);c.rotate(a);g=c.createLinearGradient(-l,0,l,0);g.addColorStop(0,'rgba(255,190,100,0)');g.addColorStop(.5,'rgba(255,238,205,.95)');g.addColorStop(1,'rgba(255,190,100,0)');c.fillStyle=g;c.beginPath();c.moveTo(-l,0);c.lineTo(0,-w);c.lineTo(l,0);c.lineTo(0,w);c.fill();c.restore();}
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;const m=new T.Sprite(new T.SpriteMaterial({name:'Shadow Clock | spark',map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0}));m.visible=false;m.raycast=()=>{};m.renderOrder=7;return m;}

/* ---- everything set up in the valley ---- */
export async function buildClock({G,T,scene,ground,home,rec,small=false,warm}){
 const rock=G.world.fallsLandscape?.rock?.material;if(!rock?.map||!rock.normalMap)throw Error('The rock pictures are not there yet');
 const shapes=await loadShapes(T),kit=createStones({THREE:T,map:rock.map,normal:rock.normalMap}),group=new T.Group();group.name='The Shadow Clock';group.userData.collisionIgnore=true;
 const mesh=(g,m,name)=>{const o=new T.Mesh(g,m);o.name='Shadow Clock | '+name;o.castShadow=o.receiveShadow=true;o.userData.collisionIgnore=true;return o;};
 const mats={},matOf=r=>{if(!mats[r]){mats[r]=kit.material(r);const u=mats[r].userData.u;u.scFace.value=EYE;u.scSize.value=1.1;}return mats[r];},marks=hourMarks(T),sets=[];
 for(const s of STONES){
  const g=new T.Group(),y=ground(s.x,s.z),m=matOf(s.rock),near=mesh(shapes[s.shape],m,s.name),far=mesh(shapes[s.shape+'-far'],m,s.name+' from afar');
  g.position.set(s.x,y,s.z);g.rotation.y=FACE;if(s.flip){near.scale.x=far.scale.x=-1;}far.visible=true;near.visible=false;g.add(near,far);group.add(g);
  const at=spotOf(s,ground),lay=kit.material(s.rock),slab=mesh(shapes.slab,lay,'the slab of '+s.land),u=lay.userData.u;u.scSize.value=1.04;
  // it lies as the ground lies
  const e=.9,nx=(ground(at.x-e,at.z)-ground(at.x+e,at.z))/(2*e),nz=(ground(at.x,at.z-e)-ground(at.x,at.z+e))/(2*e),n=new T.Vector3(nx,1,nz).normalize();
  slab.position.set(at.x,ground(at.x,at.z)-.015,at.z);slab.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),FACE+Math.PI));slab.visible=false;group.add(slab);
  const set={s,g,near,far,slab,u,at:new T.Vector3(at.x,slab.position.y+.08,at.z),eye:new T.Vector3(s.x,y+EYE,s.z),mark:marks.find(k=>k.userData.hour===s.hour),dressed:false,awake:!!rec.found[s.id]};
  u.scWild.value=set.awake?0:.50;set.moss=ROCK[s.rock].moss;u.scMoss.value=set.awake?Math.min(.12,set.moss):set.moss;sets.push(set);}
 /* the table at home */
 const tg=new T.Group(),tm=kit.material('home'),near=mesh(shapes.table,tm,'the old clock'),far=mesh(shapes['table-far'],tm,'the old clock from afar');tm.userData.u.scSize.value=1.58;tg.position.set(home.x,ground(home.x,home.z)-.05,home.z);tg.add(near,far);group.add(tg);
 HOLLOWS.slice(0,5).forEach(([x,z],i)=>{const m=marks[i];m.position.set(x,.838,z);m.rotation.y=sunAt(HOURS[i].day).turn;m.userData.rest=[x,.838,z];tg.add(m);});
 const beam=createBeam(T),glint=createGlint(T);group.add(beam.mesh,beam.pool,glint);
 if(warm){group.visible=true;for(const q of sets)q.slab.visible=true;await warm(group);}
 const table={g:tg,near,far,u:tm.userData.u,at:tg.position,dressed:false};
 return {group,sets,table,marks,beam,glint,kit,shapes,
  /** the pictures are cut only when somebody comes near */
  dress(set,show){matOf(set.s.rock).userData.u.scCarve.value=kit.eye();set.u.scCarve.value=kit.picture(show||'sun');set.dressed=show||'sun';},
  dressTable(){table.u.scCarve.value=kit.face();table.dressed=true;},
  dispose(){group.removeFromParent();kit.dispose();for(const g of Object.values(shapes))g.dispose();}};}
