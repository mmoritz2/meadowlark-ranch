// A picture on the graphics card takes four bytes a pixel: 16 MB for 2048 x 2048, 21 with its smaller copies, and the whole
// ranch 2.6 GB. Graphics chips also read pictures in packed blocks of 4 x 4 pixels, 16 bytes each: a quarter of the room,
// and quicker to draw from, because four times as many pixels fit into the same reading. The files cannot bring them along
// (they would be four times as big, and every kind of device wants another kind), so the graphics card packs them itself,
// after the ordinary picture has arrived: one drawn pixel of the pass below is one packed block.
//  - BC7, mode 6 (computers): two corner colours of 7 bits and one shared bit, 16 steps between them.
//  - ASTC 4 x 4 (iPhone, iPad, newer Android, Apple computers): two corner colours of 192 levels, 16 steps; blocks with
//    clearness 8 steps.
// Each block looks for the line through its 16 colours that misses them least, and is improved twice.
// tools/picture-press-check.cjs compares every picture of the ranch with its packed form.
import {plainPicture} from './picture-strips.mjs?v=quick-load-1';
import {SCENERY,sleepPicture} from './sleeping-pictures.mjs?v=phone-sleep-1';
export const PRESS_KINDS=Object.freeze(['astc','bc7']);
/* ---- the tables ASTC needs: 192 levels are written as six bits and a digit of three, five such digits in eight bits ---- */
const digits=T=>{const b=(n,k=1)=>T>>n&(1<<k)-1;let C,t0,t1,t2,t3,t4;
 if(b(2,3)===7){C=b(5,3)<<2|b(0,2);t4=t3=2;}else{C=b(0,5);if(b(5,2)===3){t4=2;t3=b(7);}else{t4=b(7);t3=b(5,2);}}
 const c=(n,k=1)=>C>>n&(1<<k)-1;
 if(c(0,2)===3){t2=2;t1=c(4);t0=c(3)<<1|c(2)&~c(3)&1;}else if(c(2,2)===3){t2=2;t1=2;t0=c(0,2);}else{t2=c(4);t1=c(2,2);t0=c(1)<<1|c(0)&~c(1)&1;}
 return t0+3*t1+9*t2+27*t3+81*t4;};
const fives=Q=>{const b=(n,k=1)=>Q>>n&(1<<k)-1;let q0,q1,q2,C;
 if(b(1,2)===3&&b(5,2)===0){q2=b(0)<<2|(b(4)&~b(0)&1)<<1|b(3)&~b(0)&1;q1=q0=4;}
 else{if(b(1,2)===3){q2=4;C=b(3,2)<<3|(~b(5,2)&3)<<1|b(0);}else{q2=b(5,2);C=b(0,5);}if((C&7)===5){q1=4;q0=C>>3&3;}else{q1=C>>3&3;q0=C&7;}}
 return q0+5*q1+25*q2;};
/** 256 x RGBA: nearest level of a value (six bits + digit << 6), the value that level stands for, the eight bits of five digits.
 *  A second row the same for 160 levels: five bits and a digit of five, three such digits in seven bits. */
export function astcTable(){
 const out=new Uint8Array(2048),value=[],code=new Array(243).fill(-1);
 for(let d=0;d<3;d++)for(let m=0;m<64;m++){const a=m&1?511:0,f=m>>5&1,B=f<<8|(m>>4&1)<<7|(m>>3&1)<<6|(m>>2&1)<<5|(m>>1&1)<<4|f;value.push([a&128|(d*5+B^a)>>2,m|d<<6]);}
 for(let x=0;x<256;x++){let best=null;for(const v of value)if(!best||Math.abs(v[0]-x)<Math.abs(best[0]-x))best=v;out[x*4]=best[1];out[x*4+1]=best[0];}
 for(let T=0;T<256;T++){const k=digits(T);if(k<243&&code[k]<0)code[k]=T;}
 for(let k=0;k<243;k++)out[k*4+2]=code[k];
 const second=[],pack=new Array(125).fill(-1);
 for(let d=0;d<5;d++)for(let m=0;m<32;m++){const a=m&1?511:0,e=m>>4&1,B=e<<8|(m>>3&1)<<7|(m>>2&1)<<6|(m>>1&1)<<5|e;second.push([a&128|(d*6+B^a)>>2,m|d<<5]);}
 for(let x=0;x<256;x++){let best=null;for(const v of second)if(!best||Math.abs(v[0]-x)<Math.abs(best[0]-x))best=v;out[1024+x*4]=best[1];out[1024+x*4+1]=best[0];}
 for(let Q=0;Q<128;Q++){const k=fives(Q);if(k<125&&pack[k]<0)pack[k]=Q;}
 for(let k=0;k<125;k++)out[1024+k*4+2]=pack[k];
 return out;
}
const VERTEX=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp usampler2D;
uniform sampler2D picture;uniform int level;uniform bool srgb;layout(location=0) out uvec4 block;
vec4 px[16];
vec4 read(ivec2 at){vec4 c=texelFetch(picture,at,level);
 if(srgb)c.rgb=mix(12.92*c.rgb,1.055*pow(max(c.rgb,vec3(1e-7)),vec3(1./2.4))-.055,step(vec3(.0031308),c.rgb));
 return floor(clamp(c,0.,1.)*255.+.5);}
