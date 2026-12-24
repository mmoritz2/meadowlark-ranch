const __home=p=>new URL(p,document.baseURI).href;
var TAU=Math.PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,soft=x=>(x=clamp(x),x*x*(3-2*x)),softer=x=>(x=clamp(x),x*x*x*(x*(x*6-15)+10)),ramp=(t,a,b)=>soft((t-a)/(b-a)),hump=(t,a,top,b)=>t<top?ramp(t,a,top):1-ramp(t,top,b),AIR_TRICKS=Object.freeze({roll:Object.freeze({dur:1.2,shut:[.17,.42],turn:[.21,.92],open:[.75,1.04],take:.97,deep:1}),spin:Object.freeze({dur:1.2,shut:[.16,.42],turn:[.18,.93],open:[.76,1.05],take:.98,deep:.94}),flip:Object.freeze({dur:1.5,shut:[.2,.47],turn:[.22,1.16],open:[.98,1.3],take:1.21,deep:1})}),AIR_DIVE=Object.freeze({tuck:.55,legs:.72,lean:.62,inS:.5,outS:.34,brakeS:.85,brakeAtM:3.8,holds:.62,trim:.045});function makeAirTrick(type,{random=Math.random,dir}={}){let plan=AIR_TRICKS[type]||AIR_TRICKS.roll,way=dir||(type==="spin"||random()<.5?1:-1);return{type,t:0,dur:plan.dur,dir:way,air:!0,early:(random()-.5)*.07,deep:.9+.1*random(),first:random()<.5?-1:1,lead:.025+.045*random()}}function airTrick({type,t=0,dur,dir=1,early=0,deep=1,first=1,lead=.045}={},o={}){let p=AIR_TRICKS[type]||AIR_TRICKS.roll,s=clamp(t/(dur||p.dur))*p.dur,[a,b]=p.shut,[c,d]=p.open,end=p.dur,most=p.deep*deep,wing=side=>{let late=side===first?0:lead;return most*ramp(s,a+early+late,b+early+late)*(1-ramp(s,c+early*.6+late,Math.min(end,d+early*.6+late)))};o.type=type,o.dir=dir,o.tuckL=wing(-1),o.tuckR=wing(1),o.tuck=(o.tuckL+o.tuckR)/2;let[from,to]=p.turn;return o.angle=s>=to?TAU:TAU*softer((s-from)/(to-from)),o.swing=-.11*hump(s,0,.13,from+.16)+.06*hump(s,to-.1,to+.06,end),o.legs=ramp(s,.05,b+early)*(1-ramp(s,c-.02,end)),o.lean=ramp(s,.04,b-.08)*(1-ramp(s,c+.04,end)),o.stroke=ramp(s,0,b+early),o.take=ramp(s,c+early*.6,end),o.catchIt=hump(s,c,p.take,end),o.lift=.15*hump(s,.02,.2,b+.1)-.27*hump(s,b+.05,p.take-.04,end),o}function airDive(k,o={}){let q=soft(k);return o.tuck=AIR_DIVE.tuck*q,o.legs=AIR_DIVE.legs*q,o.lean=AIR_DIVE.lean*q,o.sweep=q,o}function airBeat(from,{stroke=1,take=0}={}){if(take>0)return(.9+.54*take)%1;let to=from<.4?.5:from<.62?from:Math.min(1.5,from+.56);return(from+(to-from)*stroke)%1}function createAirMoves(){let air={active:!1,type:null,dir:1,tuck:0,tuckL:0,tuckR:0,angle:0,swing:0,legs:0,lean:0,stroke:0,take:0,catchIt:0,lift:0,dive:0,brake:0},T={},V={},k=0,left=0,deepest=0,was=null,sink=0,fastest=0,wind=0;function step(dt,{trick=null,flying=!1,climb=0,altitudeM=0,landing=!1}={}){dt=clamp(Number(dt)||0,0,.25),flying?dt>0&&(was!==null&&(sink+=(clamp((was-altitudeM)/dt,0,20)-sink)*(1-Math.exp(-dt*12))),was=altitudeM):(was=null,sink=fastest=0),k<=0&&climb>=0?fastest=0:fastest=Math.max(fastest,sink);let want=flying&&!landing&&altitudeM>AIR_DIVE.brakeAtM&&(climb<0||climb===0&&k>.35&&sink>1.5&&sink>AIR_DIVE.holds*fastest);k=clamp(k+(want?dt/AIR_DIVE.inS:-dt/AIR_DIVE.outS)),deepest=want?Math.max(deepest,k):deepest,!want&&deepest>0&&(left=flying?AIR_DIVE.brakeS*soft(deepest/.6):0,deepest=0),want?left=Math.max(0,left-dt*3):left=Math.max(0,left-dt),airDive(k,V),trick?.air||(wind+=dt);let trim=side=>V.tuck+V.sweep*AIR_DIVE.trim*(.65*Math.sin(wind*2.3+side)+.35*Math.sin(wind*4.1+side*2.7)),dl=trim(0),dr=trim(1.1),brake=soft(Math.min(left/(AIR_DIVE.brakeS*.6),(1-k)*1.4)),on=!!trick?.air;on&&airTrick(trick,T),air.type=on?trick.type:null,air.dir=on?trick.dir:1,air.angle=on?T.angle:0,air.swing=on?T.swing:0,air.stroke=on?T.stroke:0,air.take=on?T.take:0,air.lift=on?T.lift:0;let both=(a,b)=>a+b*(1-a);return air.tuckL=on?Math.max(T.tuckL,dl):dl,air.tuckR=on?Math.max(T.tuckR,dr):dr,air.tuck=(air.tuckL+air.tuckR)/2,air.legs=on?both(T.legs,V.legs*(1-T.legs)):V.legs,air.lean=on?Math.max(T.lean,V.lean):V.lean,air.catchIt=Math.max(on?T.catchIt:0,brake),air.dive=V.sweep,air.brake=brake,air.active=on||k>0||brake>0,air}return{step,air,reset(){k=left=deepest=sink=fastest=0,was=null,step(0)}}}var HORSE_COAT_SURFACE_VERSION="coat-surface-1",prepared=new WeakMap,topologies=new Map,pictures=new WeakMap,horseCoatDetail={value:2};function setHorseCoatDetail(tier){horseCoatDetail.value=tier==="low"?0:tier==="medium"?1:2}var clamp2=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{let t=clamp2((x-a)/(b-a),0,1);return t*t*(3-2*t)};function stream(seed){return()=>{seed=seed+1831565813>>>0;let x=seed;return x=Math.imul(x^x>>>15,x|1),x^=x+Math.imul(x^x>>>7,x|61),((x^x>>>14)>>>0)/4294967296}}function strandPixels(size){let n=size*size,z=new Float32Array(n).fill(-1),out=new Uint8Array(n*4),rnd=stream(5370023),wrap=size-1;for(let i=0;i<n;i++)out[i*4]=out[i*4+1]=128,out[i*4+2]=40,out[i*4+3]=0;let strands=Math.round(size*size/62),two=Math.PI*2;for(let s=0;s<strands;s++){let x=rnd()*size,y=rnd()*size,len=size*(.16+.2*rnd()),w=.85+1.05*rnd()*rnd()+.25,base=rnd(),tone=rnd()+rnd()-1,tilt=rnd()*2-1,lean=.1*Math.sin(x/size*two*3+Math.sin(y/size*two*2)*1.7)+.05*(rnd()+rnd()-1),bend=(rnd()-.5)*.0011;for(let k=0;k<len;k++){let t=k/len,thin=w*(1-.75*t*t),cx=x+lean*k+bend*k*k,row=(y+k|0)&wrap,lo=Math.ceil(cx-thin),hi=Math.floor(cx+thin);for(let q=lo;q<=hi;q++){let d=(q-cx)/thin,round=1-d*d,h=base*.62+round*.3+.1*(1-t),i=row*size+(q&wrap);if(h<=z[i])continue;z[i]=h;let j=i*4;out[j]=clamp2(128+d*112,0,255),out[j+1]=clamp2(128+tilt*46+(t-.5)*40,0,255),out[j+2]=clamp2(255*(.47+.21*tone+.15*round-.05+.1*(t-.4)+.16*(base-.5)),0,255),out[j+3]=clamp2(h*255,0,255)}}}return out}function periodic(seed,cells){let r=stream(seed),g=Float32Array.from({length:cells*cells},r);return(u,v)=>{u*=cells,v*=cells;let x=Math.floor(u),y=Math.floor(v),a=u-x,b=v-y;a=a*a*a*(a*(a*6-15)+10),b=b*b*b*(b*(b*6-15)+10);let m=(i,j)=>g[(j%cells+cells)%cells*cells+(i%cells+cells)%cells];return(m(x,y)*(1-a)+m(x+1,y)*a)*(1-b)+(m(x,y+1)*(1-a)+m(x+1,y+1)*a)*b}}function patternPixels(size){let out=new Uint8Array(size*size*4),tones=[[4,.42],[9,.3],[19,.18],[41,.1]].map(([c,w],i)=>[periodic(77+i*13,c),w]),warpA=periodic(5,5),warpB=periodic(6,5),cells=17,rnd=stream(41),pts=Array.from({length:cells*cells},()=>[rnd(),rnd(),rnd()]),vein=new Float32Array(size*size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){let u=x/size,v=y/size,i=y*size+x,tone=0;for(let[f,w]of tones)tone+=f(u,v)*w;let uu=(u+(warpA(u,v)-.5)*.035)*cells,vv=(v+(warpB(u,v)-.5)*.035)*cells,cx=Math.floor(uu),cy=Math.floor(vv),a=9,b=9,keep=0;for(let q=-1;q<=1;q++)for(let p=-1;p<=1;p++){let c=pts[(cy+q+cells)%cells*cells+(cx+p+cells)%cells],d=Math.hypot(cx+p+.15+c[0]*.7-uu,cy+q+.15+c[1]*.7-vv);d<a?(b=a,a=d,keep=c[2]):d<b&&(b=d)}let net=smooth(.02,.42,b-a)*(1-smooth(.38,.78,a)*.55)*(.62+.38*keep);out[i*4]=clamp2(net*255,0,255),out[i*4+1]=clamp2((.5+(tone-.5)*1.7)*255,0,255)}let limbs=[],walk=(x,y,way,wide,left,depth)=>{let turn=0;for(let k=0;k<left;k++){turn=turn*.9+(rnd()-.5)*.1,way+=turn,x+=Math.cos(way),y+=Math.sin(way);let w=wide*(1-.72*k/left),fade=smooth(0,14,k)*smooth(0,left*.45,left-k);for(let q=-5;q<=5;q++)for(let p=-5;p<=5;p++){let X=Math.round(x)+p,Y=Math.round(y)+q,d=((X-x)**2+(Y-y)**2)/(w*w),i=(Y%size+size)%size*size+(X%size+size)%size;vein[i]=Math.max(vein[i],Math.exp(-d)*fade*(.45+.55*w/2.3))}depth<2&&k>12&&k<left*.8&&rnd()<.026&&limbs.push([x,y,way+(rnd()<.5?-1:1)*(.45+.4*rnd()),w*.78,(left-k)*(.5+.4*rnd()),depth+1])}};for(let k=0;k<7;k++)limbs.push([rnd()*size,rnd()*size,rnd()*Math.PI*2,1.7+.6*rnd(),70+70*rnd(),0]);for(;limbs.length;)walk(...limbs.shift());for(let y=0;y<size;y++)for(let x=0;x<size;x++){let i=y*size+x,at=(p,q)=>vein[(q+size)%size*size+(p+size)%size];out[i*4+2]=clamp2(128+(at(x+1,y)-at(x-1,y))*150,0,255),out[i*4+3]=clamp2(128+(at(x,y+1)-at(x,y-1))*150,0,255)}return out}function horseCoatPictures(THREE){if(pictures.has(THREE))return pictures.get(THREE);let make=(data,size,name)=>{let t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);return t.name=name,t.wrapS=t.wrapT=THREE.RepeatWrapping,t.magFilter=THREE.LinearFilter,t.minFilter=THREE.LinearMipmapLinearFilter,t.generateMipmaps=!0,t.anisotropy=4,t.needsUpdate=!0,t},set={strands:make(strandPixels(512),512,"Combed coat strands"),pattern:make(patternPixels(256),256,"Coat dapples, tone and veins")};return pictures.set(THREE,set),set}function analyse(rest,raw,index,count,eyes=[]){let ids=new Int32Array(count),lookup=new Map,m=0;for(let i=0;i<count;i++){let k=Math.round(rest[i*3]*4e3)+","+Math.round(rest[i*3+1]*4e3)+","+Math.round(rest[i*3+2]*4e3),j=lookup.get(k);j===void 0&&(j=m++,lookup.set(k,j)),ids[i]=j}let P=new Float32Array(m*3),R=new Float32Array(m*3),N=new Float32Array(m*3);for(let i=0;i<count;i++){let j=ids[i]*3;for(let c=0;c<3;c++)P[j+c]=rest[i*3+c],R[j+c]+=raw[i*3+c]}let unit=A=>{for(let i=0;i<A.length;i+=3){let l=Math.hypot(A[i],A[i+1],A[i+2])||1;A[i]/=l,A[i+1]/=l,A[i+2]/=l}return A};unit(R);let tris=[],degree=new Uint32Array(m+1),pairs=[];for(let i=0;i<index.length;i+=3){let a=ids[index[i]],b2=ids[index[i+1]],c=ids[index[i+2]];if(a===b2||b2===c||a===c)continue;tris.push(a,b2,c),pairs.push(a,b2,b2,a,b2,c,c,b2,c,a,a,c);let x=P[b2*3]-P[a*3],y=P[b2*3+1]-P[a*3+1],z=P[b2*3+2]-P[a*3+2],p=P[c*3]-P[a*3],q=P[c*3+1]-P[a*3+1],r=P[c*3+2]-P[a*3+2],nx=y*r-z*q,ny=z*p-x*r,nz=x*q-y*p;for(let v of[a,b2,c])N[v*3]+=nx,N[v*3+1]+=ny,N[v*3+2]+=nz}unit(N);for(let i=0;i<pairs.length;i+=2)degree[pairs[i]+1]++;for(let i=0;i<m;i++)degree[i+1]+=degree[i];let near=new Uint32Array(pairs.length/2),fill=degree.slice();for(let i=0;i<pairs.length;i+=2)near[fill[pairs[i]]++]=pairs[i+1];let top=-1e9,low=1e9,muzzle=0,front=-1e9;for(let i=0;i<m;i++)top=Math.max(top,P[i*3+1]),low=Math.min(low,P[i*3+1]);for(let i=0;i<m;i++)P[i*3+1]>low+(top-low)*.45&&P[i*3+2]>front&&(front=P[i*3+2],muzzle=i);let D=new Float32Array(m).fill(1e9),heap=[muzzle],size=top-low;D[muzzle]=0;let up=i=>{let v=heap[i];for(;i;){let p=i-1>>1;if(D[heap[p]]<=D[v])break;heap[i]=heap[p],i=p}heap[i]=v},pop=()=>{let r=heap[0],v=heap.pop();if(heap.length){let i=0;for(;;){let c=i*2+1;if(c>=heap.length||(c+1<heap.length&&D[heap[c+1]]<D[heap[c]]&&c++,D[heap[c]]>=D[v]))break;heap[i]=heap[c],i=c}heap[i]=v}return r},done=new Uint8Array(m);for(;heap.length;){let i=pop();if(!done[i]){done[i]=1;for(let e=degree[i];e<degree[i+1];e++){let j=near[e],d=D[i]+Math.hypot(P[i*3]-P[j*3],P[i*3+1]-P[j*3+1],P[i*3+2]-P[j*3+2]);d<D[j]&&(D[j]=d,heap.push(j),up(heap.length-1))}}}let relax=(A,width,times)=>{let B=new Float32Array(A.length);for(let k=0;k<times;k++){for(let i=0;i<m;i++){let s=degree[i],e=degree[i+1],w=1/(e-s+1);for(let c=0;c<width;c++){let v=A[i*width+c];for(let q=s;q<e;q++)v+=A[near[q]*width+c];B[i*width+c]=v*w}}A.set(B)}return A},F=new Float32Array(m*3);for(let t=0;t<tris.length;t+=3){let a=tris[t],b2=tris[t+1],c=tris[t+2];if(D[a]>1e8||D[b2]>1e8||D[c]>1e8)continue;let e1=[0,1,2].map(k=>P[b2*3+k]-P[a*3+k]),e2=[0,1,2].map(k=>P[c*3+k]-P[a*3+k]),p=e1[0]*e1[0]+e1[1]*e1[1]+e1[2]*e1[2],q=e1[0]*e2[0]+e1[1]*e2[1]+e1[2]*e2[2],r=e2[0]*e2[0]+e2[1]*e2[1]+e2[2]*e2[2],det=p*r-q*q;if(det<1e-14)continue;let u=D[b2]-D[a],v=D[c]-D[a],s=(r*u-q*v)/det,w=(p*v-q*u)/det,g=[0,1,2].map(k=>e1[k]*s+e2[k]*w),l=Math.hypot(...g)||1,area=Math.sqrt(det)/l;for(let i of[a,b2,c])for(let k=0;k<3;k++)F[i*3+k]+=g[k]*area}unit(relax(unit(F),3,10));let headLength=size*.36;for(let i=0;i<m;i++){let j=i*3,settle=.55*smooth(headLength,headLength*1.9,D[i]>1e8?1e3:D[i]);F[j+1]-=settle;let d=F[j]*N[j]+F[j+1]*N[j+1]+F[j+2]*N[j+2];for(let k=0;k<3;k++)F[j+k]-=N[j+k]*d}relax(unit(F),3,3),unit(F);let H=new Float32Array(m);for(let i=0;i<m;i++){let h=0,w=0;for(let e=degree[i];e<degree[i+1];e++){let j=near[e],d=0,l=0;for(let k=0;k<3;k++){let p=P[j*3+k]-P[i*3+k];d+=(N[j*3+k]-N[i*3+k])*p,l+=p*p}l>1e-10&&(h+=d/Math.max(l,1e-5),w++)}H[i]=w?h/w:0}relax(H,1,3);let S=unit(relax(R.slice(),3,16)),flow=new Int8Array(count*4),form=new Int8Array(count*4),relief=new Int8Array(count*4),b=x=>Math.round(clamp2(x,-1,1)*127);for(let i=0;i<count;i++){let j=ids[i],o=i*4;for(let k=0;k<3;k++)flow[o+k]=b(F[j*3+k]),form[o+k]=b(N[j*3+k]),relief[o+k]=b(R[j*3+k]-S[j*3+k]);flow[o+3]=b(H[j]*size/2.08/26);let bare=D[j]>1e8?1:Math.exp(-Math.pow(D[j]/(size*.062),2));for(let e of eyes)bare=Math.max(bare,.85*Math.exp(-Math.pow(Math.hypot(P[j*3]-e[0],P[j*3+1]-e[1],P[j*3+2]-e[2])/(size*.0205),6)));form[o+3]=b(bare),relief[o+3]=b(D[j]>1e8?1:0)}return{flow,form,relief,height:size,welded:m}}function prepareHorseCoatSurface({THREE,geometry,rest,eyes}={}){if(!THREE||!geometry?.index||!rest||rest.count!==geometry.attributes.position?.count||!geometry.attributes.normal)return null;if(prepared.has(geometry))return prepared.get(geometry);let key=rest.count+":"+geometry.index.count,shared=topologies.get(key);if(!shared){let a=analyse(rest.array,geometry.attributes.normal.array,geometry.index.array,rest.count,eyes);shared={report:{vertices:rest.count,welded:a.welded,heightM:a.height},flow:new THREE.BufferAttribute(a.flow,4,!0),form:new THREE.BufferAttribute(a.form,4,!0),relief:new THREE.BufferAttribute(a.relief,4,!0)},topologies.set(key,shared)}return geometry.setAttribute("coatFlow",shared.flow),geometry.setAttribute("coatForm",shared.form),geometry.setAttribute("coatRelief",shared.relief),prepared.set(geometry,shared.report),shared.report}var VERTEX_PARS=`attribute vec3 HC_REST;attribute vec4 coatFlow,coatForm,coatRelief;
uniform float hcMuscle;varying vec3 hcRest;varying vec4 hcFlow,hcForm;varying float hcInner;
`,FRAGMENT_PARS=`uniform sampler2D hcStrands,hcPattern;uniform float hcDetail,hcHeight,hcDapple,hcDust,hcFiber;uniform vec3 hcDustColor,hcPointColor;uniform float hcPoints,hcSoft;
varying vec3 hcRest;varying vec4 hcFlow,hcForm;varying float hcInner;
vec3 hcDx,hcDy;
// One plane, one hair scale: strands turn in eight fixed steps with a short
// cross-fade, so they follow the body without stretching.
void hcComb(vec3 u,vec3 v,vec3 flow,float metres,float weight,inout vec3 slope,inout vec2 tone){
 vec2 dir=vec2(dot(flow,u),dot(flow,v));if(dot(dir,dir)<1.0e-4)dir=vec2(1.0,0.0);
 float a=mod(atan(dir.y,dir.x)/3.14159265*8.0+8.0,8.0),lo=floor(a),f=smoothstep(.28,.72,a-lo);
 for(int i=0;i<2;i++){
  float w=(i==0?1.0-f:f)*weight;if(w<.02)continue;
  float t=mod(lo+float(i),8.0)*.39269908,c=cos(t),s=sin(t);
  vec3 along=u*c+v*s,across=v*c-u*s;vec2 k=vec2(dot(hcRest,across),dot(hcRest,along))/metres+vec2(t*.37,t*.73);
  vec4 h=textureGrad(hcStrands,k,vec2(dot(hcDx,across),dot(hcDx,along))/metres,vec2(dot(hcDy,across),dot(hcDy,along))/metres);
  slope+=(across*(h.x-.502)+along*(h.y-.502))*2.0*w;tone+=vec2(h.z-.47,h.w-.5)*w;
 }
}
void hcMarks(vec3 u,vec3 v,float weight,inout vec4 marks,inout vec3 vein){
 vec2 k=vec2(dot(hcRest,u),dot(hcRest,v)),x=vec2(dot(hcDx,u),dot(hcDx,v)),y=vec2(dot(hcDy,u),dot(hcDy,v));
 vec4 a=textureGrad(hcPattern,k*1.18,x*1.18,y*1.18),b=textureGrad(hcPattern,k.yx*.37+.31,x.yx*.37,y.yx*.37);
 marks+=vec4(a.x,a.y,b.y,1.0)*weight;vein+=(u*(a.z-.502)+v*(a.w-.502))*2.0*weight;
}
`,SURFACE=`
 // Horse coat: everything is measured on the resting horse, in metres.
 hcDx=dFdx(hcRest);hcDy=dFdy(hcRest);
 float hcPx=max(length(hcDx),length(hcDy)),hcY=hcRest.y/hcHeight,hcHoof=1.0-smoothstep(.034,.046,hcY),hcSkin=hcForm.w*(1.0-hcInner);
 float hcHair=(1.0-hcHoof)*(1.0-hcInner)*(1.0-.62*hcSkin);
 vec3 hcSlope=vec3(0.0),hcVein=vec3(0.0);vec2 hcTone=vec2(0.0);vec4 hcMark=vec4(.5,.5,.5,0.0);
 float hcFineK=(1.0-smoothstep(.0014,.0052,hcPx))*hcFiber,hcLockK=(1.0-smoothstep(.007,.026,hcPx))*hcFiber,hcMarkK=(1.0-smoothstep(.03,.08,hcPx));
 if(hcDetail>.5&&hcMarkK>.01&&hcInner<.5){
  vec3 q=abs(normalize(hcForm.xyz));q*=q;q*=q;q/=q.x+q.y+q.z;vec3 way=normalize(hcFlow.xyz+vec3(1.0e-4,0.0,0.0));hcMark=vec4(0.0);
  for(int i=0;i<3;i++){
   float w=i==0?q.x:i==1?q.y:q.z;w=smoothstep(.06,.60,w);if(w<=0.0)continue;
   vec3 u=i==0?vec3(0.,0.,1.):vec3(1.,0.,0.),v=i==1?vec3(0.,0.,1.):vec3(0.,1.,0.);
   #ifdef HC_PAINTED
   hcMark+=vec4(.5,.5,.5,1.0)*w;
   #else
   hcMarks(u,v,w,hcMark,hcVein);
   #endif
   if(hcDetail>1.5&&hcFineK>.01&&hcHair>.01){vec3 s=vec3(0.0);vec2 t=vec2(0.0);hcComb(u,v,way,.17,w,s,t);hcSlope+=s*hcFineK*.62;hcTone+=t*hcFineK*vec2(.46,1.0);}
   if(hcLockK>.01&&hcHair>.01){vec3 s=vec3(0.0);vec2 t=vec2(0.0);hcComb(u,v,way,.92,w,s,t);hcSlope+=s*hcLockK*.26;hcTone+=t*hcLockK*vec2(.26,.5);}
  }
  float n=1.0/max(hcMark.w,.001);hcMark*=n;hcVein*=n;hcSlope*=n;hcTone*=n;
 }
 hcMark.xyz=mix(vec3(.5),hcMark.xyz,hcMarkK);
 float hcLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
 // Barrel and quarters dapple; the legs, face and chest hardly do.
 float hcTrunk=smoothstep(.40,.56,hcY)*(1.0-smoothstep(.70,.80,hcY))*(1.0-smoothstep(.10,.30,hcRest.z/hcHeight));
 float hcLeg=1.0-smoothstep(.10,.34,hcY);
 // Veins stand up where the skin is thin: belly line, shoulder, cheek, legs.
 float hcVeined=mix(.18,1.0,max(max(hcLeg*.8,hcTrunk*(1.0-smoothstep(.46,.60,hcY))),smoothstep(.12,.30,hcRest.z/hcHeight)*.8));
 #ifdef HC_PAINTED
 // Colour, depth, dapples and bare skin are already in the breed's own picture.
 float hcShade=0.0;
 #else
 float hcShade=(hcMark.y-.5)*.20+(hcMark.z-.5)*.26+(hcMark.x-.42)*hcDapple*hcTrunk+clamp(hcFlow.w,-1.0,1.0)*(hcFlow.w<0.0?.30:.13);
 #endif
 hcShade+=hcTone.x*1.35*hcHair;
 // Sun-tipped hair pales and warms; hair in shadow keeps deeper pigment.
 vec3 hcTint=exp2(hcShade*vec3(1.05,1.22,1.42));
 diffuseColor.rgb*=mix(vec3(1.0),hcTint,1.0-hcInner);
 // Every hair also throws back a little plain light, so no coat is neon.
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))),hcSoft*(1.0-hcInner));
 // Black hair swallows light: keep the darkest coats truly dark.
 float hcBlack=1.0-smoothstep(.008,.05,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
 #ifndef HC_PAINTED
 diffuseColor.rgb*=1.0-.42*hcBlack*(1.0-hcInner);
 #endif
 // Pigmented hair drinks light between the strands; white hair does not.
 float hcTop=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
 diffuseColor.rgb*=1.0-.20*clamp((hcTop-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)))/max(hcTop,.001)*1.5,0.0,1.0);
 // Lower legs run darker; black-maned natural coats get true black points.
 // White socks and pinto legs stay white.
 float hcLower=(1.0-smoothstep(.13,.31,hcY+(hcMark.y-.5)*.07+(hcMark.z-.5)*.05))*(1.0-hcInner)*(1.0-smoothstep(.62,.80,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b))/max(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),.001))*smoothstep(.20,.40,hcLuma));
 #ifndef HC_PAINTED
 diffuseColor.rgb*=1.0-.20*hcLower;
 #endif
 diffuseColor.rgb=mix(diffuseColor.rgb,hcPointColor*(.75+.9*hcMark.y)*exp2(hcTone.x*1.5),hcLower*hcPoints);
 // Dry paddock dust clings to the lower legs and hoof, never evenly.
 float hcDirt=((1.0-smoothstep(.03,.17,hcY))*(.10+.90*smoothstep(.40,.72,hcMark.y+(hcMark.z-.5)*.4))+hcHoof*.35*hcMark.z)*hcDust*(1.0-hcInner);
 diffuseColor.rgb=mix(diffuseColor.rgb,hcDustColor*(.75+.5*hcMark.z)*(1.0+hcTone.x),hcDirt);
 // Fine-haired muzzle: soft grey-dark skin showing through.
 #ifndef HC_PAINTED
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.040,.031,.028)+diffuseColor.rgb*.34,hcSkin*.62);
 #endif
 // Hoof horn grows in faint rings.
 float hcRing=sin(hcRest.y*690.0+hcMark.y*9.0+hcMark.z*7.0)*(1.0-smoothstep(.0008,.003,hcPx));
 diffuseColor.rgb*=1.0+hcHoof*(.028*hcRing+(hcMark.z-.5)*.45);
`,ROUGHNESS=`#include <roughnessmap_fragment>
 roughnessFactor=clamp(roughnessFactor-hcTone.y*.16*hcHair+(hcMark.y-.5)*.10+hcDirt*.30-hcSkin*.06-hcHoof*.16,.34,.95);`,NORMALS=`#include <normal_fragment_maps>
 // Carry rest-space directions into view space through the pixel's own frame.
 {
  vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float a=dot(hcDx,hcDx),b=dot(hcDx,hcDy),c=dot(hcDy,hcDy),det=max(a*c-b*b,1.0e-22);
  #define hcToView(d) ((px*((c*dot(d,hcDx)-b*dot(d,hcDy))/det)+py*((a*dot(d,hcDy)-b*dot(d,hcDx))/det)))
  vec3 lay=hcToView(hcFlow.xyz);float l=dot(lay,lay);
  vec3 slope=hcSlope*hcHair*.95+hcVein*hcMarkK*.30*(1.0-hcHoof)*(1.0-hcInner)*(1.0-hcSkin)*hcVeined;
  slope+=vec3(0.0,1.0,0.0)*hcHoof*.045*cos(hcRest.y*690.0+hcMark.y*9.0+hcMark.z*7.0)*(1.0-smoothstep(.0008,.003,hcPx));
  vec3 bump=hcToView(slope);if(dot(bump,bump)<4.0)normal=normalize(normal-bump+normal*dot(normal,bump)*0.0);
  lay=l>1.0e-8?lay-normal*dot(lay,normal):cross(normal,vec3(0.0,0.0,1.0));lay=normalize(lay+vec3(1.0e-6));
  #ifdef USE_ANISOTROPY
   // Highlights spread across the lie of the hair, as they do on silk.
   tbn=mat3(normalize(cross(lay,normal)),lay,normal);
  #endif
 }`,HORSE_COAT_LOOK=Object.freeze({muscle:.85,soft:.06,dapple:.055,dust:.3,fiber:1,dustColor:"#8d7455"});function applyHorseCoatSurface({THREE,material,geometry,rest,restName="nativeCoatRest",look={},eyes}={}){if(!THREE||!material||material.customProgramCacheKey().includes(HORSE_COAT_SURFACE_VERSION))return!1;let report=prepareHorseCoatSurface({THREE,geometry,rest,eyes});if(!report)return!1;let set=horseCoatPictures(THREE),chosen={...HORSE_COAT_LOOK,...look},uniforms={hcStrands:{value:set.strands},hcPattern:{value:set.pattern},hcDetail:horseCoatDetail,hcHeight:{value:report.heightM},hcMuscle:{value:chosen.muscle},hcDapple:{value:chosen.dapple},hcDust:{value:chosen.dust},hcFiber:{value:chosen.fiber},hcDustColor:{value:new THREE.Color(chosen.dustColor)},hcPoints:{value:0},hcSoft:{value:chosen.soft},hcPointColor:{value:new THREE.Color("#1b1410")},...chosen.bounce?{hcBounce:{value:new THREE.Vector3().fromArray(chosen.bounce)}}:{}},previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey(),hook=function(shader,...rest2){previous?.call(this,shader,...rest2),Object.assign(shader.uniforms,uniforms),shader.vertexShader=VERTEX_PARS.replaceAll("HC_REST",restName)+shader.vertexShader.replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
objectNormal=normalize(objectNormal+coatRelief.xyz*hcMuscle*(1.0-coatRelief.w));`).replace("#include <begin_vertex>",`#include <begin_vertex>
hcRest=${restName};hcFlow=coatFlow;hcForm=coatForm;hcInner=coatRelief.w;`),shader.fragmentShader=(chosen.painted?`#define HC_PAINTED
`:"")+(chosen.bounce?`#define HC_BOUNCE
uniform vec3 hcBounce;
`:"")+FRAGMENT_PARS+shader.fragmentShader.replace("#include <roughnessmap_fragment>",SURFACE+ROUGHNESS).replace("#include <normal_fragment_maps>",NORMALS).replace("#include <lights_physical_fragment>",`#include <lights_physical_fragment>
#ifdef USE_SHEEN
 material.sheenColor*=1.0-.75*hcBlack;
#endif`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
#ifdef HC_PAINTED
 // Hair lying on a body is no mirror: skin that turns away or hangs down does not show the sky,
 // and light that has been through a coloured coat comes back in that colour.
 reflectedLight.indirectSpecular*=mix(vec3(1.0),diffuseColor.rgb/max(hcTop,.004),.45)*mix(.16,1.0,smoothstep(-.5,.45,dot(normal,viewMatrix[1].xyz)))*mix(.28,1.0,smoothstep(.04,.60,dot(normal,normalize(vViewPosition))));
#endif
#ifdef HC_BOUNCE
 // A white coat hands light on from hair to hair: its shade is soft and warm, not the plain blue of the sky.
 reflectedLight.indirectDiffuse*=hcBounce;
 {vec3 hcSky=reflectedLight.indirectDiffuse/max(material.diffuseColor,vec3(.001));reflectedLight.indirectDiffuse=mix(hcSky,vec3(dot(hcSky,vec3(.2126,.7152,.0722))),.62)*material.diffuseColor;}
 #if NUM_DIR_LIGHTS>0
 // Its own white mane and tail let part of the sun through, so their shadow on it is soft, never a dark hole.
 {vec3 hcSun=max(dot(normal,directionalLights[0].direction),0.0)*directionalLights[0].color*material.diffuseColor*RECIPROCAL_PI;reflectedLight.directDiffuse+=max(hcSun-reflectedLight.directDiffuse,vec3(0.0))*.26;}
 #endif
#endif`)};return material.onBeforeCompile=hook,material.customProgramCacheKey=()=>previousKey+"|"+HORSE_COAT_SURFACE_VERSION+(chosen.painted?"|painted":"")+(chosen.bounce?"|bounce":""),material.userData.horseCoatSurface=HORSE_COAT_SURFACE_VERSION,material.needsUpdate=!0,{uniforms,report}}function naturalPointStrength(THREE,body,mane){let c=new THREE.Color(body),m=new THREE.Color(mane),h={};c.getHSL(h,THREE.SRGBColorSpace);let luma=x=>x.r*.2126+x.g*.7152+x.b*.0722,hue=h.h*360;return hue>10&&hue<48&&h.s>.16&&h.l>.18&&h.l<.78?smooth(2.2,5,luma(c)/Math.max(luma(m),.004))*(1-smooth(.02,.05,luma(m))):0}var HORSE_EYE_SURFACE_VERSION="eye-surface-1",prepared2=new WeakMap;function islands(geometry){let a=geometry.attributes.position,n=a.count,p=Int32Array.from({length:n},(_,i)=>i),find=i=>{for(;p[i]!==i;)i=p[i]=p[p[i]];return i},seen=new Map,ix=geometry.index?.array;if(ix)for(let i=0;i<ix.length;i+=3){let r=find(ix[i]);p[find(ix[i+1])]=r,p[find(ix[i+2])]=r}for(let i=0;i<n;i++){let k=[0,1,2].map(c=>Math.round(a.getComponent(i,c)*1e4)).join();seen.has(k)?p[find(i)]=find(seen.get(k)):seen.set(k,i)}let out=new Map;for(let i=0;i<n;i++){let k=find(i);out.has(k)||out.set(k,[]),out.get(k).push(i)}return[...out.values()]}function sphere(THREE,points){let A=Array.from({length:4},()=>new Array(5).fill(0)),mean=points.reduce((a,b)=>a.add(b),new THREE.Vector3).divideScalar(points.length);for(let q of points){let x=q.x-mean.x,y=q.y-mean.y,z=q.z-mean.z,row=[2*x,2*y,2*z,1],b=x*x+y*y+z*z;for(let i=0;i<4;i++){for(let j=0;j<4;j++)A[i][j]+=row[i]*row[j];A[i][4]+=row[i]*b}}for(let i=0;i<4;i++){let t=i;for(let k=i;k<4;k++)Math.abs(A[k][i])>Math.abs(A[t][i])&&(t=k);if([A[i],A[t]]=[A[t],A[i]],Math.abs(A[i][i])<1e-18)return mean;for(let k=0;k<4;k++)if(k!==i){let s=A[k][i]/A[i][i];for(let j=i;j<5;j++)A[k][j]-=s*A[i][j]}}return mean.add(new THREE.Vector3(A[0][4]/A[0][0],A[1][4]/A[1][1],A[2][4]/A[2][2]))}function prepareHorseEyeSurface({THREE,geometry}={}){let uv=geometry?.attributes?.uv,position=geometry?.attributes?.position;if(!THREE||!uv||!position||position.count<12)return null;if(prepared2.has(geometry))return prepared2.get(geometry);let at=i=>new THREE.Vector3().fromBufferAttribute(position,i),balls=islands(geometry).map(ids=>({ids,points:ids.map(at)})).sort((a,b)=>b.ids.length-a.ids.length),frames=[],data=new Int8Array(position.count*4);for(let ball of balls){let mean=ball.points.reduce((a,b)=>a.add(b),new THREE.Vector3).divideScalar(ball.points.length),size=Math.max(...ball.points.map(q=>q.distanceTo(mean))),frame=frames.find(f=>f.centre.distanceTo(mean)<size*1.6);if(!frame){let near=(u,v)=>ball.points[ball.ids.reduce((b,i,k)=>{let d=Math.hypot(uv.getX(i)-u,uv.getY(i)-v);return d<b[0]?[d,k]:b},[9,0])[1]],centre=sphere(THREE,ball.points.map(q=>q.clone())),out=near(.5,.5).clone().sub(centre).normalize(),along=near(.64,.5).clone().sub(near(.36,.5));along.addScaledVector(out,-along.dot(out)).normalize();let up=new THREE.Vector3().crossVectors(out,along);up.y<0&&up.negate(),frame={centre,out,along,up},frames.push(frame)}ball.ids.forEach((i,k)=>{let d=ball.points[k].clone().sub(frame.centre).normalize();data[i*4]=Math.round(d.dot(frame.along)*127),data[i*4+1]=Math.round(d.dot(frame.up)*127),data[i*4+2]=Math.round(d.dot(frame.out)*127)})}geometry.setAttribute("eyeDirection",new THREE.BufferAttribute(data,4,!0));let report={eyes:frames.length,centres:frames.map(f=>f.centre.toArray())};return prepared2.set(geometry,report),report}function applyHorseEyeSurface({THREE,material,geometry,calm=!1}={}){if(!THREE||!material||material.customProgramCacheKey().includes(HORSE_EYE_SURFACE_VERSION))return!1;let report=prepareHorseEyeSurface({THREE,geometry});if(!report)return!1;let previous=material.onBeforeCompile,key=material.customProgramCacheKey(),hook=function(shader,...rest){previous?.call(this,shader,...rest),shader.vertexShader=`attribute vec4 eyeDirection;varying vec3 heDirection;
`+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
heDirection=eyeDirection.xyz;`),shader.fragmentShader=`varying vec3 heDirection;
float heHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float heNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(heHash(i),heHash(i+vec2(1,0)),f.x),mix(heHash(i+vec2(0,1)),heHash(i+vec2(1,1)),f.x),f.y);}
`+shader.fragmentShader.replace("#include <map_fragment>",`
 vec3 heD=normalize(heDirection),heN=normalize(vNormal)*(gl_FrontFacing?1.0:-1.0),heV=normalize(vViewPosition);
 vec2 heP=heD.xy;if(heD.z<0.0)heP=normalize(heP+vec2(1.0e-5))*(2.0-length(heP));
 {
  // The iris lies behind the cornea: slide it against the view.
  vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 ax=dFdx(heP),ay=dFdy(heP);float a=dot(px,px),b=dot(px,py),c=dot(py,py),det=max(a*c-b*b,1.0e-24);
  vec3 gx=(px*(c*ax.x-b*ay.x)+py*(a*ay.x-b*ax.x))/det,gy=(px*(c*ax.y-b*ay.y)+py*(a*ay.y-b*ax.y))/det,lean=heV-heN*dot(heN,heV);
  heP-=.15*vec2(dot(lean,gx)/max(length(gx),1.0e-6),dot(lean,gy)/max(length(gy),1.0e-6));
 }
 float heR=length(heP*vec2(1.0,1.10))/.66,heA=atan(heP.y,heP.x),hePx=max(fwidth(heP.x),fwidth(heP.y));
 // Level, rounded-bar pupil; soft lumps hang from its upper rim.
 float heLump=heP.y>0.0?.035*heNoise(vec2(heP.x*22.0,3.0)):0.0;vec2 heQ=abs(vec2(heP.x,heP.y+heLump))/vec2(.355,.150);
 float hePupil=1.0-smoothstep(1.0-.10-hePx*3.0,1.0+.10+hePx*3.0,pow(pow(heQ.x,2.7)+pow(heQ.y,2.7),.37));
 float heFibre=heNoise(vec2(heA*17.0+heR*1.3,heR*2.6))*.6+heNoise(vec2(heA*41.0-heR*2.0,heR*4.0+9.0))*.4;heFibre=mix(heFibre,.5,smoothstep(.01,.04,hePx));
 vec3 heIris=diffuse*(.10+.42*heFibre)*mix(1.25,.62,smoothstep(.25,.95,heR))*vec3(1.0,.90,.78);
 // Light entering from above lands on the lower iris.
 heIris*=.72+.85*smoothstep(.10,-.45,heP.y);
 vec3 heWhite=mix(vec3(.030,.020,.017),vec3(.105,.074,.060),smoothstep(1.25,1.75,heR+.10*heNoise(heP*19.0)));
 diffuseColor.rgb=mix(heIris,vec3(.012,.008,.007),smoothstep(.80,1.0,heR));
 diffuseColor.rgb=mix(diffuseColor.rgb,heWhite,smoothstep(1.02,1.16,heR));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0035,.0045,.0070),hePupil);
 // The upper lid and its lashes shade the ball beneath them.
 float heLid=smoothstep(.16,.60,heD.y);diffuseColor.rgb*=1.0-.72*heLid;${calm?"heLid=max(heLid,smoothstep(.14,.46,-heD.y));":""}`).replace("#include <lights_physical_fragment>",`#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat*=1.0-.80*heLid;
#endif`+(calm?`
material.roughness=max(material.roughness,.62*heLid);material.specularColor*=1.0-.75*heLid;`:"")).replace("#include <opaque_fragment>",`
 {
  // Soft patch of open sky in the tear film. It uses the scene's own sky
  // light, so the eye goes quiet at night and never glows.
  vec3 heUp=normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz),heKey=normalize(heUp*.36+heV*.92+vec3(.20,0.0,0.0)),heMirror=reflect(-heV,normal);vec3 heSky=vec3(0.0);
  #if NUM_HEMI_LIGHTS>0
   heSky=hemisphereLights[0].skyColor;
  #endif
  float heSoft=fwidth(dot(heMirror,heKey))+.012,heGlint=smoothstep(.972-heSoft,.972+heSoft,dot(heMirror,heKey))+.018*smoothstep(-.05,.75,dot(heMirror,heUp));
  outgoingLight+=heSky*heGlint*.95*(1.0-.35*heLid)*smoothstep(.05,.35,dot(normal,heV));
 }
#include <opaque_fragment>`)};return material.onBeforeCompile=hook,material.customProgramCacheKey=()=>key+"|"+HORSE_EYE_SURFACE_VERSION+(calm?"|calm":""),material.userData.horseEyeSurface=HORSE_EYE_SURFACE_VERSION,material.needsUpdate=!0,report}var HORSE_HAIR_SURFACE_VERSION="hair-surface-1",prepared3=new WeakMap,clamp3=(x,a,b)=>Math.max(a,Math.min(b,x));function restOf(THREE,mesh,frame){let m=new THREE.Matrix4().copy(frame.matrixWorld).invert().multiply(mesh.matrixWorld),a=mesh.geometry.attributes.position,out=new Float32Array(a.count*3),p=new THREE.Vector3;for(let i=0;i<a.count;i++)mesh.isSkinnedMesh?mesh.getVertexPosition(i,p):p.fromBufferAttribute(a,i),p.applyMatrix4(m).toArray(out,i*3);return out}var median=list=>list.length?list.sort((p,q)=>p-q)[list.length>>1]:1;function prepareHorseHairSurface({THREE,mesh,body,frame,bodyRest,eyes=[],along="v"}={}){let geometry=mesh?.geometry,a=geometry?.attributes;if(!THREE||!a?.uv||!a.normal||!geometry.index||!frame)return null;if(prepared3.has(geometry))return prepared3.get(geometry);let V=along==="u"?"getX":"getY",U=along==="u"?"getY":"getX",n=a.position.count,P=restOf(THREE,mesh,frame),B=bodyRest?.array||(body?restOf(THREE,body,frame):new Float32Array(0)),BN=body?.geometry.attributes.normal.array,ix=geometry.index.array,cell=.04,grid=new Map,key=(x,y,z)=>(x+512)*1048576+(y+512)*1024+z+512,at=v=>Math.floor(v/cell);for(let i=0;i<B.length;i+=3){let k=key(at(B[i]),at(B[i+1]),at(B[i+2]));grid.has(k)?grid.get(k).push(i):grid.set(k,[i])}let slices=new Map,slice=i=>Math.floor(P[i*3+1]/.05)+(P[i*3+2]<0?1e4:0);for(let i=0;i<n;i++){let s=slice(i),q=slices.get(s)||[0,0,0];q[0]+=P[i*3],q[1]+=P[i*3+2],q[2]++,slices.set(s,q)}let gap=new Float32Array(n).fill(.08),deep=new Float32Array(n),outward=new Float32Array(n*3);for(let i=0;i<n;i++){let j=i*3,x=P[j],y=P[j+1],z=P[j+2],cx=at(x),cy=at(y),cz=at(z),d=.0036,b=-1;for(let r=-1;r<=1;r++)for(let q=-1;q<=1;q++)for(let p=-1;p<=1;p++){let c=grid.get(key(cx+p,cy+q,cz+r));if(c)for(let v of c){let e=(B[v]-x)**2+(B[v+1]-y)**2+(B[v+2]-z)**2;e<d&&(d=e,b=v)}}let s=slices.get(slice(i)),ox=x-s[0]/s[2],oz=z-s[1]/s[2],l=Math.hypot(ox,oz)||1e-6,nx=ox/l,ny=.12,nz=oz/l;if(deep[i]=clamp3(l/.05,0,1),b>=0){let m=Math.sqrt(d),w=clamp3((.055-m)/.03,0,1);gap[i]=m,deep[i]=deep[i]*(1-w)+clamp3(m/.03,0,1)*w,nx=nx*(1-w)+BN[b]*w,ny=ny*(1-w)+BN[b+1]*w,nz=nz*(1-w)+BN[b+2]*w}outward[j]=nx,outward[j+1]=ny,outward[j+2]=nz}if(!mesh.isSkinnedMesh){let turn=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(new THREE.Matrix4().copy(frame.matrixWorld).invert().multiply(mesh.matrixWorld))).invert(),v=new THREE.Vector3;for(let i=0;i<n;i++)v.fromArray(outward,i*3).applyQuaternion(turn).toArray(outward,i*3)}let parent=Int32Array.from({length:n},(_,i)=>i),find=i=>{for(;parent[i]!==i;)i=parent[i]=parent[parent[i]];return i},perU=[],perV=[];for(let i=0;i<ix.length;i+=3){let p=ix[i],q=ix[i+1],r=ix[i+2],root=find(p);if(parent[find(q)]=root,parent[find(r)]=root,i%21)continue;let u1=a.uv[U](q)-a.uv[U](p),v1=a.uv[V](q)-a.uv[V](p),u2=a.uv[U](r)-a.uv[U](p),v2=a.uv[V](r)-a.uv[V](p),det=u1*v2-u2*v1;if(Math.abs(det)<1e-12)continue;let du=0,dv=0;for(let k=0;k<3;k++){let e1=P[q*3+k]-P[p*3+k],e2=P[r*3+k]-P[p*3+k];du+=((e1*v2-e2*v1)/det)**2,dv+=((e2*u1-e1*u2)/det)**2}perU.push(Math.sqrt(du)),perV.push(Math.sqrt(dv))}let drawn=!!geometry.userData.nativeLookHair,tilt=drawn?.22:.45,spread=drawn?.45:1,cards=new Map;for(let i=0;i<n;i++){let k=find(i);cards.has(k)?cards.get(k).push(i):cards.set(k,[i])}let mass=new Int8Array(n*4),lay=new Uint8Array(n*4),number=1;for(let ids of cards.values()){let lo=9,hi=-9;for(let i of ids){let v=a.uv[V](i);lo=Math.min(lo,v),hi=Math.max(hi,v)}let range=hi-lo||1e-6,ends=[[0,0,0],[0,0,0]];for(let i of ids){let t=(a.uv[V](i)-lo)/range,e=t<.12?ends[0]:t>.88?ends[1]:null;e&&(e[0]+=P[i*3+1],e[1]+=gap[i],e[2]++)}for(let e of ends)e[2]&&(e[0]/=e[2],e[1]/=e[2]);let flip=Math.abs(ends[0][1]-ends[1][1])>.02?ends[0][1]>ends[1][1]:ends[0][0]<ends[1][0],h=Math.sin(number++*127.1)*43758.5453,hash=h-Math.floor(h),lash=ids.length<400&&eyes.some(e=>ids.every(i=>Math.hypot(P[i*3]-e[0],P[i*3+1]-e[1],P[i*3+2]-e[2])<.058))?255:0;for(let i of ids){let t=(a.uv[V](i)-lo)/range;flip&&(t=1-t),along==="u"&&(t=.5+.5*Math.sin(a.uv.getX(i)*Math.PI*2));let o=i*4,j=i*3,c=[a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i)],side=c[0]*outward[j]+c[1]*outward[j+1]+c[2]*outward[j+2]<0?-tilt:tilt,v=[0,1,2].map(k=>outward[j+k]*.7+c[k]*side),l=Math.hypot(...v)||1;for(let k=0;k<3;k++)mass[o+k]=Math.round(v[k]/l*127);mass[o+3]=Math.round((hash*2-1)*spread*127),lay[o]=Math.round(clamp3(t,0,1)*255),lay[o+1]=Math.round((along==="u"?clamp3(.3+.85*t,0,1):drawn?.45+.55*deep[i]:deep[i])*255),lay[o+2]=lash}}geometry.setAttribute("hairMass",new THREE.BufferAttribute(mass,4,!0)),geometry.setAttribute("hairLay",new THREE.BufferAttribute(lay,4,!0));let report={vertices:n,cards:cards.size,metresPerU:median(perU),metresPerV:median(perV)};return prepared3.set(geometry,report),report}var FRAGMENT_PARS2=`uniform sampler2D hhStrands;uniform vec2 hhGrain,hhMapSize;uniform float hcDetail,hhGloss;varying vec4 hhMass;varying vec3 hhLay;
#ifdef HH_PALE
uniform float hhCalm;uniform vec3 hhTip,hhBounce;
#endif
`,ALPHA=`#ifdef USE_MAP
 {
  // Averaged-down strands lose cover with distance; give it back, then keep
  // each edge about one pixel soft.
  vec2 dx=dFdx(vMapUv)*hhMapSize,dy=dFdy(vMapUv)*hhMapSize;float hhMip=max(0.0,.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1.0e-8)));
  float hhA=diffuseColor.a*(1.0+.28*min(hhMip,5.0)),hhEdge=max(fwidth(hhA),.02);diffuseColor.a=clamp(mix(hhA,(hhA-.42)/hhEdge+.5,.55),0.0,1.0);
 }
#endif
#include <alphatest_fragment>`,SURFACE2=`
 vec2 hhUv=vMapUv*hhGrain,hhDx=dFdx(hhUv),hhDy=dFdy(hhUv);float hhPx=max(length(hhDx),length(hhDy)),hhShow=1.0-smoothstep(.05,.30,hhPx);
 vec4 hhFine=vec4(.5,.5,.47,.5),hhLock=vec4(.5,.5,.47,.5);
 if(hcDetail>.5){hhLock=texture2D(hhStrands,hhUv*vec2(.27,.30)+hhMass.w*.37);if(hhShow>.01)hhFine=mix(hhFine,texture2D(hhStrands,hhUv+hhMass.w*.61),hhShow);}
 float hhDepth=smoothstep(0.0,1.0,hhLay.y),hhTone=(hhFine.b-.47)*1.55+(hhLock.b-.47)*1.15+hhMass.w*.22;
 #ifdef HH_PALE
 // White hair scatters light from strand to strand: the gaps between them never go as dark as in black hair.
 hhTone*=1.0-.55*hhCalm;hhDepth=mix(hhDepth,1.0,.45*hhCalm);
 #ifdef USE_MAP
 diffuseColor.rgb*=pow(max(texture2D(map,vMapUv).g,.03)/.40,-.62*hhCalm);
 #endif
 // and it shades to silver towards the points, a little earlier in some locks than in others.
 diffuseColor.rgb*=mix(vec3(1.0),hhTip,smoothstep(.38,1.0,hhLay.x+hhMass.w*.16));
 #endif
 // Roots sit in shade, tips bleach a little; the hue stays the chosen one.
 float hhShade=mix(.42,1.12,hhDepth)*mix(.74,1.14,smoothstep(0.0,.55,hhLay.x));
 #ifdef HH_PALE
 hhShade=mix(hhShade,.72+.34*hhDepth,.8*hhCalm);
 #endif
 diffuseColor.rgb*=exp2(hhTone*vec3(1.0,1.10,1.22))*hhShade*1.22;
 diffuseColor.rgb+=vec3(.0062,.0052,.0045)*hhShade;
 // Lashes are dark on a horse of any colour.
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.015,.011),step(.5,hhLay.z));
`;function applyHorseHairSurface({THREE,material,mesh,body,frame,bodyRest,gloss=1,eyes,along="v",pale=null}={}){if(!THREE||!material||material.customProgramCacheKey().includes(HORSE_HAIR_SURFACE_VERSION))return!1;let report=prepareHorseHairSurface({THREE,mesh,body,frame,bodyRest,eyes,along});if(!report)return!1;let image=material.map?.image,raw=!material.map,drawn=!!mesh.geometry.userData.nativeLookHair,uniforms={hhStrands:{value:horseCoatPictures(THREE).strands},hhGrain:{value:new THREE.Vector2(clamp3(report.metresPerU/.085,.5,60),clamp3(report.metresPerV/.42,.2,30))},hhMapSize:{value:new THREE.Vector2(image?.width||1024,image?.height||1024)},hhGloss:{value:gloss},hcDetail:horseCoatDetail,...pale?{hhCalm:{value:pale.calm??1},hhTip:{value:new THREE.Color().fromArray(pale.tip||[1,1,1])},hhBounce:{value:new THREE.Vector3().fromArray(pale.bounce||[1,1,1])}}:{}},previous=material.onBeforeCompile,key=material.customProgramCacheKey(),hook=function(shader,...rest){previous?.call(this,shader,...rest),Object.assign(shader.uniforms,uniforms),shader.vertexShader="attribute vec4 hairMass,hairLay;varying vec4 hhMass;varying vec3 hhLay;"+(raw?"varying vec2 hhRaw;":"")+`
`+shader.vertexShader.replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
objectNormal=hairMass.xyz;`).replace("#include <begin_vertex>",`#include <begin_vertex>
hhMass=hairMass;hhLay=hairLay.xyz;`+(raw?"hhRaw=uv;":""));let coord=(raw?"hhRaw":"vMapUv")+(along==="u"?".yx":""),surface=SURFACE2.replace("vMapUv*hhGrain",coord+(along==="u"?"*hhGrain.xy":"*hhGrain")),across=along==="u"?"tbn[1]":"tbn[0]";shader.fragmentShader=(pale?`#define HH_PALE
`:"")+(raw?`varying vec2 hhRaw;
`:"")+FRAGMENT_PARS2+shader.fragmentShader.replace("#include <alphatest_fragment>",ALPHA).replace("#include <roughnessmap_fragment>",surface+`#include <roughnessmap_fragment>
 roughnessFactor=clamp(roughnessFactor-(hhFine.a-.5)*.16-(hhLock.b-.47)*.22,.24,.95);`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
 {
  // Both faces of a card belong to one mass of hair: do not flip the back.
  normal=normalize(vNormal);${drawn?`
  // Hair seen from behind still shows its near side, not a mirror of the sky.
  {vec3 hhEye=normalize(vViewPosition);normal=normalize(normal+hhEye*max(0.0,.16-dot(normal,hhEye)));}`:""}
  #ifdef USE_ANISOTROPY
   vec3 hhAcross=normalize(${across}-normal*dot(${across},normal)+vec3(1.0e-6)),hhDown=normalize(cross(normal,hhAcross));
   // Strands stand proud of each other and rise and dip, which breaks the
   // shine into the ragged band real hair shows.
   normal=normalize(normal+hhAcross*((hhFine.r-.502)*1.25+(hhLock.r-.502)*.95)+hhDown*((hhFine.g-.502)*.55+(hhLock.b-.47)*.50+hhMass.w*.10));
   tbn=mat3(normalize(cross(hhDown,normal)),hhDown,normal);
  #endif
 }`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
 {
  // Coloured inner shine plus light through the thin outer strands.
  #if NUM_DIR_LIGHTS>0
   vec3 hhV=normalize(vViewPosition),hhL=directionalLights[0].direction,hhC=directionalLights[0].color;float hhThrough=pow(saturate(dot(-hhL,hhV)),5.0)*hhDepth*(1.0-saturate(dot(normal,hhV)));
   reflectedLight.directDiffuse+=hhC*material.diffuseColor*hhThrough*.55*hhGloss;
  #endif
  float hhInside=mix(.55,1.0,hhDepth);reflectedLight.indirectDiffuse*=hhInside;reflectedLight.indirectSpecular*=hhInside*hhInside;
  #ifdef HH_PALE
  reflectedLight.indirectDiffuse*=hhBounce;
  {vec3 hhSky=reflectedLight.indirectDiffuse/max(material.diffuseColor,vec3(.001));reflectedLight.indirectDiffuse=mix(hhSky,vec3(dot(hhSky,vec3(.2126,.7152,.0722))),.62)*material.diffuseColor;}
  #if NUM_DIR_LIGHTS>0
  {vec3 hhSun=max(dot(normal,hhL),0.0)*hhC*material.diffuseColor*RECIPROCAL_PI;reflectedLight.directDiffuse+=max(hhSun-reflectedLight.directDiffuse,vec3(0.0))*.26;}
  #endif
  #endif
${drawn?`  // The sky does not shine into hair that hangs in the shade, and dark hair does not turn it white.
  {vec3 hhD=material.diffuseColor;float hhTop=max(hhD.r,max(hhD.g,hhD.b));reflectedLight.indirectSpecular*=mix(vec3(1.0),hhD/max(hhTop,.004),.4)*mix(.18,1.0,smoothstep(-.5,.45,dot(normal,viewMatrix[1].xyz)))*mix(.55,1.0,smoothstep(.01,.16,hhTop));reflectedLight.directSpecular*=mix(.62,1.0,smoothstep(.01,.16,hhTop));}
`:""} }`)};return material.onBeforeCompile=hook,material.customProgramCacheKey=()=>key+"|"+HORSE_HAIR_SURFACE_VERSION+(along==="u"?"-u":"")+(raw?"-raw":"")+(drawn?"-drawn":"")+(pale?"-pale":""),material.userData.horseHairSurface=HORSE_HAIR_SURFACE_VERSION,material.needsUpdate=!0,report}var TAU2=Math.PI*2,clamp4=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=(v,to,rate,dt)=>v+(to-v)*(1-Math.exp(-rate*dt)),bell=(t,up,hold,down)=>{let s=x=>(x=clamp4(x),x*x*(3-2*x));return s(t/up)*(1-s((t-up-hold)/down))},WING_PACE=Object.freeze({cruiseHz:.58,climbHz:.86,openS:.62,foldS:1.55,greetS:3.6,yieldS:.95});function createWingMotion({seed=.5}={}){let r=Math.floor(seed*2147483646)+1,rnd=()=>(r=r*48271%2147483647,r/2147483647),m={open:0,beat:0,ride:0,run:0,show:0,amp:0,glide:0,flare:0,breath:0,bob:0,ruffle:0,wave:0,bank:0,speed:0,snug:0,room:1,furl:0,early:0},time=rnd()*20,air=0,ground=9,altitude=null,rise=0,strokes=4,rest=0,act=null,landedFrom=!1,next=3+rnd()*6,greeted=-60,held=!1,phase=.98,effort=.6,from=null,swing=0,braked=!1,begin=(name,length,size=1)=>{act={name,t:0,length,size,from:m.show}};function update(dt,s={}){dt=clamp4(Number(dt)||0,0,.1),time+=dt;let flying=!!s.flying,aloft=flying||s.grounded===!1,mps=Math.abs(Number(s.speedMps)||0),ridden=!!s.ridden;Number.isFinite(s.altitude)&&dt>0?(altitude!==null&&(rise=ease(rise,clamp4((s.altitude-altitude)/dt,-12,12),4,dt)),altitude=s.altitude):flying||(rise=0),aloft?(!air&&flying&&(phase=.76,strokes=5),air+=dt,ground=0):(air=0,ground+=dt),m.ride=ease(m.ride,ridden?1:0,3.2,dt),m.snug=ease(m.snug,s.indoors?1:0,2.2,dt),m.speed=ease(m.speed,clamp4(mps/12),3,dt),m.room=ease(m.room,Number.isFinite(s.altitude)?clamp4((s.altitude-.4)/2.2):1,3,dt);let spread=flying||held?1:aloft?.86:0,rate=spread>m.open?1/WING_PACE.openS:1/WING_PACE.foldS;m.open=dt>0?m.open+clamp4(spread-m.open,-rate*dt,rate*dt):spread;let descending=flying&&rise<-.7,landing=flying&&(!!s.landing||descending)&&Number.isFinite(s.altitude)&&s.altitude<4.2&&air>1.2,work=flying?clamp4((air<2.4?.85:0)+Math.max(0,rise)*.16+(mps<3?.38:0)+(landing?.45:0)):held?.12:.3;effort=ease(effort,work,2.4,dt),flying&&work<.25&&!descending?strokes<=0&&(rest-=dt,rest<=0&&(strokes=2+Math.floor(rnd()*3),phase=.94)):flying&&!descending&&(strokes=Math.max(strokes,1));let beating=!flying||landing||!descending&&strokes>0,hz=flying?landing?WING_PACE.climbHz*1.12:WING_PACE.cruiseHz+(WING_PACE.climbHz-WING_PACE.cruiseHz)*effort:held?.16:.5;if(beating||swing>.04){let before=phase;phase+=dt*hz,phase>=1&&(phase%=1,flying&&before<1&&(strokes--,strokes<=0&&(rest=3.4+rnd()*3.2)))}let stunt=flying&&s.air?.active?s.air:null,trick=!!stunt?.type;trick?(from===null&&(from=phase),phase=airBeat(from,stunt),strokes=Math.max(strokes,3),rest=0):from=null,stunt&&stunt.brake>.2?(!braked&&!trick&&swing<.3&&(phase=.93),braked=!0,trick||(strokes=Math.max(strokes,2))):braked=!1,m.beat=phase;let fold=stunt?stunt.tuck:0,most=trick?.9+.16*stunt.take:beating?landing?.55:held&&!flying?.1:.72+.34*effort:0;swing=ease(swing,most,trick?9:beating?3.4:2,dt);{let x=clamp4(fold/.8);m.amp=swing*(1-x*x*(3-2*x))}m.furl=fold,m.early=stunt?stunt.tuckR-stunt.tuckL:0,m.glide=ease(m.glide,flying&&!beating&&!trick?1:0,trick?6:1.7,dt),m.flare=Math.max(ease(m.flare,landing?1:0,2.8,dt),stunt?.85*Math.max(stunt.brake,.55*stunt.catchIt):0);let standing=!aloft&&mps<.35&&!held;if(m.run=ease(m.run,aloft?0:clamp4((mps-3.2)/5.5),2.6,dt),m.breath=Math.sin(time*TAU2/4.4)*(1-.5*m.run),m.bob=ease(m.bob,aloft||mps<.35?0:Math.sin((Number(s.phase01)||0)*TAU2*(mps>6?1:2))*(.35+.65*m.speed),14,dt),!act&&standing&&ground>2.2&&(next-=dt,next<=0)){next=9+rnd()*12;let n=rnd();n<.5?begin("shuffle",1.5):n<.86?begin("ruffle",1.7):begin("stretch",WING_PACE.greetS,ridden||s.indoors?.3:.75)}!standing&&act&&act.name!=="settle"&&act.name!=="yield"&&begin("yield",WING_PACE.yieldS),!aloft&&ground-dt<WING_PACE.foldS&&ground>=WING_PACE.foldS&&air===0&&landedFrom&&begin("settle",1.2),landedFrom=aloft||landedFrom&&ground<WING_PACE.foldS;let show=0,ruffle=0;if(act){act.t+=dt;let t=act.t,q=act.name,rest2=act.from*(1-bell(t,act.length,1,1));q==="stretch"?show=Math.max(rest2,act.size*bell(t,1.15,1.05,1.4)):q==="yield"?show=rest2:q==="shuffle"?(show=Math.max(rest2,.13*bell(t,.35,.05,.7)+.05*bell(t-.75,.2,.05,.4)),ruffle=.35*bell(t-.5,.2,.2,.5),m.wave=clamp4(t/1.2)):q==="ruffle"?(ruffle=bell(t,.25,.7,.6),m.wave=clamp4((t-.1)/1.3),show=Math.max(rest2,.05*bell(t,.3,.5,.6))):q==="settle"&&(ruffle=.6*bell(t,.2,.2,.7),m.wave=clamp4(t),show=Math.max(rest2,.08*bell(t,.25,0,.6))),t>=act.length&&(act=null)}return m.show=ease(m.show,show,16,dt),m.ruffle=ease(m.ruffle,ruffle,20,dt),m}return{update,pose:m,greet({indoors=!1,ridden=!1}={}){return time-greeted<7||m.open>.05||m.run>.2?!1:(greeted=time,begin("stretch",WING_PACE.greetS,indoors||ridden?.34:1),!0)},hold(v){held=!!v},get held(){return held},get acting(){return act?.name||null},get rise(){return rise}}}async function patientFetch(url,options,{fetcher=(...a)=>fetch(...a),tries=4,wait=n=>new Promise(r=>setTimeout(r,350*n))}={}){for(let attempt=1;;attempt++){try{let r=await fetcher(url,options);if(r.ok||r.status<500||attempt>=tries)return r}catch(error){if(attempt>=tries)throw error}await wait(attempt)}}export{patientFetch,makeAirTrick,airBeat,createAirMoves,setHorseCoatDetail,HORSE_COAT_LOOK,applyHorseCoatSurface,naturalPointStrength,prepareHorseEyeSurface,applyHorseEyeSurface,applyHorseHairSurface,createWingMotion};
