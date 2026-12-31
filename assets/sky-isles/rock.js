/* The rock of the islands: reads what tools/sky-isles/bake.mjs grew and paints it. The two rock pictures are the ones the waterfalls use.
   What the baker knows about every point (hollows, how much sky and bright cloud it sees, wet, damp) decides where it is dark and where
   moss hangs. Far below, the rock fades into the clouds. */
export async function loadIsle(T,url){
 const r=await fetch(url);if(!r.ok)throw Error('Sky island '+r.status);const a=await r.arrayBuffer(),v=new DataView(a),len=v.getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(a,4,len))),base=4+len,out={id:head.id};
 for(const p of head.parts){const q=new Uint16Array(a,base+p.pos,p.n*3),pos=new Float32Array(p.n*3);for(let i=0;i<q.length;i++)pos[i]=head.lo[i%3]+q[i]/65535*head.span;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
  const n=new T.InterleavedBuffer(new Int8Array(a,base+p.nor,p.n*4),4);g.setAttribute('normal',new T.InterleavedBufferAttribute(n,3,0,true));g.setAttribute('say',new T.BufferAttribute(new Uint8Array(a,base+p.say,p.n*4),4,true));
  g.setIndex(new T.BufferAttribute(p.wide?new Uint32Array(a,base+p.ix,p.t*3):new Uint16Array(a,base+p.ix,p.t*3),1));g.computeBoundingSphere();g.computeBoundingBox();g.name='Sky islands | '+head.id+' '+p.name;out[p.name]=g;}
 const G=head.ground;out.ground={...G,h:new Uint16Array(a,base+G.h,G.n*G.n),e:new Int8Array(a,base+G.e,G.n*G.n)};const B=head.block;out.block={...B,v:new Int8Array(a,base+B.at,B.n[0]*B.n[1]*B.n[2])};return out;}