// The line through the colours: where they spread most.
void line(out vec4 a,out vec4 b){
 vec4 mid=vec4(0.),lo=vec4(255.),hi=vec4(0.);for(int i=0;i<16;i++){mid+=px[i];lo=min(lo,px[i]);hi=max(hi,px[i]);}mid/=16.;
 mat4 m=mat4(0.);for(int i=0;i<16;i++){vec4 d=px[i]-mid;m+=outerProduct(d,d);}
 vec4 span=hi-lo,v=span;float most=max(max(span.r,span.g),max(span.b,span.a));
 if(most<.5){a=b=mid;return;}
 // Start in the column of the widest channel, so that two channels that go against each other are found as well.
 v=span.r==most?m[0]:span.g==most?m[1]:span.b==most?m[2]:m[3];
 for(int k=0;k<6;k++){float s=max(max(abs(v.r),abs(v.g)),max(abs(v.b),abs(v.a)));if(s<1e-6)break;v=m*(v/s);}
 float s=length(v);if(s<1e-6){a=lo;b=hi;return;}v/=s;
 float t0=1e9,t1=-1e9;for(int i=0;i<16;i++){float t=dot(px[i]-mid,v);t0=min(t0,t);t1=max(t1,t);}
 a=clamp(mid+v*t0,0.,255.);b=clamp(mid+v*t1,0.,255.);}
`;
// One try: write the corners as the format can, give every pixel its step, and count what is missed. Then the best corners
// for exactly these steps are worked out (least squares), and it tries again.
const SEARCH=`
int at[16];float missed;ivec4 k0,k1;int s0,s1;
void attempt(vec4 a,vec4 b){
 ivec4 q0,q1;int p0,p1;vec4 c0=corner(a,q0,p0),c1=corner(b,q1,p1),d=c1-c0;float dd=dot(d,d),sum=0.;int now[16];
 for(int i=0;i<16;i++){int n=dd<.25?0:int(clamp(floor(dot(px[i]-c0,d)/dd*STEPS+.5),0.,STEPS));now[i]=n;vec4 e=px[i]-(c0+d*part(n));sum+=dot(e,e);}
 if(sum<missed){missed=sum;at=now;k0=q0;k1=q1;s0=p0;s1=p1;}}
void better(out vec4 a,out vec4 b){
 float aa=0.,ab=0.,bb=0.;vec4 ax=vec4(0.),bx=vec4(0.);
 for(int i=0;i<16;i++){float t=part(at[i]),u=1.-t;aa+=u*u;ab+=u*t;bb+=t*t;ax+=px[i]*u;bx+=px[i]*t;}
 float det=aa*bb-ab*ab;if(abs(det)<1e-4){a=ax/max(aa+ab,1e-4);b=a;return;}
 a=clamp((ax*bb-bx*ab)/det,0.,255.);b=clamp((bx*aa-ax*ab)/det,0.,255.);}
