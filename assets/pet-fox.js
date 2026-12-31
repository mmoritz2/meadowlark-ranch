/* A fox with a real body.
 * The first fox was a museum scan of a sitting animal; stood up, its forelegs grew from the middle of its chest and
 * its rump tore. The game's scanned, rigged Shiba (CC BY 4.0, credited in ATTRIBUTION.md) is a small spitz with good
 * bones, a stand, a sit and a gait. Here it becomes a fox: a long narrow muzzle, tall ears, fine legs, a tucked
 * waist, and the curled tail let down and grown into a brush. One mesh, one material, no new files.
 * options: {ear: size, earW: width, muzzle: length, slim: legs, brush: tail thickness, tailLen: tail length} */
const clamp01=v=>v<0?0:v>1?1:v,ss=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);},mix=(a,b,k)=>a+(b-a)*k;
export async function foxBody({THREE,scene,animations,options,rest=()=>{}}){   // `rest`: see pet-autorig.js
 const O=options||{},V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);let sm=null;scene.traverse(o=>{if(o.isSkinnedMesh&&(!sm||o.geometry.attributes.position.count>sm.geometry.attributes.position.count))sm=o;});if(!sm)throw new Error('fox body missing');
 const sk=sm.skeleton,bones=sk.bones,find=s=>{const i=bones.findIndex(b=>b.name.startsWith(s)&&!/end/.test(b.name));if(i<0)throw new Error('fox bone '+s);return i;};
 const bind=sk.boneInverses.map(m=>m.clone().invert()),at=s=>V().setFromMatrixPosition(bind[find(s)]);
 const under=s=>{const set=new Set();bones[find(s)].traverse(o=>{const i=bones.indexOf(o);if(i>=0)set.add(i);});return set;};
 const g=sm.geometry=sm.geometry.clone(),P=g.attributes.position.clone(),SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,n=P.count;
 const S={tail:under('tail_1_jnt'),head:under('head_jnt'),fl:under('L_shoulder_jnt'),fr:under('R_shoulder_jnt'),hl:under('L_hip_jnt'),hr:under('R_hip_jnt'),el:under('L_ear_base_jnt'),er:under('R_ear_base_jnt'),nose:under('nose_jnt'),neck:under('neck_base_jnt')};
 const w=(i,set)=>{let t=0;for(let k=0;k<4;k++)if(set.has(SI.getComponent(i,k)))t+=SW.getComponent(i,k);return clamp01(t);};
 /* a limb thinned about its own bones: [bone, scale] from the body down */
 const limb=(list)=>{const J=list.map(([b,s])=>[at(b),s]);return (p,k)=>{let best=1e9,c=null,sc=1;for(let i=0;i<J.length-1;i++){const d=J[i+1][0].clone().sub(J[i][0]),t=clamp01(p.clone().sub(J[i][0]).dot(d)/d.lengthSq()),q=J[i][0].clone().addScaledVector(d,t),e=q.distanceTo(p);if(e<best){best=e;c=q;sc=mix(J[i][1],J[i+1][1],t);}}
   return p.sub(c).multiplyScalar(mix(1,sc,k)).add(c);};};
 const slim=O.slim??1,z=s=>1-(1-s)*slim,L={};for(const [k,a] of [['l','L'],['r','R']]){L['f'+k]=limb([[a+'_shoulder_jnt',z(.92)],[a+'_elbow_jnt',z(.74)],[a+'_wrist_jnt',z(.72)],[a+'_hand_jnt',z(.80)]]);L['h'+k]=limb([[a+'_hip_jnt',z(.90)],[a+'_knee_jnt',z(.80)],[a+'_ankle_jnt',z(.68)],[a+'_foot_jnt',z(.78)]]);}
 const ears={el:at('L_ear_base_jnt'),er:at('R_ear_base_jnt')},ear=O.ear??1.42,earW=O.earW??1.12,mz=O.muzzle??.62;
 /* the tail: straight out behind in the rest pose. longer, then filled to a brush */
 const t0=at('tail_1_jnt'),tE=at('tail_7_jnt'),len=O.tailLen??1.62,brush=O.brush??1,zEnd=t0.z+(tE.z-3-t0.z)*len,R=[5.4,6.4,7.8,8.9,9.3,8.6,6.2,.6].map(r=>r*brush),axisY=q=>mix(t0.y-1.5,tE.y-2.5,clamp01((q-t0.z)/(zEnd-t0.z)));
 const p=V(),q=V(),part=new Float32Array(n*2);   // part: how much of a place is ear, and how far up it
 for(let i=0;i<n;i++){if(!(i&255)){const r=rest();if(r)await r;}p.fromBufferAttribute(P,i);const wt=w(i,S.tail),wh=w(i,S.head),wn=w(i,S.neck);let wl=0;
  for(const k of ['fl','fr','hl','hr']){const a=w(i,S[k]);if(a>.01){L[k](p,a);wl+=a;}}
  const trunk=clamp01(1-wl*.75-wt-wn);
  if(trunk>.01||wn>.01&&wh<.99){const k=Math.max(trunk,wn-wh);p.x*=mix(1,.86,k);const tuck=mix(.74,.90,ss(-6,18,p.z));if(p.y<59)p.y=mix(p.y,59+(p.y-59)*tuck,trunk);}
  if(wh>.01){part[2*i+1]=w(i,S.nose);const e=Math.max(w(i,S.el),w(i,S.er));
   if(e>.01){const b=w(i,S.el)>w(i,S.er)?ears.el:ears.er;q.copy(p).sub(b);part[2*i]=e;part[2*i+1]=q.length()/7.2;q.x*=mix(1,ear*earW*.86,e);q.z*=mix(1,ear*earW*.86,e);q.y*=mix(1,ear*1.08,e);p.copy(b).add(q);}
   const f=ss(50,58,p.z),k=wh*(1-e);p.x*=mix(1,mix(.95,.70,f),k);p.y=mix(p.y,mix(p.y,65+(p.y-65)*.80,f),k);if(p.y>74)p.y=mix(p.y,74+(p.y-74)*.86,k);
   const over=Math.max(0,p.z-52.5);p.z+=mz*k*over*over/(over+2.2);}
  if(wt>.01){const u0=clamp01((t0.z-p.z)/(t0.z-tE.z+3)),nz=t0.z+(p.z-t0.z)*len,u=clamp01((t0.z-nz)/(t0.z-zEnd)),x=u*(R.length-1),j=Math.min(R.length-2,Math.floor(x)),r=mix(R[j],R[j+1],x-j),cy=mix(t0.y,tE.y,u0)-5.6*(u0>0?1:1)*.5,old=5.9;
   const nx=p.x*r/old,ny=axisY(nz)+(p.y-cy)*r/old*.96,k=ss(.02,.6,wt)*ss(0,.06,u0+.02);if(p.z<t0.z)p.z=mix(p.z,nz,wt);p.x=mix(p.x,nx,k);p.y=mix(p.y,ny,k);}
  P.setXYZ(i,p.x,p.y,p.z);}
 /* normals: one per place in space, so the texture's seams stay invisible */
 await rest();
 {const src=sm.geometry.attributes.position,key=new Map(),id=new Int32Array(n);let m=0;for(let i=0;i<n;i++){const k=Math.round(src.getX(i)*400)+'_'+Math.round(src.getY(i)*400)+'_'+Math.round(src.getZ(i)*400);let a=key.get(k);if(a===undefined)key.set(k,a=m++);id[i]=a;}
  const N=new Float32Array(m*3),ix=g.index.array,a=V(),b=V(),c=V();for(let t=0;t<ix.length;t+=3){a.fromBufferAttribute(P,ix[t]);b.fromBufferAttribute(P,ix[t+1]).sub(a);c.fromBufferAttribute(P,ix[t+2]).sub(a);b.cross(c);for(let k=0;k<3;k++){const o=3*id[ix[t+k]];N[o]+=b.x;N[o+1]+=b.y;N[o+2]+=b.z;}}
  const no=new Float32Array(n*3);for(let i=0;i<n;i++){a.fromArray(N,3*id[i]).normalize();a.toArray(no,3*i);}g.setAttribute('normal',new THREE.BufferAttribute(no,3));}
 /* the scan's long eyelashes are loose hairs of their own; a fox has none */
 await rest();
 {const src=sm.geometry.attributes.position,key=new Map(),id=new Int32Array(n),up=[];const root=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a;};
  for(let i=0;i<n;i++){const k=Math.round(src.getX(i)*400)+'_'+Math.round(src.getY(i)*400)+'_'+Math.round(src.getZ(i)*400);let a=key.get(k);if(a===undefined){a=up.length;up.push(a);key.set(k,a);}id[i]=a;}
  const ix=g.index.array;for(let t=0;t<ix.length;t+=3){const a=root(id[ix[t]]);for(const k of [1,2])up[root(id[ix[t+k]])]=a;}
  const C=new Map();for(let i=0;i<n;i++){const r=root(id[i]);let c=C.get(r);if(!c)C.set(r,c={n:0,y:0,z:0});c.n++;c.y+=src.getY(i);c.z+=src.getZ(i);}
  const eye=at('L_eye_jnt'),lash=new Set();for(const [r,c] of C)if(c.n<120&&c.y/c.n>eye.y+1.2&&Math.abs(c.z/c.n-eye.z)<8)lash.add(r);
  const keep=[];for(let t=0;t<ix.length;t+=3)if(!lash.has(root(id[ix[t]])))keep.push(ix[t],ix[t+1],ix[t+2]);scene.userData.foxLash=[C.size,lash.size,ix.length/3,keep.length/3];g.setIndex(keep);}
 await rest();
 /* the eyeballs are marked, so that only they are painted as eyes, inside the scan's own lids */
 for(const s of ['L','R']){const set=new Set([find(s+'_eye_jnt')]),lo=V(1e9,1e9,1e9),hi=V(-1e9,-1e9,-1e9);for(let i=0;i<n;i++)if(w(i,set)>.6){part[2*i]=-1;p.fromBufferAttribute(P,i);lo.min(p);hi.max(p);}(scene.userData.foxEyes||(scene.userData.foxEyes=[])).push(lo.toArray(),hi.toArray());}
 g.setAttribute('position',P);g.setAttribute('aPk',new THREE.BufferAttribute(part,2));g.deleteAttribute('tangent');g.boundingBox=null;g.boundingSphere=null;
 await rest();
 /* the tail's own bones follow it out, and get their own quiet motion: the dog's clips curl them over the back */
 const T=[];for(let k=1;k<=7;k++)T.push(find('tail_'+k+'_jnt'));
 const inv=sk.boneInverses.map(m=>m.clone());for(const i of T){const m=bind[i];m.elements[14]=t0.z+(m.elements[14]-t0.z)*len;inv[i]=m.clone().invert();}
 const qp=new THREE.Quaternion(),bq=i=>{const a=V(),c=V(),r=new THREE.Quaternion();bind[i].decompose(a,r,c);return r;},X=V(1,0,0),Y=V(0,1,0),par=T.map((i,k)=>k?T[k-1]:bones.indexOf(bones[i].parent)),local=T.map((i,k)=>bind[par[k]].clone().invert().multiply(bind[i]));
 const lp=local.map(m=>{const a=V(),r=new THREE.Quaternion(),c=V();m.decompose(a,r,c);return [a,r,c];}),parQ=par.map(bq),ownQ=T.map(bq);
 T.forEach((i,k)=>{const b=bones[i];b.position.copy(lp[k][0]);b.quaternion.copy(lp[k][1]);b.scale.copy(lp[k][2]);});
 const pose=(k,pitch,yaw)=>qp.clone().copy(parQ[k]).invert().multiply(new THREE.Quaternion().setFromAxisAngle(X,pitch)).multiply(new THREE.Quaternion().setFromAxisAngle(Y,yaw)).multiply(ownQ[k]);
 const STAND=O.tailStand||[-.62,-.16,-.02,.10,.12,.10,.06],SIT=O.tailSit||[1.14,.32,.10,.02,0,0,0],WRAP=O.tailWrap||[.12,.16,.20,.22,.20,.16,.10];
 const names=new Set(T.map(i=>bones[i].name));
 for(const c of animations){const sit=/sit/i.test(c.name),keep=c.tracks.filter(t=>!names.has(t.name.replace(/\.[a-z]+$/i,''))),K=25;
  T.forEach((i,k)=>{const time=[],val=[];for(let j=0;j<K;j++){const u=j/(K-1),a=u*Math.PI*2;time.push(u*c.duration);pose(k,(sit?SIT:STAND)[k]+.012*Math.sin(a*2-k*.5),(sit?WRAP[k]:0)+(sit?.02:.045)*Math.sin(a*2-k*.55)).toArray(val,val.length);}
   keep.push(new THREE.QuaternionKeyframeTrack(bones[i].name+'.quaternion',time,val));});c.tracks=keep;}
 const next=new THREE.Skeleton(bones,inv);sm.bind(next,sm.bindMatrix);scene.updateMatrixWorld(true);
 return {scene,animations};
}