const NOISE=`
float siH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float siN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(siH(i),siH(i+vec3(1,0,0)),f.x),mix(siH(i+vec3(0,1,0)),siH(i+vec3(1,1,0)),f.x),f.y),mix(mix(siH(i+vec3(0,0,1)),siH(i+vec3(1,0,1)),f.x),mix(siH(i+vec3(0,1,1)),siH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float siF(vec3 p){return siN(p)*.56+siN(p*2.3+3.7)*.29+siN(p*5.6+9.1)*.15;}
float siD(vec3 p){return siN(p)*.62+siN(p*2.7+3.7)*.38;}`;
/** three stones: warm limestone, grey slate, red sandstone */
export const STONES=[{a:[.33,.285,.225],b:[.58,.52,.42],c:[.46,.44,.40]},{a:[.20,.205,.215],b:[.42,.42,.41],c:[.33,.33,.30]},{a:[.34,.205,.135],b:[.62,.44,.30],c:[.46,.34,.26]}];
export function rockMaterial(T,{map,normal,stone=0,haze={value:new T.Color(.8,.88,.95)},base=0,free=null,blocks=false}){
 const S=STONES[stone],m=new T.MeshStandardMaterial({name:'Sky islands | rock',map,side:T.DoubleSide,shadowSide:T.BackSide,roughness:.94,metalness:0,envMapIntensity:.8}),u={siNor:{value:normal},siHaze:haze,siA:{value:new T.Vector3(...S.a)},siB:{value:new T.Vector3(...S.b)},siC:{value:new T.Vector3(...S.c)},siBase:{value:base}};m.userData.u=u;if(free)m.defines={...m.defines,SI_FREE:''};if(blocks)m.defines={...m.defines,SI_BLOCKS:''};
 const F=free?free.map(v=>v.toFixed(1)).join(','):'0.,0.,0.';
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
  sh.vertexShader='#ifdef SI_BLOCKS\nattribute vec3 shift;\n#endif\nattribute vec4 say;varying vec3 siP;varying vec3 siO;varying vec4 siS;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef SI_FREE
   siP=(modelMatrix*vec4(position,1.)).xyz-vec3(${F});siO=normalize(mat3(modelMatrix)*normal);siS=say;
  #else
   siP=position;siO=normal;siS=say;
   #ifdef SI_BLOCKS
    siP+=shift;   // every hewn stone has its own piece of the picture
   #endif
  #endif`);
  sh.fragmentShader='uniform mat3 normalMatrix;uniform sampler2D siNor;uniform vec3 siHaze,siA,siB,siC;varying vec3 siP;varying vec3 siO;varying vec4 siS;vec3 siNn;float siWet,siMoss;\n'+NOISE+'\n'+sh.fragmentShader
   .replace('#include <map_fragment>',`
   vec3 B=normalize(siO),w3=pow(abs(B),vec3(5.));w3/=w3.x+w3.y+w3.z;float away=length(vViewPosition),far_=smoothstep(24.,150.,away);
   vec3 q0=siP*vec3(.034,.030,.034)+.31,q1=siP*vec3(.130,.112,.130)+.11,q2=siP*vec3(.47,.40,.47);
   #define SI3(t,q) (texture2D(t,q.zy).rgb*w3.x+texture2D(t,q.xz+.37).rgb*w3.y+texture2D(t,q.xy+.71).rgb*w3.z)
   vec3 c0=SI3(map,q0),c1=SI3(map,q1),c2=SI3(map,q2);const vec3 L_=vec3(.2126,.7152,.0722);float l0=dot(c0,L_),l1=dot(c1,L_),l2=dot(c2,L_);
   #define SIN(q,k) (texture2D(siNor,q).xyz*2.-1.)*k
   vec3 nx=SIN(q0.zy,.8)+SIN(q1.zy,1.)+SIN(q2.zy,.7*(1.-far_)),ny=SIN(q0.xz+.37,.8)+SIN(q1.xz+.37,1.)+SIN(q2.xz+.37,.7*(1.-far_)),nz=SIN(q0.xy+.71,.8)+SIN(q1.xy+.71,1.)+SIN(q2.xy+.71,.7*(1.-far_));
   vec3 dn=vec3(0.,nx.y,nx.x)*w3.x+vec3(ny.x,0.,ny.y)*w3.y+vec3(nz.x,nz.y,0.)*w3.z;
   float big=siD(siP*.075+2.),mid=siF(siP*.42+4.),fine=siD(siP*3.1);
   float lay=siP.y*.46+(big-.5)*3.4+siP.x*.022,bed=siN(vec3(3.,floor(lay)*7.7+smoothstep(.80,1.,fract(lay))*7.7,5.));
   vec3 rock=mix(siA,siB,bed);rock=mix(rock,siC,smoothstep(.45,.70,big)*.7);
   rock*=mix(1.,.38+l0*1.0+l1*1.35,.85)*mix(.62+l2*1.15,1.,far_*.8)*(.84+.32*mid);
   rock=mix(rock,rock*vec3(1.24,.92,.68),smoothstep(.58,.78,mid)*.4);
   float wall=1.-abs(B.y),run=siN(vec3(siP.x*.62,siP.y*.045,siP.z*.62))*.6+siN(vec3(siP.x*1.9,siP.y*.09,siP.z*1.9))*.4;rock*=1.-.42*smoothstep(.54,.74,run)*wall;rock=mix(rock,siB*1.12*(.75+.4*fine),smoothstep(.36,.22,run)*wall*.35);
   siWet=smoothstep(.12,.62,siS.z*1.2+(run-.5)*.4*step(.08,siS.z));
   // moss and small plants hang down from the turf, in tongues
   float tongue=siS.w*1.25+(run-.5)*.9*wall+B.y*.55+(1.-siS.x)*.15+(mid-.5)*.8;siMoss=smoothstep(.66,.98,tongue)*smoothstep(-.55,.05,B.y);
   float ma=siN(siP*9.),mb=siN(siP*21.+7.);vec3 moss=mix(vec3(.030,.050,.012),vec3(.130,.180,.040),smoothstep(.2,.8,ma*.55+mb*.45));moss=mix(moss,vec3(.20,.20,.07),smoothstep(.60,.95,mb*.5+mid*.5)*.5);
   rock=mix(rock,moss*(.70+.6*siS.x),siMoss*.92);
   diffuseColor.rgb=rock*mix(1.,.55,siWet)*mix(.42,1.,siS.x);
   siNn=normalize(B+dn*mix(.72,.50,far_)*(1.-.6*siMoss)+siMoss*.5*vec3(ma-.5,0.,mb-.5));`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.95,.28,siWet),1.,siMoss*.8);')
   .replace('#include <normal_fragment_maps>',`
  #ifdef SI_FREE
   normal=normalize(mat3(viewMatrix)*siNn);
  #else
   normal=normalize(normalMatrix*siNn);
  #endif
   {vec3 eye=normalize(vViewPosition);float nv=dot(normal,eye);if(nv<.06)normal=normalize(normal+eye*(.06-nv));}   // a crease that looks away from the eye would flash in the sun`)
   .replace('#include <aomap_fragment>',`{float ao=mix(.20,1.05,siS.y)*mix(.72,1.,siS.x);reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;
    #if NUM_DIR_LIGHTS>0
     // no sun on a face that looks away from it, whatever its softened normals say: whole undersides hang outside the shadow picture
     vec3 flatN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));flatN*=sign(dot(flatN,vViewPosition));float faced=smoothstep(-.12,.10,dot(flatN,directionalLights[0].direction));reflectedLight.directDiffuse*=faced;reflectedLight.directSpecular*=faced;
    #endif
   }`)
   // the lowest roots stand in the clouds
   .replace('#include <fog_fragment>',`{float low=smoothstep(26.,3.,siP.y+(siN(vec3(siP.xz*.06,2.))-.5)*14.)*.9;gl_FragColor.rgb=mix(gl_FragColor.rgb,siHaze,low);}
   #include <fog_fragment>`);};
 m.customProgramCacheKey=()=>'sky-isles-rock-2'+F+blocks;return m;}