void search(){vec4 a,b;missed=1e20;line(a,b);attempt(a,b);for(int k=0;k<2;k++){better(a,b);attempt(a,b);}}
void load(){ivec2 o=ivec2(gl_FragCoord.xy)*4,most=textureSize(picture,level)-1;for(int i=0;i<16;i++)px[i]=read(min(o+ivec2(i&3,i>>2),most));}
bool solid(){for(int i=0;i<16;i++)if(px[i].a<254.5)return false;return true;}
`;
// The other way: one channel gets corners and steps of its own (four steps, as for the rest). For blocks whose colours do
// not lie on a line: a relief, whose two directions have nothing to do with each other, or clear edges.
const APART=`
int own[16],rest[16];float apart;int turn;ivec4 r0,r1;ivec2 o01;
float quarter(int n){return n==0?0.:n==1?21./64.:n==2?43./64.:1.;}
void separate(int ch){
 vec4 mask=vec4(1.);mask[ch]=0.;vec4 mid=vec4(0.);float lo=255.,hi=0.;for(int i=0;i<16;i++){mid+=px[i];lo=min(lo,px[i][ch]);hi=max(hi,px[i][ch]);}mid/=16.;
 vec4 v=vec4(0.);mat4 m=mat4(0.);for(int i=0;i<16;i++){vec4 d=(px[i]-mid)*mask;m+=outerProduct(d,d);}
 v=m[0][0]>=m[1][1]&&m[0][0]>=m[2][2]&&m[0][0]>=m[3][3]?m[0]:m[1][1]>=m[2][2]&&m[1][1]>=m[3][3]?m[1]:m[2][2]>=m[3][3]?m[2]:m[3];
 for(int k=0;k<4;k++){float s=max(max(abs(v.r),abs(v.g)),max(abs(v.b),abs(v.a)));if(s<1e-6)break;v=m*(v/s);}
 float s=length(v);if(s>1e-6)v/=s;float t0=0.,t1=0.;for(int i=0;i<16;i++){float t=dot((px[i]-mid),v);t0=min(t0,t);t1=max(t1,t);}
 vec4 a=clamp(mid+v*t0,0.,255.),b=clamp(mid+v*t1,0.,255.);a[ch]=lo;b[ch]=hi;
 for(int k=0;k<3;k++){
  ivec4 q0,q1;ivec2 o;vec4 c0,c1;pair(a,b,ch,q0,q1,o,c0,c1);vec4 d=(c1-c0)*mask;float dd=dot(d,d),od=c1[ch]-c0[ch],sum=0.;int now[16],alone[16];
  float aa=0.,ab=0.,bb=0.,ca=0.,cb=0.,cc=0.,cx=0.,cy=0.;vec4 ax=vec4(0.),bx=vec4(0.);
  for(int i=0;i<16;i++){
   int n=dd<.25?0:int(clamp(floor(dot(px[i]-c0,d)/dd*3.+.5),0.,3.)),j=abs(od)<.5?0:int(clamp(floor((px[i][ch]-c0[ch])/od*3.+.5),0.,3.));now[i]=n;alone[i]=j;
   float t=quarter(n),u=1.-t,g=quarter(j),h=1.-g;vec4 e=px[i]-(c0+d*t);e[ch]=px[i][ch]-(c0[ch]+od*g);sum+=dot(e,e);
   aa+=u*u;ab+=u*t;bb+=t*t;ax+=px[i]*u;bx+=px[i]*t;ca+=h*h;cb+=h*g;cc+=g*g;cx+=px[i][ch]*h;cy+=px[i][ch]*g;}
  if(sum<apart){apart=sum;turn=ch;rest=now;own=alone;r0=q0;r1=q1;o01=o;}
  float det=aa*bb-ab*ab,dc=ca*cc-cb*cb;if(abs(det)>1e-4){a=clamp((ax*bb-bx*ab)/det,0.,255.);b=clamp((bx*aa-ax*ab)/det,0.,255.);}
  if(abs(dc)>1e-4){a[ch]=clamp((cx*cc-cy*cb)/dc,0.,255.);b[ch]=clamp((cy*ca-cx*cb)/dc,0.,255.);}else{a[ch]=c0[ch];b[ch]=c1[ch];}
 }}
// Only where the line misses by more than about two steps of 255 a pixel; the channel to try is the one it misses most.
void trySeparate(bool clearToo){apart=1e20;turn=-1;if(missed<200.)return;
 vec4 c0,c1,sum=vec4(0.);ends(c0,c1);for(int i=0;i<16;i++){vec4 e=px[i]-mix(c0,c1,part(at[i]));sum+=e*e;}
 if(!clearToo)sum.a=-1.;float most=max(max(sum.r,sum.g),max(sum.b,sum.a));int first=sum.r==most?0:sum.g==most?1:sum.b==most?2:3;separate(first);
 if(apart>missed*.5){sum[first]=-2.;most=max(max(sum.r,sum.g),max(sum.b,sum.a));separate(sum.r==most?0:sum.g==most?1:sum.b==most?2:3);}}
`;
const BC7=COMMON+`
const float STEPS=15.;bool full;
float part(int n){return float((n*64*2+15)/30)/64.;}
vec4 corner(vec4 e,out ivec4 q,out int p){
 vec4 q0=clamp(floor(e*.5+.5),0.,127.),q1=clamp(floor((e-1.)*.5+.5),0.,127.),v0=q0*2.,v1=q1*2.+1.;
 if(full||dot(e-v1,e-v1)<dot(e-v0,e-v0)){p=1;if(full){q1.a=127.;v1.a=255.;}q=ivec4(q1);return v1;}
 p=0;q=ivec4(q0);return v0;}