/* ---- the coat, in the rest pose's own centimetres (z nose, y up); read by pet-skin.js --------------------------- */
const v3=c=>'vec3('+c.map(x=>x.toFixed(4)).join(',')+')';
export function foxCoat({back,side,white,sock,ear,tip=white,sockUp=1,extra=''}){return `
 vec3 p=vPk;float n1=pkNoise(p*.42),n2=pkNoise(p*vec3(1.7,1.7,.7)),fr=(n1-.5)*4.2+(n2-.5)*3.0,ax=abs(p.x);
 float tail=smoothstep(-21.0,-27.0,p.z)*smoothstep(38.0,42.0,p.y),head=smoothstep(33.0,39.0,p.z+.25*(p.y-62.0)),earK=smoothstep(.35,.75,vPkA.x),limb=(1.0-smoothstep(27.0,40.0,p.y))*(1.0-tail);
 float up=smoothstep(-.35,.85,pn.y),grain=pkNoise(p*vec3(2.6,2.6,.55)),guard=pkNoise(p*vec3(5.0,5.0,.9));
 vec3 k=mix(${v3(side)},${v3(back)},clamp(up*.95+(grain-.5)*.55,0.0,1.0));k*=.80+.40*guard;
 k=mix(k,k*vec3(.42,.38,.36),smoothstep(.60,.80,guard)*up*(1.0-head)*.55);
 // white: belly, bib, throat, and the cheeks below a line from the nose to the ear
 float under=smoothstep(-.28,-.74,pn.y+fr*.05)*smoothstep(30.0,36.0,p.y),bib=smoothstep(20.0,28.0,p.z+fr*.6)*smoothstep(.02,.42,pn.x-.35*pn.y+fr*.03)*smoothstep(30.0,38.0,p.y)*(1.0-smoothstep(10.0,13.5,ax+fr*.35))*(1.0-head);
 float line=mix(68.2,63.6,smoothstep(44.0,62.0,p.z)),cheek=head*smoothstep(.9,-.9,p.y-line+fr*.30)*smoothstep(34.5,40.0,p.z+fr*.4);
 float w=max(max(under*(1.0-tail)*(1.0-head),bib*(1.0-earK)),cheek);k=mix(k,${v3(white)}*(.86+.22*guard),w);
 // the dark tear line, black stockings, the backs of the ears
 k=mix(k,k*.30,head*(1.0-smoothstep(.5,1.7,abs((p.y-69.0)+(p.z-54.0)*.42+fr*.06)))*smoothstep(53.0,55.0,p.z)*(1.0-smoothstep(61.0,65.0,p.z))*.75);
 float sock=limb*max(smoothstep(${(31*sockUp).toFixed(1)},${(17*sockUp).toFixed(1)},p.y+fr*1.3+3.0*pn.x)*step(0.0,p.z),smoothstep(${(25*sockUp).toFixed(1)},${(11*sockUp).toFixed(1)},p.y+fr*1.3)*step(p.z,0.0));k=mix(k,${v3(sock)}*(.7+.7*guard),sock*.97);
 float inner=smoothstep(-.05,.45,pn.x);k=mix(k,mix(${v3(ear)}*(.7+.6*guard),mix(${v3(white)},vec3(.52,.30,.22),.22+.30*smoothstep(.75,.25,vPkA.y))*.78*(.7+.5*guard),inner),earK*mix(smoothstep(.30,.62,vPkA.y+fr*.03),1.0,inner));
 // the brush: long dark-tipped hair, and the white tag
 vec3 br=mix(${v3(side)},${v3(back)},clamp(up*.7+(pkNoise(p*vec3(1.5,1.5,.28))-.4)*1.3,0.0,1.0))*(.62+.62*pkNoise(p*vec3(3.6,3.6,.5)));br=mix(br,br*vec3(.34,.30,.29),smoothstep(.40,.95,pkNoise(p*vec3(2.4,2.4,.13)+9.0)*.65+pkNoise(p*vec3(6.0,6.0,.5))*.35)*.85);
 br=mix(br,${v3(tip)}*(.80+.34*guard),smoothstep(-64.0,-69.0,p.z+fr*1.0));k=mix(k,br,tail);
 // the photographed hair's own light and shade, without its patches; nose, lips, lids and whiskers stay the creator's
 #ifdef USE_MAP
  float soft=sqrt(max(.0004,dot(texture2D(map,vMapUv,4.5).rgb,vec3(.2126,.7152,.0722))));k*=clamp(mix(1.0,l0/soft,.85),.55,1.4);
 #endif
 float keep=head*(1.0-earK)*smoothstep(44.0,47.0,p.z)*smoothstep(.30,.15,l0);c=mix(k,c,keep);float nose=head*(1.0-earK)*smoothstep(.45,.75,vPkA.y)*smoothstep(.52,.36,l0);c=mix(c,vec3(.016,.013,.012)*(.5+1.6*l0),nose);c=mix(c,vec3(.030,.016,.009),smoothstep(-.4,-.6,vPkA.x));rg=mix(.86,min(rg,.5),max(nose,keep*smoothstep(60.0,64.0,p.z)));${extra}`;}