`+SEARCH+`
vec4 seven(vec4 e,out ivec4 q){q=ivec4(clamp(floor(e*127./255.+.5),0.,127.));return vec4(q<<1|q>>6);}
void pair(vec4 a,vec4 b,int ch,out ivec4 q0,out ivec4 q1,out ivec2 o,out vec4 c0,out vec4 c1){c0=seven(a,q0);c1=seven(b,q1);o=ivec2(int(a[ch]+.5),int(b[ch]+.5));c0[ch]=float(o.x);c1[ch]=float(o.y);}
void ends(out vec4 a,out vec4 b){a=vec4(k0*2+s0);b=vec4(k1*2+s1);}
`+APART+`
// Mode 5: the lone channel sits where clearness usually is, and clearness in its place.
void five(){
 ivec4 a=r0,b=r1;if(turn<3){a[turn]=r0.a;b[turn]=r1.a;}int x=o01.x,y=o01.y;
 if(rest[0]>1){ivec4 t=a;a=b;b=t;for(int i=0;i<16;i++)rest[i]=3-rest[i];}
 if(own[0]>1){int t=x;x=y;y=t;for(int i=0;i<16;i++)own[i]=3-own[i];}
 uvec4 u=uvec4(a),v=uvec4(b);uint X=uint(x),Y=uint(y);
 block.x=32u|uint(turn==3?0:turn+1)<<6|u.r<<8|v.r<<15|u.g<<22|v.g<<29;
 block.y=v.g>>3|u.b<<4|v.b<<11|X<<18|Y<<26;
 block.z=Y>>6;block.w=0u;int pos=66;uint w2=block.z,w3=0u;
 for(int k=0;k<2;k++)for(int i=0;i<16;i++){uint n=uint(k==0?rest[i]:own[i]);if(pos<96){w2|=n<<(pos-64);if(pos==95)w3|=n>>1;}else w3|=n<<(pos-96);pos+=i==0?1:2;}
 block.z=w2;block.w=w3;}
void main(){load();full=solid();search();trySeparate(!full);if(apart<missed){five();return;}
 if(at[0]>7){ivec4 t=k0;k0=k1;k1=t;int s=s0;s0=s1;s1=s;for(int i=0;i<16;i++)at[i]=15-at[i];}
 uvec4 a=uvec4(k0),b=uvec4(k1);
 block.x=64u|a.r<<7|b.r<<14|a.g<<21|b.g<<28;
 block.y=b.g>>4|a.b<<3|b.b<<10|a.a<<17|b.a<<24|uint(s0)<<31;
 uint lo=uint(s1)|uint(at[0])<<1,hi=0u;for(int i=1;i<8;i++)lo|=uint(at[i])<<(4*i);for(int i=8;i<16;i++)hi|=uint(at[i])<<(4*i-32);
 block.z=lo;block.w=hi;}`;
const ASTC=COMMON+`
uniform usampler2D table;float STEPS=15.;
float part(int n){int w=STEPS>10.?n<<2|n>>2:n<<3|n;return float(w>32?w+1:w)/64.;}
vec4 corner(vec4 e,out ivec4 q,out int p){p=0;vec4 v;for(int i=0;i<4;i++){uvec4 t=texelFetch(table,ivec2(int(e[i]+.5),0),0);q[i]=int(t.r);v[i]=float(t.g);}return v;}
`+SEARCH+`
int value(int q){int a=(q&1)==1?511:0,f=q>>5&1,B=f<<8|(q>>4&1)<<7|(q>>3&1)<<6|(q>>2&1)<<5|(q>>1&1)<<4|f;return a&128|((q>>6)*5+B^a)>>2;}
ivec2 lower(float e){uvec4 t=texelFetch(table,ivec2(int(e+.5),1),0);return ivec2(t.rg);}
void pair(vec4 a,vec4 b,int ch,out ivec4 q0,out ivec4 q1,out ivec2 o,out vec4 c0,out vec4 c1){for(int i=0;i<4;i++){ivec2 x=lower(a[i]),y=lower(b[i]);q0[i]=x.x;c0[i]=float(x.y);q1[i]=y.x;c1[i]=float(y.y);}o=ivec2(0);}
void ends(out vec4 a,out vec4 b){for(int i=0;i<4;i++){a[i]=float(value(k0[i]));b[i]=float(value(k1[i]));}}
`+APART+`
uint word[4];
void put(uint v,int n,int pos){int w=pos>>5,s=pos&31;word[w]|=v<<s;if(s+n>32)word[w+1]|=v>>(32-s);}
// Five values (fewer at the end): six bits each, the digits woven in between.
int five(int v[8],int from,int count,int pos){
 int k=0,m=1;for(int i=0;i<5;i++){if(i<count)k+=(v[from+i]>>6)*m;m*=3;}
 uint T=texelFetch(table,ivec2(k,0),0).b;
 int bits[5]=int[5](2,2,1,2,1),shift=0;
 for(int i=0;i<count;i++){put(uint(v[from+i]&63),6,pos);pos+=6;put(T>>shift&uint((1<<bits[i])-1),bits[i],pos);pos+=bits[i];shift+=bits[i];}
 return pos;}
// Two planes of weights, two bits each, and corners of 160 levels: five bits and a digit of five, three digits in seven bits.
int lowValue(int q){int a=(q&1)==1?511:0,e=q>>4&1,B=e<<8|(q>>3&1)<<7|(q>>2&1)<<6|(q>>1&1)<<5|e;return a&128|((q>>5)*6+B^a)>>2;}
void twoPlanes(){
 // The pair must not run from light to dark: then both corners change places, and with them all steps.
 if(lowValue(r1.r)+lowValue(r1.g)+lowValue(r1.b)<lowValue(r0.r)+lowValue(r0.g)+lowValue(r0.b)){ivec4 t=r0;r0=r1;r1=t;for(int i=0;i<16;i++){rest[i]=3-rest[i];own[i]=3-own[i];}}
 put(0x442u,11,0);put(8u,4,13);put(uint(turn),2,62);
 int v[6]=int[6](r0.r,r1.r,r0.g,r1.g,r0.b,r1.b),bits[3]=int[3](3,2,2),pos=17;
 for(int g=0;g<6;g+=3){int k=(v[g]>>5)+5*(v[g+1]>>5)+25*(v[g+2]>>5);uint Q=texelFetch(table,ivec2(k,1),0).b;
  for(int i=0;i<3;i++){put(uint(v[g+i]&31),5,pos);pos+=5;put(Q&uint((1<<bits[i])-1),bits[i],pos);Q>>=bits[i];pos+=bits[i];}}
 for(int i=0;i<16;i++)for(int k=0;k<2;k++){int n=k==0?rest[i]:own[i];for(int j=0;j<2;j++)if((n>>j&1)==1){int p=127-(i*4+k*2+j);word[p>>5]|=1u<<(p&31);}}
 block=uvec4(word[0],word[1],word[2],word[3]);}