export const FOX_COATS={
 redfox:foxCoat({back:[.330,.088,.018],side:[.520,.190,.050],white:[.82,.76,.67],sock:[.022,.013,.010],ear:[.026,.016,.012]}),
 fennec:foxCoat({back:[.520,.335,.165],side:[.660,.470,.270],white:[.80,.74,.64],sock:[.60,.45,.28],ear:[.50,.34,.19],tip:[.055,.036,.026]}),
 /* coyote: grizzled sand and grey, a rusty ear and leg, a black-tipped brush */
 coyote:foxCoat({back:[.150,.118,.088],side:[.345,.262,.178],white:[.62,.555,.455],sock:[.330,.205,.115],ear:[.290,.160,.080],tip:[.028,.024,.022]}),
 silverfox:foxCoat({back:[.115,.150,.260],side:[.430,.490,.620],white:[.80,.84,.91],sock:[.032,.042,.090],ear:[.045,.058,.120],tip:[.86,.90,.96],
  extra:`vec3 sp=p*1.9;float gl=pkH(floor(sp)),fk=1.0-smoothstep(.0,.30,length(fract(sp)-.5)),vis=1.0-smoothstep(.5,1.2,max(fwidth(sp.y),fwidth(sp.z)));e+=vec3(.55,.75,1.0)*step(.985,gl)*fk*vis*up*.55;`}),
};