void main(){load();bool full=solid();STEPS=full?15.:7.;search();word=uint[4](0u,0u,0u,0u);
 if(full){trySeparate(false);if(apart<missed){twoPlanes();return;}}
 // The first corner has to be the darker one, otherwise the chip reads the pair in another way.
 if(value(k1.r)+value(k1.g)+value(k1.b)<value(k0.r)+value(k0.g)+value(k0.b)){ivec4 t=k0;k0=k1;k1=t;for(int i=0;i<16;i++)at[i]=int(STEPS)-at[i];}

 put(full?0x242u:0x53u,11,0);put(full?8u:12u,4,13);
 int v[8]=int[8](k0.r,k1.r,k0.g,k1.g,k0.b,k1.b,k0.a,k1.a);
 int pos=five(v,0,5,17);five(v,5,full?1:3,pos);
 int n=full?4:3;for(int i=0;i<16;i++)for(int j=0;j<n;j++)if((at[i]>>j&1)==1){int p=127-(i*n+j);word[p>>5]|=1u<<(p&31);}
 block=uvec4(word[0],word[1],word[2],word[3]);
}`;
/** Which packed kind can this graphics card read (in the order given)? */
export function pressKind(gl,kinds=['bc7','astc']){
 for(const k of kinds){const e=k==='bc7'?gl.getExtension('EXT_texture_compression_bptc'):gl.getExtension('WEBGL_compressed_texture_astc');
  if(e)return {kind:k,plain:k==='bc7'?e.COMPRESSED_RGBA_BPTC_UNORM_EXT:e.COMPRESSED_RGBA_ASTC_4x4_KHR,srgb:k==='bc7'?e.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:e.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR};}
 return null;
}
export const pressable=(w,h)=>w>=4&&h>=4&&w%4===0&&h%4===0;
/**
 * `press(texture,{width,height,levels,srgb})` gives back a new packed texture with the same pictures; the old one stays.
 * `begin(…)` does the same in pieces.
 * It leaves the renderer's own state changed: programs, targets, buffers, view. Whoever calls it puts that right.
 */
export function createPicturePress(gl,kinds){
 const how=pressKind(gl,kinds);if(!how)return null;
 let program=null,at=null,target=null,frame=null,array=null,table=null,buffer=null,room=0,side=0,failed=false;
 const state={kind:how.kind,failed:false,done:0,bytes:0,saved:0};
 function start(){ // The program is asked for ahead and only used once the driver has it ready.
  const make=(type,text)=>{const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);return s;};
  program=gl.createProgram();gl.attachShader(program,make(gl.VERTEX_SHADER,VERTEX));gl.attachShader(program,make(gl.FRAGMENT_SHADER,how.kind==='bc7'?BC7:ASTC));gl.linkProgram(program);
 }
 const parallel=gl.getExtension('KHR_parallel_shader_compile');
 function ready(){if(failed)return false;if(!program){start();if(parallel)return false;}
  if(at)return true;if(parallel&&!gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR))return false;
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){failed=state.failed=true;console.warn('Picture press',gl.getAttachedShaders(program).map(s=>gl.getShaderInfoLog(s)).join(' ').slice(0,400));return false;}
  at={};for(const n of ['picture','level','srgb','table'])at[n]=gl.getUniformLocation(program,n);
  array=gl.createVertexArray();frame=gl.createFramebuffer();
  if(how.kind==='astc'){table=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,table);plain();gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8UI,256,2);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,2,gl.RGBA_INTEGER,gl.UNSIGNED_BYTE,astcTable());near();}
  return true;}
 const plain=()=>{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);};
 const near=()=>{gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);};
 function space(blocks,bytes){
  if(blocks>side){if(target)gl.deleteTexture(target);side=blocks;target=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,target);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32UI,side,side);near();
   gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);}
  if(!buffer)buffer=gl.createBuffer();
  if(bytes>room){room=bytes;gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer);gl.bufferData(gl.PIXEL_PACK_BUFFER,room,gl.STREAM_COPY);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);}
 }
 const sizes=(width,height,levels)=>{const out=[];let from=0;for(let l=0;l<levels;l++){const w=Math.max(1,width>>l),h=Math.max(1,height>>l),bw=Math.ceil(w/4),bh=Math.ceil(h/4);out.push({w,h,bw,bh,from,bytes:bw*bh*16});from+=bw*bh*16;}out.total=from;return out;};
 /** A picture in pieces: `step(blocks)` packs at most that many blocks and gives the packed texture back when it is complete. */
 function begin(texture,{width,height,levels,srgb,without=0}){ // without: so many of the largest sizes are left out
  width>>=without;height>>=without;levels-=without;if(levels<1||!pressable(width,height)||!ready())return null;
  const all=sizes(width,height,levels),format=srgb?how.srgb:how.plain;let level=0,row=0,packed=null;
  return {
   step(most=1e9){
    space(Math.ceil(Math.max(width,height)/4),Math.min(all.total,Math.max(all[0].bw,most)*16));
    if(!packed){packed=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,packed);gl.texStorage2D(gl.TEXTURE_2D,levels,format,width,height);}
    gl.useProgram(program);gl.bindVertexArray(array);gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    for(const c of [gl.BLEND,gl.DEPTH_TEST,gl.CULL_FACE,gl.STENCIL_TEST,gl.SAMPLE_ALPHA_TO_COVERAGE,gl.POLYGON_OFFSET_FILL])gl.disable(c);gl.colorMask(true,true,true,true);gl.enable(gl.SCISSOR_TEST);
    if(table){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,table);gl.uniform1i(at.table,1);}
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(at.picture,0);gl.uniform1i(at.srgb,srgb?1:0);
    // Drawn into a target of whole numbers, taken from there into a buffer and from the buffer into the packed texture:
    // nothing of it comes to the page.
    const parts=[];let left=most,from=0;gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer);gl.pixelStorei(gl.PACK_ALIGNMENT,4);
    while(level<levels&&left>0){
     const s=all[level],rows=Math.min(s.bh-row,Math.max(1,Math.floor(left/s.bw)));if(from+rows*s.bw*16>room)break;
     gl.uniform1i(at.level,level+without);gl.viewport(0,0,s.bw,s.bh);gl.scissor(0,row,s.bw,rows);gl.drawArrays(gl.TRIANGLES,0,3);
     gl.readPixels(0,row,s.bw,rows,gl.RGBA_INTEGER,gl.UNSIGNED_INT,from);
     parts.push({level,y:row*4,w:s.w,h:Math.min(rows*4,s.h-row*4),bytes:rows*s.bw*16,from});
     from+=rows*s.bw*16;left-=rows*s.bw;row+=rows;if(row>=s.bh){row=0;level++;}
    }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.disable(gl.SCISSOR_TEST);
    gl.bindTexture(gl.TEXTURE_2D,packed);plain();gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,buffer);
    for(const p of parts)gl.compressedTexSubImage2D(gl.TEXTURE_2D,p.level,0,p.y,p.w,p.h,format,p.bytes,p.from);
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if(level<levels)return null;
    state.done++;state.bytes+=all.total;state.saved+=all.total*(without?15:3);return packed;
   },
   blocks:all.total/16,
   drop(){if(packed)gl.deleteTexture(packed);packed=null;}
  };
 }
 const press=(texture,size)=>begin(texture,size)?.step()||null;
 return {state,ready,begin,press,
  /** Nothing to pack for a while: the working space (16 MB and more) goes back. */
  rest(){if(target)gl.deleteTexture(target);if(buffer)gl.deleteBuffer(buffer);target=buffer=null;side=room=0;}};
}

/* ---- the ranch's pictures ------------------------------------------------------------------------------------------- */
// What stays as it is: the paper copies of far people and bushes. They are small, seen pixel for pixel, and every pixel
// of their second picture is a direction of its own, which no line through sixteen colours can follow.
const WHOLE=/\/npc-distance\/|\/undergrowth\//,COLOURS=/-albedo\./; // (where memory is small their colours are packed all the same: 16 MB)
// Blocks at one go: behind the loading picture (48 million pixels), during a ride, on a stage with nothing else to draw, and
// after the graphics card came back with everything unpacked.
export const PRESSING=Object.freeze({smallest:128*128,covered:3<<20,ride:1<<14,stage:1<<16,back:1<<18,gently:24<<20,restAfter:600,filesAtOnce:3,unusedAfter:20000,unusedLook:120});
const isFile=im=>typeof HTMLImageElement!=='undefined'&&im instanceof HTMLImageElement,isBitmap=im=>typeof ImageBitmap!=='undefined'&&im instanceof ImageBitmap;
// A sign or a name plate: painted by the page, once and for all (texture.userData.paintedOnce). Only packed where memory is small.
const isPainted=t=>!!t.userData?.paintedOnce&&typeof HTMLCanvasElement!=='undefined'&&t.image instanceof HTMLCanvasElement;
export const staysWhole=(t,small=false)=>!!t.userData?.whole||isFile(t.image)&&!(small&&COLOURS.test(t.image.currentSrc||t.image.src))&&(t.image.whole||WHOLE.test(t.image.currentSrc||t.image.src));
// Safari's engine, also in an app, where it does not call itself Safari, and in every browser of an iPhone.
const WEBKIT=typeof navigator!=='undefined'&&/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg\/|Android/.test(navigator.userAgent);
/** How big is the picture to be packed? Null for one that is not to be packed at all: whatever the page paints or changes itself. */
export function pressSize(texture,most=4096,painted=false){
 const im=texture.image,file=isFile(im);if(!file&&!isBitmap(im)&&!im?.bytes&&!(painted&&isPainted(texture))||!plainPicture(texture)||staysWhole(texture,painted))return null;
 const width=file?im.naturalWidth:im.width,height=file?im.naturalHeight:im.height;
 return width*height>=PRESSING.smallest&&Math.max(width,height)<=most&&pressable(width,height)?{width,height}:null;
}
/**
 * Every picture that reaches the graphics card is packed at the next occasion: many at once behind the loading picture, a
 * small piece in each frame of a ride. Afterwards the unpacked pixels a model's picture still keeps in the page's memory
 * (16 MB for 2048 x 2048) make room for the file they came from; whoever needs the picture again gets it from there.
 */
export function createPictureKeeper({renderer,kinds,halve=0,scenery=0,times=PRESSING,make=()=>createPicturePress(renderer.getContext(),kinds)}){
 let press=make(),lost=false,rush=false; // rush: everything has just come back unpacked
 const queue=[],state={kind:press?.state.kind||'none',hold:typeof location!=='undefined'&&/[?&]whole\b/.test(location.search),left:0,packed:0,late:0,unused:0,freed:0,savedMB:0};let job=null,quiet=0,looks=0;
 const most=Math.min(4096,renderer.capabilities?.maxTextureSize||4096);
 const count=()=>{state.left=press&&!state.hold&&!press.state.failed?queue.length+(job?1:0):0;};
 // The unpacked pixels go, the small file stays: an <img> that was never drawn holds nothing else, and unpacks itself when it is
 // wanted again. Safari's engine keeps the pixels of every <img> that was drawn for as long as the element lives, so there
 // those change places with a fresh one too; other browsers clear up by themselves.
 const going=new WeakSet(),line=[];let busy=0;
 // `undrawn`: only the worker's pixels went to the graphics card (pictures-ahead.mjs); the <img> itself was never unpacked.
 function free(texture,undrawn){
  const source=texture.source,old=source.data,bitmap=isBitmap(old);
  if(halve&&!state.hold&&isFile(old)&&!old.file&&SCENERY.test(old.currentSrc||old.src)&&!going.has(old)&&sleepPicture(old))return; // scenery: not even the file stays
  if(undrawn&&!bitmap||old?.asleep)return;
  // Nobody paints on it again, and a graphics card that was lost means a new start there (small-memory.mjs): the canvas can go.
  if(halve&&isPainted(texture)){state.freed+=old.width*old.height*4;old.width=old.height=0;return;}
  if(!(bitmap?old.file:WEBKIT&&isFile(old)&&(old.file||/^(https?|capacitor):/.test(old.currentSrc||old.src)))||going.has(old))return;
  going.add(old);line.push([source,old,bitmap]);go();
 }
 function go(){while(busy<times.filesAtOnce&&line.length){busy++;swap(...line.shift()).catch(()=>{}).then(()=>{busy--;go();});}}
 async function swap(source,old,bitmap){
  if(source.data!==old)return;
  const from=bitmap?'':old.currentSrc||old.src,file=old.file||await fetch(from).then(r=>{if(!r.ok)throw Error('Picture '+r.status);return r.blob();}),url=URL.createObjectURL(file),image=new Image();
  const come=im=>new Promise((yes,no)=>{im.onload=yes;im.onerror=no;im.src=url;}).finally(()=>{im.onload=im.onerror=null;});
  try{
   await come(image);
   // The element itself stays, with whoever else holds it; only its address is new. The fresh one is loaded, so this takes no time.
   if(!bitmap)await come(old);
  }finally{URL.revokeObjectURL(url);}
  const now=bitmap?image:old;now.file=file;now.whole=!!(old.whole||from&&WHOLE.test(from));state.freed+=image.naturalWidth*image.naturalHeight*4;
  if(!bitmap)going.delete(old);else if(source.data===old){source.data=image;old.close();}
 }
 // Model pictures that were unpacked and then not used by anybody (a spare part, an animal that is not here) do the same after a while.
 function unused(){
  const list=renderer.info.unpackedPictures,now=performance.now();if(!list)return;
  for(const [source,since] of list){if(!isBitmap(source.data)){list.delete(source);continue;}if(now-since<times.unusedAfter)continue;list.delete(source);state.unused++;free({source});}
 }
 // `entry`: the renderer's own note about this texture of the graphics card (WebGLTextures). It is followed and not the
 // three.js texture, because the first surface that wore a picture may be gone when its turn comes, and others wear it still.
 const arrived=(texture,entry)=>{renderer.info.unpackedPictures?.delete(texture.source);const size=press&&!press.state.failed?pressSize(texture,most,halve>0):null;if(size)queue.push({texture,entry,size,version:texture.source.version,halved:!!texture.image.halved,undrawn:!!texture.image.bytes});else free(texture);count();};renderer.info.pictureArrived=arrived;
 const still=({texture,entry,version},raw=entry.texture)=>entry.usedTimes>0&&!entry.packed&&entry.texture===raw&&texture.source.version===version;
 function next(){
  while(queue.length){
   const q=queue.shift(),{texture,entry,halved,size:{width,height}}=q;if(!still(q)||staysWhole(texture,halve>0)){state.late++;continue;}
   const small=texture.generateMipmaps&&texture.minFilter!==1003&&texture.minFilter!==1006,raw=entry.texture;
   // `halve`: pictures with at least so many pixels lose their largest size (small-memory.mjs). Most come without it already (pictures-ahead.mjs).
   const least=scenery&&isFile(texture.image)&&SCENERY.test(texture.image.currentSrc||texture.image.src)?scenery:halve,without=small&&halve&&!halved&&width*height>=least&&pressable(width>>1,height>>1)?1:0,work=press.begin(raw,{width,height,levels:small?Math.floor(Math.log2(Math.max(width,height)))+1:1,srgb:texture.colorSpace==='srgb',...without&&{without}});
   if(work)return {...q,raw,work};
  }
  return null;
 }
 const fresh=t=>t?.isTexture&&t.version>0&&!t.isRenderTargetTexture&&t.image&&t.image.complete!==false&&renderer.properties.get(t).__version!==t.version;
 const own={state,
  /**
   * Where memory is small, before a scene is drawn for the first time in one go: its pictures go up a few at a time, and each few are packed
   * before the next. All at once they were 220 MB for the first little portrait of the Character screen, right after the ranch had opened.
   */
  bring(scene){ // (a picture that sleeps comes a moment later)
   if(!halve||!press||press.state.failed||state.hold||renderer.getContext().isContextLost()||!press.ready())return 0;
   let room=times.gently,sent=0;const pack=()=>{for(let i=0;i<64&&state.left>0;i++)own.update(true);room=times.gently;};
   scene.traverseVisible(o=>{for(const m of o.material?[o.material].flat():[])for(const k in m){const t=m[k];if(!fresh(t))continue;renderer.initTexture(t);sent++;room-=(t.image.naturalWidth||t.image.width||0)*(t.image.naturalHeight||t.image.height||0)*4;if(room<=0)pack();}});
   if(sent)pack();return sent;
  },
  /** Is this one just getting a fresh address? */
  busy:image=>going.has(image),
  /** Once a frame, before anything is drawn. `where`: true behind the loading picture, 'stage' on a small stage, else a ride. */
  update(where){
   // A graphics card that was taken away and given back starts with nothing: the packer as well.
   if(renderer.getContext().isContextLost()){lost=true;queue.length=0;job=null;count();return;}
   if(lost){lost=false;rush=true;press=make();}
   if(where!==true&&++looks%times.unusedLook===0)unused();
   if(renderer.info.pictureArrived!==arrived)renderer.info.pictureArrived=arrived;
   if(!press||press.state.failed){queue.length=0;job=null;count();return;}
   if(state.hold){count();return;} // the address says ?whole: to compare, or should a graphics card pack badly
   if(!queue.length&&!job){rush=false;if(++quiet===times.restAfter)press.rest();return;}
   if(!press.ready()){count();return;}
   quiet=0;let left=where===true?times.covered:rush?times.back:where==='stage'?times.stage:times.ride;const done=[];
   while(left>0&&(job||=next())){
    if(!still(job,job.raw)){job.work.drop();state.late++;job=null;continue;} // changed or thrown away meanwhile
    const packed=job.work.step(left);left-=job.work.blocks;if(packed){done.push([job,packed]);job=null;}else break;
   }
   renderer.resetState();
   for(const [{texture,entry,undrawn},packed] of done){if(renderer.exchangeTexture(texture,entry,packed)){state.packed++;free(texture,undrawn);}else renderer.getContext().deleteTexture(packed);}
   state.savedMB=Math.round(press.state.saved/1048576);count();
  }};return own;
}
