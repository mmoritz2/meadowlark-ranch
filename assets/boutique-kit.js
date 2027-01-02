/* Boutique kit: the cloth, greenery, ribbon and flower makers shared by every new arrival, on the
   horse, the rider, the pets and the ranch. Fabrics are drawn once into a small texture (colour plus a
   normal map worked out from a height drawing, so quilting, knitting and fleece catch the light) and
   cached by their colours. Nothing runs at import time. */
import {mergeGeometries} from './vendor/three/examples/jsm/utils/BufferGeometryUtils.js';

export function createBoutiqueKit({THREE:T,anisotropy=8}){
 const mats=new Map(),texs=new Map();
 const rand=seed=>{let s=seed>>>0||1;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
 const canvas=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 const rgb=c=>{const k=new T.Color(c);return[k.r,k.g,k.b].map(v=>Math.round(new T.Color().setRGB(v,v,v).convertLinearToSRGB().r*255));};
 const shade=(c,f)=>{const[r,g,b]=rgb(c);const k=v=>Math.max(0,Math.min(255,Math.round(f<0?v*(1+f):v+(255-v)*f)));return`rgb(${k(r)},${k(g)},${k(b)})`;};
 const alpha=(c,a)=>{const[r,g,b]=rgb(c);return`rgba(${r},${g},${b},${a})`;};
 /* a drawing that is read back again (grain, normal map): kept in ordinary memory, fetching it from the graphics card halts the game */
 const readable=c=>c.getContext('2d',{willReadFrequently:true});
 function texture(c,color,repeat=true){const t=new T.CanvasTexture(c);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,anisotropy);return t;}
 /* height drawing (grey canvas) -> tangent-space normal map; wraps, so it tiles */
 function normalFrom(c,strength=2){const w=c.width,h=c.height,src=readable(c).getImageData(0,0,w,h).data,out=canvas(w,h),x=readable(out),img=x.createImageData(w,h),d=img.data,grey=new Float64Array(w*h);
  for(let i=0;i<grey.length;i++)grey[i]=src[i*4]/255;
  for(let j=0;j<h;j++){const row=j*w,up=(j?j-1:h-1)*w,down=(j<h-1?j+1:0)*w;for(let i=0;i<w;i++){const dx=(grey[row+(i?i-1:w-1)]-grey[row+(i<w-1?i+1:0)])*strength,dy=(grey[down+i]-grey[up+i])*strength,l=Math.sqrt(dx*dx+dy*dy+1),o=(row+i)*4;d[o]=(dx/l*.5+.5)*255;d[o+1]=(dy/l*.5+.5)*255;d[o+2]=(1/l*.5+.5)*255;d[o+3]=255;}}
  x.putImageData(img,0,0);return texture(out,false);}
 function grain(x,w,h,amount,r){const img=x.getImageData(0,0,w,h),d=img.data;for(let i=0;i<d.length;i+=4){const n=(r()-.5)*amount;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}x.putImageData(img,0,0);}
 const weave=(x,w,step=4)=>{x.save();for(let j=0;j<w;j+=step)for(let i=0;i<w;i+=step){const over=((i+j)/step)%2===0;x.fillStyle=over?'rgba(255,255,255,.07)':'rgba(0,0,0,.09)';x.fillRect(i,j,step-1,step-1);}x.restore();};
 const star=(x,cx,cy,r,n=5,inner=.42)=>{x.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,k=i%2?r*inner:r;x.lineTo(cx+Math.cos(a)*k,cy+Math.sin(a)*k);}x.closePath();x.fill();};
 const flake=(x,cx,cy,r,lw)=>{x.lineWidth=lw;x.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3,c=Math.cos(a),s=Math.sin(a);x.moveTo(cx,cy);x.lineTo(cx+c*r,cy+s*r);for(const t of[.45,.72])for(const d of[-1,1]){const b=a+d*.9,q=r*.28*(1.2-t);x.moveTo(cx+c*r*t,cy+s*r*t);x.lineTo(cx+c*r*t+Math.cos(b)*q,cy+s*r*t+Math.sin(b)*q);}}x.stroke();};
 /* metres one tile covers */
 const TILE={wool:.30,tartan:.34,quilt:.26,patchwork:.62,stars:.46,snowflake:.42,fleece:.16,candy:.16,knit:.11,knitstripe:.30,velvet:.30,awning:.52,paperdots:.24,paperstripe:.24,paperflake:.30,straw:.055,crochet:.075,gingham:.12,paisley:.24,dots:.13,wicker:.17,serape:.42};
 function draw(kind,c1,c2){
  const W=512,a=canvas(W),x=readable(a),b=canvas(W),h=readable(b),r=rand(kind.length*977+W);
  x.fillStyle=c1;x.fillRect(0,0,W,W);h.fillStyle='#808080';h.fillRect(0,0,W,W);let strength=1.6;
  if(kind==='tartan'){
   const bands=[[0,.20,c2,.72],[.235,.025,c2,.72],[.29,.025,c2,.72],[.62,.13,c2,.60],[.46,.014,'#d9c58a',.85],[.88,.012,'#e6e0d0',.8],[.50,.012,'#8f3a36',.85]];
   for(const[p,w,c,o]of bands){x.fillStyle=alpha(c,o);x.fillRect(p*W,0,w*W,W);x.fillRect(0,p*W,W,w*W);}
   x.strokeStyle='rgba(255,255,255,.055)';x.lineWidth=2;for(let i=-W;i<W;i+=6){x.beginPath();x.moveTo(i,0);x.lineTo(i+W,W);x.stroke();}
   weave(h,W,4);strength=1.2;
  }else if(kind==='quilt'){
   const n=4,s=W/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++)for(const[ox,oy]of[[0,0],[.5,.5]]){const cx=(i+ox)*s,cy=(j+oy)*s;for(const[wx,wy]of[[0,0],[W,0],[0,W],[W,W]]){
     for(const[g,k]of[[h,1],[x,0]]){g.save();g.translate(cx-wx,cy-wy);g.scale(1,1);g.beginPath();g.moveTo(0,-s/2);g.lineTo(s/2,0);g.lineTo(0,s/2);g.lineTo(-s/2,0);g.closePath();g.clip();
      const q=g.createRadialGradient(0,0,2,0,0,s*.52);if(k){q.addColorStop(0,'#ffffff');q.addColorStop(.6,'#c4c4c4');q.addColorStop(1,'#2a2a2a');}else{q.addColorStop(0,'rgba(255,255,255,.10)');q.addColorStop(1,'rgba(0,0,0,.24)');}g.fillStyle=q;g.fillRect(-s/2,-s/2,s,s);g.restore();}}}
   x.strokeStyle=alpha(c2,.55);x.lineWidth=2;x.setLineDash([7,5]);for(let i=-n;i<n*2;i++){x.beginPath();x.moveTo(i*s,0);x.lineTo(i*s+W,W);x.moveTo(i*s,0);x.lineTo(i*s-W,W);x.stroke();}x.setLineDash([]);strength=5;
  }else if(kind==='patchwork'){
   const pal=[c1,c2,'#7f93a3','#a7ab86','#c7a36a','#a2636a','#e4d7c2','#66796c'],n=4,s=W/n;
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(i*3+j*5)%pal.length,px=i*s,py=j*s,base=pal[k],alt=pal[(k+3)%pal.length];x.fillStyle=base;x.fillRect(px,py,s,s);x.save();x.beginPath();x.rect(px,py,s,s);x.clip();
    const m=(i+j*2)%4;if(m===0){x.fillStyle=alpha(alt,.6);for(let u=10;u<s;u+=22)for(let v=10;v<s;v+=22){x.beginPath();x.arc(px+u,py+v,3.6,0,7);x.fill();}}
    else if(m===1){x.fillStyle=alpha(alt,.5);for(let u=0;u<s;u+=18)x.fillRect(px+u,py,7,s);}
    else if(m===2){x.fillStyle=alpha(alt,.4);for(let u=0;u<s;u+=26){x.fillRect(px+u,py,11,s);x.fillRect(px,py+u,s,11);}}
    else{x.fillStyle=alpha(alt,.7);for(let q=0;q<9;q++){const u=16+(q%3)*46,v=16+Math.floor(q/3)*46;for(let p=0;p<5;p++){const A=p*1.2566;x.beginPath();x.arc(px+u+Math.cos(A)*6,py+v+Math.sin(A)*6,4.4,0,7);x.fill();}}}
    x.restore();const g=h.createRadialGradient(px+s/2,py+s/2,s*.2,px+s/2,py+s/2,s*.72);g.addColorStop(0,'#e4e4e4');g.addColorStop(1,'#3a3a3a');h.fillStyle=g;h.fillRect(px,py,s,s);}
   x.strokeStyle='rgba(250,244,230,.75)';x.lineWidth=2.4;x.setLineDash([8,6]);for(let i=0;i<=n;i++){for(const o of[-7,7]){x.beginPath();x.moveTo(i*s+o,0);x.lineTo(i*s+o,W);x.moveTo(0,i*s+o);x.lineTo(W,i*s+o);x.stroke();}}x.setLineDash([]);weave(x,W,4);strength=3.4;
  }else if(kind==='stars'){
   weave(x,W,4);weave(h,W,4);const g=(cx,cy,s,n)=>{for(const[wx,wy]of[[0,0],[W,0],[-W,0],[0,W],[0,-W]]){x.fillStyle=c2;star(x,cx+wx,cy+wy,s,n,.36);h.fillStyle='#ffffff';star(h,cx+wx,cy+wy,s,n,.36);x.fillStyle='rgba(0,0,0,.18)';}};
   [[84,92,30,5],[300,60,15,4],[420,196,34,5],[196,236,17,4],[70,370,21,5],[318,352,27,5],[460,430,14,4],[190,452,16,4]].forEach(s=>g(...s));
   x.fillStyle=alpha(c2,.8);for(let i=0;i<46;i++){x.beginPath();x.arc(r()*W,r()*W,1.3+r()*1.6,0,7);x.fill();}strength=2;
  }else if(kind==='snowflake'){
   knitHeight(h,W,16);x.strokeStyle=c2;x.fillStyle=c2;x.lineCap='round';flake(x,128,150,82,9);flake(x,384,150,82,9);flake(x,256,360,64,8);flake(x,0,360,64,8);flake(x,512,360,64,8);
   for(let i=0;i<16;i++){x.fillRect(i*32+8,474,16,12);x.fillRect(i*32,488,16,12);x.fillRect(i*32+8,16,16,12);x.fillRect(i*32,30,16,12);}knitShade(x,W,16);strength=2.6;
  }else if(kind==='fleece'){
   for(let i=0;i<5200;i++){const px=r()*W,py=r()*W,a2=r()*7,l=5+r()*9;for(const[g,c]of[[x,r()<.5?alpha(c2,.32):'rgba(255,255,255,.12)'],[h,r()<.5?'rgba(255,255,255,.34)':'rgba(0,0,0,.34)']]){g.strokeStyle=c;g.lineWidth=2.2;g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+Math.cos(a2)*l,py+Math.sin(a2)*l,px+Math.cos(a2+1)*l,py+Math.sin(a2+1)*l);g.stroke();}}strength=1.8;
  }else if(kind==='candy'){
   x.fillStyle=c2;for(let i=-2;i<5;i++){x.beginPath();x.moveTo(i*256,0);x.lineTo(i*256+128,0);x.lineTo(i*256+128+W*.5,W);x.lineTo(i*256+W*.5,W);x.closePath();x.fill();}
   for(let i=0;i<2400;i++){h.fillStyle=r()<.5?'rgba(255,255,255,.25)':'rgba(0,0,0,.25)';h.beginPath();h.arc(r()*W,r()*W,2+r()*3,0,7);h.fill();}weave(x,W,4);strength=1.2;
  }else if(kind==='knit'){knitHeight(h,W,64);knitShade(x,W,64);strength=4;
  }else if(kind==='knitstripe'){x.fillStyle=c2;for(let i=0;i<3;i++)x.fillRect(0,i*W/3,W,W/6);knitHeight(h,W,24);knitShade(x,W,24);strength=3;
  }else if(kind==='crochet'){   // rows of little shells with holes between them
   const n=8,s=W/n;h.fillStyle='#3a3a3a';h.fillRect(0,0,W,W);x.fillStyle='rgba(0,0,0,.30)';x.fillRect(0,0,W,W);for(let j=-1;j<=n;j++)for(let i=-1;i<=n;i++){const cx=(i+(j&1?.5:0)+.5)*s,cy=(j+.95)*s;for(let k=-2;k<=2;k++){const a=k*.50;for(const[g,c,w]of[[h,'#ffffff',9],[x,c1,10]]){g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.sin(a)*s*.92,cy-Math.cos(a)*s*.92);g.stroke();}x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=3;x.beginPath();x.moveTo(cx-2,cy);x.lineTo(cx+Math.sin(a)*s*.9-2,cy-Math.cos(a)*s*.9);x.stroke();}}strength=3.2;
  }else if(kind==='straw'){   // braids laid side by side
   const n=4,s=W/n;h.fillStyle='#202020';h.fillRect(0,0,W,W);for(let j=0;j<n;j++)for(let i=0;i<16;i++)for(const d of[-1,1]){const cx=(i+(d>0?.5:0))*W/16+W/64,cy=(j+.5)*s+d*s*.20,t=.80+r()*.34;for(const wx of[0,W])for(const[g,k]of[[x,0],[h,1]]){g.save();g.translate(cx-(wx&&cx>W*.8?wx:0),cy);g.rotate(d*.62);g.fillStyle=k?'#f2f2f2':shade(c1,t-1);g.beginPath();g.ellipse(0,0,s*.36,s*.115,0,0,7);g.fill();if(!k){g.strokeStyle='rgba(90,60,20,.35)';g.lineWidth=1.5;g.beginPath();g.moveTo(-s*.32,0);g.lineTo(s*.32,0);g.stroke();}g.restore();}}for(let j=0;j<n;j++){x.fillStyle='rgba(70,45,15,.30)';x.fillRect(0,j*s-3,W,6);}strength=2.4;
  }else if(kind==='gingham'){x.fillStyle=c2;x.fillRect(0,0,W,W);x.fillStyle=alpha(c1,.55);for(let i=0;i<4;i++){x.fillRect(i*128,0,64,W);x.fillRect(0,i*128,W,64);}weave(x,W,4);weave(h,W,4);strength=1.1;
  }else if(kind==='dots'){x.fillStyle=c2;for(let j=0;j<8;j++)for(let i=0;i<4;i++){x.beginPath();x.arc(i*128+(j%2?96:32),j*64+32,15,0,7);x.fill();}weave(x,W,4);weave(h,W,4);strength=1;
  }else if(kind==='paisley'){   // a bandana print of our own: curled drops, small flowers and dots
   const drop=(px,py,a,q)=>{for(const wx of[-W,0,W])for(const wy of[-W,0,W]){if(Math.abs(px+wx-W/2)>W*.75||Math.abs(py+wy-W/2)>W*.75)continue;x.save();x.translate(px+wx,py+wy);x.rotate(a);x.scale(q,q);x.fillStyle=c2;x.beginPath();x.moveTo(0,-46);x.bezierCurveTo(34,-40,34,22,6,30);x.bezierCurveTo(-22,34,-30,4,-14,-8);x.bezierCurveTo(-2,-18,6,-30,0,-46);x.fill();x.fillStyle=c1;x.beginPath();x.arc(1,10,10,0,7);x.fill();x.fillStyle=c2;for(let k=0;k<6;k++){x.beginPath();x.arc(1+Math.cos(k*1.047)*6,10+Math.sin(k*1.047)*6,2.2,0,7);x.fill();}for(let k=0;k<9;k++){const b=-1.1+k*.42;x.beginPath();x.arc(4+Math.cos(b)*37,-2+Math.sin(b)*42,2.6,0,7);x.fill();}x.restore();}};
   drop(110,120,.4,1.25);drop(370,110,2.5,1.15);drop(250,300,-1.0,1.3);drop(90,400,2.0,1.1);drop(420,400,.9,1.2);x.fillStyle=c2;for(const[u,v]of[[240,70],[30,250],[400,250],[250,460],[170,210]])for(let k=0;k<6;k++){x.beginPath();x.arc(u+Math.cos(k*1.047)*11,v+Math.sin(k*1.047)*11,5,0,7);x.fill();}for(let i=0;i<60;i++){x.beginPath();x.arc(r()*W,r()*W,2,0,7);x.fill();}weave(x,W,4);weave(h,W,4);strength=1;
  }else if(kind==='wicker'){   // willow rods woven over upright stakes
   const rowsN=16,st=8,rh=W/rowsN,sw=W/st;x.fillStyle=c2;x.fillRect(0,0,W,W);h.fillStyle='#101010';h.fillRect(0,0,W,W);for(let j=0;j<rowsN;j++)for(let i=0;i<st;i++){const over=(i+j)%2===0,cx=(i+.5)*sw,cy=(j+.5)*rh,t=(over?1.05:.72)*(.88+r()*.24);for(const wx of[0,i===0?-W:W])for(const[g,k]of[[x,0],[h,1]]){g.fillStyle=k?(over?'#ffffff':'#6a6a6a'):shade(c1,t-1);g.beginPath();g.ellipse(cx-wx,cy,sw*(over?.60:.44),rh*.46,0,0,7);g.fill();if(!k&&over){g.fillStyle='rgba(255,240,205,.22)';g.beginPath();g.ellipse(cx-wx,cy-rh*.14,sw*.46,rh*.12,0,0,7);g.fill();}}}strength=4;
  }else if(kind==='serape'){   // bands of colour across a saddle blanket
   const pal=[c1,c2,'#2f6f77','#e0a63a','#8b2f3c','#efe5cf','#27324a',c2],w=[70,16,46,20,64,14,58,18];let p=0,k=0;while(p<W){const q=Math.min(w[k%8],W-p);x.fillStyle=pal[k%8];x.fillRect(p,0,q,W);p+=q;k++;}x.fillStyle=alpha('#efe5cf',.9);for(let i=0;i<8;i++){const y=i*64+32;x.save();x.translate(W*.47,y);x.rotate(Math.PI/4);x.fillRect(-11,-11,22,22);x.restore();x.save();x.translate(W*.97,y);x.rotate(Math.PI/4);x.fillRect(-7,-7,14,14);x.restore();}weave(x,W,4);weave(h,W,4);strength=1.8;
  }else if(kind==='velvet'){grain(x,W,W,10,r);strength=.5;
  }else if(kind==='awning'){x.fillStyle=c2;for(let i=0;i<4;i++)x.fillRect(i*W/4,0,W/8,W);weave(x,W,4);weave(h,W,4);strength=1;
  }else if(kind==='paperdots'){x.fillStyle=c2;for(let j=0;j<8;j++)for(let i=0;i<8;i++){x.beginPath();x.arc(i*64+(j%2?48:16),j*64+32,9,0,7);x.fill();}strength=.2;
  }else if(kind==='paperstripe'){x.fillStyle=c2;for(let i=0;i<8;i++)x.fillRect(i*64,0,20,W);strength=.2;
  }else if(kind==='paperflake'){x.strokeStyle=c2;x.lineCap='round';for(const[u,v]of[[128,128],[384,128],[0,384],[256,384],[512,384]])flake(x,u,v,58,6);strength=.2;
  }else{weave(x,W,4);weave(h,W,4);strength=1.4;}
  grain(x,W,W,kind.startsWith('paper')?3:12,r);
  return{map:texture(a,true),normalMap:normalFrom(b,strength)};
 }
 function knitHeight(h,W,n){const s=W/Math.round(W/n);for(let j=0;j<W;j+=s)for(let i=0;i<W;i+=s){for(const d of[-1,1]){h.save();h.translate(i+s/2+d*s*.22,j+s/2);h.rotate(d*.5);const g=h.createRadialGradient(0,0,1,0,0,s*.55);g.addColorStop(0,'#ffffff');g.addColorStop(1,'rgba(40,40,40,.9)');h.fillStyle=g;h.beginPath();h.ellipse(0,0,s*.22,s*.52,0,0,7);h.fill();h.restore();}}}
 function knitShade(x,W,n){const s=W/Math.round(W/n);for(let j=0;j<W;j+=s)for(let i=0;i<W;i+=s){x.fillStyle='rgba(0,0,0,.20)';x.beginPath();x.moveTo(i+s/2,j+s);x.lineTo(i,j+s*.35);x.lineTo(i,j+s*.6);x.closePath();x.fill();x.beginPath();x.moveTo(i+s/2,j+s);x.lineTo(i+s,j+s*.35);x.lineTo(i+s,j+s*.6);x.closePath();x.fill();}}
 function fabric(kind,c1,c2='#efe7d8'){const k=[kind,c1,c2].join('|');if(mats.has(k))return mats.get(k);const t=draw(kind,c1,c2),paper=kind.startsWith('paper');
  const m=new T.MeshPhysicalMaterial({name:'Boutique | '+kind,map:t.map,normalMap:t.normalMap,roughness:paper?.42:kind==='velvet'?.72:.94,metalness:0,side:T.DoubleSide});
  m.normalScale.set(.75,.75);m.envMapIntensity=.6;if(!paper){m.sheen=kind==='velvet'?.9:.25;m.sheenRoughness=.55;m.sheenColor=new T.Color(c1).lerp(new T.Color('#ffffff'),.35);}
  m.userData.metres=TILE[kind]||.3;m.userData.shared=true;mats.set(k,m);return m;}
 function plain(name,color,roughness=.8,metalness=0,more={}){const k=['plain',name,color,roughness,metalness].join('|');if(mats.has(k))return mats.get(k);const m=new T.MeshStandardMaterial({name:'Boutique | '+name,color,roughness,metalness,...more});m.userData.shared=true;m.userData.metres=1;mats.set(k,m);return m;}
 const satin=c=>{const k='satin|'+c;if(mats.has(k))return mats.get(k);const m=new T.MeshPhysicalMaterial({name:'Boutique | satin ribbon',color:c,roughness:.44,sheen:.7,sheenRoughness:.4,sheenColor:new T.Color(c).lerp(new T.Color('#fff'),.5),side:T.DoubleSide});m.userData.shared=true;mats.set(k,m);return m;};
 const petal=c=>{const k='petal|'+c;if(mats.has(k))return mats.get(k);const m=new T.MeshPhysicalMaterial({name:'Boutique | petals',color:c,roughness:.78,sheen:.4,sheenColor:new T.Color('#fff'),vertexColors:true,side:T.DoubleSide});m.userData.shared=true;mats.set(k,m);return m;};
 /* greenery cards: a fir sprig and an ivy/rose leaf spray, drawn with alpha */
 function sprigTexture(kind){if(texs.has(kind))return texs.get(kind);const W=256,c=canvas(W),x=c.getContext('2d'),r=rand(kind.length*31);x.lineCap='round';
  if(kind==='fir'){
   const twig=(ax,ay,bx,by,n,len)=>{x.strokeStyle='#5a4028';x.lineWidth=4;x.beginPath();x.moveTo(ax,ay);x.lineTo(bx,by);x.stroke();const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy),A=Math.atan2(dy,dx);
    for(let i=0;i<n;i++){const t=.04+.96*i/n,px=ax+dx*t,py=ay+dy*t;for(const d of[-1,1]){const a=A+d*(.62+r()*.42),q=len*(1.05-.45*t)*(.8+r()*.4),g=62+r()*46;x.strokeStyle=`rgb(${g*.50|0},${g|0},${g*.58|0})`;x.lineWidth=2.6;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*q,py+Math.sin(a)*q);x.stroke();}}};
   twig(128,250,128,18,54,46);twig(128,190,56,92,30,32);twig(128,190,200,92,30,32);twig(128,130,76,48,22,26);twig(128,130,180,48,22,26);
  }else{
   x.strokeStyle='#4c4a2c';x.lineWidth=4;x.beginPath();x.moveTo(128,250);x.bezierCurveTo(110,170,150,110,126,24);x.stroke();
   for(let i=0;i<17;i++){const t=i/16,py=244-t*216,px=128+Math.sin(t*5)*10,d=i%2?1:-1,l=(46-14*t)*(.85+r()*.3),a=d*(.95+r()*.35),g=78+r()*46;x.save();x.translate(px,py);x.rotate(a);x.fillStyle=`rgb(${g*.62|0},${g|0},${g*.48|0})`;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(l*.42,-l*.45,0,-l);x.quadraticCurveTo(-l*.42,-l*.45,0,0);x.fill();x.strokeStyle='rgba(225,235,190,.45)';x.lineWidth=1.4;x.beginPath();x.moveTo(0,-2);x.lineTo(0,-l*.9);x.stroke();x.restore();}
  }
  /* colour the clear pixels too, so distant mip levels do not pick up a black edge */
  const img=x.getImageData(0,0,W,W),d=img.data;for(let i=0;i<d.length;i+=4)if(d[i+3]<8){d[i]=kind==='fir'?44:62;d[i+1]=kind==='fir'?78:92;d[i+2]=kind==='fir'?50:44;}x.putImageData(img,0,0);
  const t=texture(c,true,false);texs.set(kind,t);return t;}
 function greenery(kind){const k='green|'+kind;if(mats.has(k))return mats.get(k);const m=new T.MeshStandardMaterial({name:'Boutique | '+(kind==='fir'?'fir sprigs':'leaf sprays'),map:sprigTexture(kind),alphaTest:.42,side:T.DoubleSide,roughness:.9});m.envMapIntensity=.55;m.userData.shared=true;mats.set(k,m);return m;}
 const glass=c=>{const k='bauble|'+c;if(mats.has(k))return mats.get(k);const m=new T.MeshPhysicalMaterial({name:'Boutique | glass bauble',color:c,roughness:.16,metalness:.55,clearcoat:1,clearcoatRoughness:.08});m.userData.shared=true;mats.set(k,m);return m;};
 function bulb(c='#ffb45c'){const k='bulb|'+c;if(mats.has(k))return mats.get(k);const m=new T.MeshStandardMaterial({name:'Boutique | warm bulbs',color:'#d99a4a',emissive:c,emissiveIntensity:.8,roughness:.4});m.userData.shared=true;m.userData.bulb=true;mats.set(k,m);return m;}

 /* ---- geometry ---- */
 const merge=list=>{const flat=list.map(g=>{const q=g.index?g.toNonIndexed():g;if(q!==g)g.dispose();return q;});const keep=['position','normal','uv'].concat(flat.every(g=>g.attributes.color)?['color']:[]);for(const g of flat){for(const n of Object.keys(g.attributes))if(!keep.includes(n))g.deleteAttribute(n);g.morphAttributes={};}const out=mergeGeometries(flat,false);flat.forEach(g=>g.dispose());return out;};
 const xf=(g,p=[0,0,0],r=[0,0,0],s=1)=>{g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),Array.isArray(s)?new T.Vector3(...s):new T.Vector3(s,s,s)));return g;};
 /* a rose of radius 1: three rings of cupped petals round a tight bud, darker at the heart */
 function rose(detail=1){const list=[],ring=(n,r,h,tilt,w,dark)=>{for(let i=0;i<n;i++){const g=new T.PlaneGeometry(1,1,detail>1?4:2,detail>1?4:2),p=g.attributes.position,col=new Float32Array(p.count*3);for(let k=0;k<p.count;k++){const u=p.getX(k),v=p.getY(k)+.5,q=u*2,W=w*(.55+.75*Math.sin(Math.min(1,v*1.1)*Math.PI*.62)),z=.30*q*q*w*.8-.16*v*v+(v>.75?(v-.75)*.42*tilt:0);p.setXYZ(k,u*W,v*h,-z);const s=dark+(1-dark)*(.25+.75*v);col[k*3]=col[k*3+1]=col[k*3+2]=s;}g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();
    const a=i/n*Math.PI*2+r*7;xf(g,[0,0,0],[tilt*.85,0,0]);g.translate(0,0,r);xf(g,[0,0,0],[0,a,0]);list.push(g);}};
  ring(3,.10,.62,-.02,.52,.45);ring(4,.20,.66,.22,.68,.62);ring(5,.30,.62,.62,.80,.78);ring(5,.34,.60,1.05,.86,.92);return merge(list);}
 /* daisy of radius 1: petals only; the eye is a separate little dome */
 function daisy(n=11){const list=[];for(let i=0;i<n;i++){const g=new T.PlaneGeometry(.30,.80,1,2),p=g.attributes.position,col=new Float32Array(p.count*3).fill(1);for(let k=0;k<p.count;k++){const v=(p.getY(k)+.4)/.8;p.setXYZ(k,p.getX(k)*(.6+.7*Math.sin(v*2.4)),.10*Math.sin(v*2.6),p.getY(k)+.58);}g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();xf(g,[0,0,0],[0,i/n*Math.PI*2+(i%2)*.05,0]);list.push(g);}return merge(list);}
 /* a tied bow facing +z, about 1 wide: two loops standing out of the knot and two hanging tails */
 function bow({tails=.9,width=.26,loops=.5}={}){const list=[],strip=(pts,side,w)=>{const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n=16,pos=[],uv=[],ix=[];for(let i=0;i<=n;i++){const t=i/n,p=c.getPoint(t),k=w(t)/2;for(const e of[-1,1])pos.push(p.x+side[0]*k*e,p.y+side[1]*k*e,p.z+side[2]*k*e);uv.push(t,0,t,1);if(i<n){const o=i*2;ix.push(o,o+1,o+2,o+1,o+3,o+2);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;};
  for(const s of[-1,1]){list.push(strip([[0,0,.03],[s*loops*.42,.05,.19],[s*loops*.92,.10,.17],[s*loops,.09,.03],[s*loops*.70,.05,-.03],[0,0,.0]],[s*-.22,.97,0],t=>width*(.42+.95*Math.sin(Math.PI*Math.min(1,t*.98+.01)))));
   if(tails)list.push(strip([[s*.02,-.01,.05],[s*.09,-tails*.33,.10],[s*.15,-tails*.66,.05],[s*.25,-tails,.08]],[.95,s*.20,s*.12],t=>width*(.40+.52*t)));}
  const knot=new T.SphereGeometry(1,12,9);knot.scale(.085,width*.36,.075);knot.translate(0,0,.05);list.push(knot);return merge(list);}
 /* three-strand plait along a curve; r is the whole plait's radius, twists per metre */
 function plait(points,r=.02,turns=16,taper=.45,seg=8){const c=points.getPointAt?points:new T.CatmullRomCurve3(points),L=c.getLength(),n=Math.max(18,Math.round(L*turns*8)),list=[],up=new T.Vector3(1,0,0);
  for(let k=0;k<3;k++){const ph=k*Math.PI*2/3,pts=[];for(let i=0;i<=n;i++){const t=i/n,p=c.getPointAt(t),d=c.getTangentAt(t),a=new T.Vector3().crossVectors(d,up);if(a.lengthSq()<1e-6)a.set(0,0,1);a.normalize();const b=new T.Vector3().crossVectors(d,a).normalize(),w=t*L*turns*Math.PI*2/2+ph,R=r*(1-taper*t);pts.push(p.addScaledVector(a,Math.sin(w)*R*.78).addScaledVector(b,Math.sin(w*2)*R*.42));}
   const curve=new T.CatmullRomCurve3(pts),g=new T.TubeGeometry(curve,n,r*.56,seg,false),P=g.attributes.position,N=g.attributes.normal;for(let i=0;i<=n;i++){const k2=1-taper*(i/n),q=curve.getPointAt(i/n);for(let j=0;j<=seg;j++){const o=i*(seg+1)+j;P.setXYZ(o,q.x+(P.getX(o)-q.x)*k2,q.y+(P.getY(o)-q.y)*k2,q.z+(P.getZ(o)-q.z)*k2);}}void N;g.computeVertexNormals();list.push(g);}
  return merge(list);}
 /* crossed greenery cards along a curve: a garland */
 function garland(points,{size=.16,step=.05,seed=3,drop=0,closed=false}={}){const c=points.getPointAt?points:new T.CatmullRomCurve3(points,closed),L=c.getLength(),n=Math.max(4,Math.round(L/step)),r=rand(seed),list=[];
  for(let i=0;i<n;i++){const p=c.getPointAt((i+.5)/n),d=c.getTangentAt((i+.5)/n),s=size*(.8+r()*.45),g=new T.PlaneGeometry(s*.86,s);g.translate(0,s*.30,0);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().multiplyScalar(i%2?1:-1)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),r()*6.28)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.55+r()*.5));g.applyQuaternion(q);g.translate(p.x,p.y-drop*r(),p.z);list.push(g);}
  return merge(list);}
 const sag=(a,b,drop,n=9)=>{const out=[];for(let i=0;i<n;i++){const t=i/(n-1);out.push(new T.Vector3(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-drop*4*t*(1-t),a[2]+(b[2]-a[2])*t));}return new T.CatmullRomCurve3(out);};
 /* leaf cards lit as one soft mass: the normal is not turned round on the back of a card */
 function volume(m){const o=m.clone();o.name=m.name+' | canopy';o.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'));};o.customProgramCacheKey=()=>'boutique-canopy-1';return o;}
 /* bake a finished model down to one mesh per material; anything under a group marked keep stays apart */
 function compact(root){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),by=new Map(),drop=[];const walk=o=>{if(o.userData.keep)return;for(const c of[...o.children])walk(c);if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.visible||Array.isArray(o.material)||o.userData.builderBillboard||o.children.length)return;const g=o.geometry,k=o.material.uuid+'|'+(o.castShadow?1:0)+(g.attributes.color?'c':'')+(o.renderOrder||0);if(!by.has(k))by.set(k,[]);by.get(k).push(o);};walk(root);
  for(const list of by.values()){if(list.length<2)continue;const parts=list.map(o=>{const src=o.geometry,g=new T.BufferGeometry(),n=src.attributes.position.count;for(const name of['position','normal','uv','color']){const a=src.attributes[name];if(!a)continue;const w=name==='uv'?2:3,d=new Float32Array(n*w);for(let i=0;i<n;i++)for(let c=0;c<w;c++)d[i*w+c]=c===0?a.getX(i):c===1?a.getY(i):a.getZ(i);g.setAttribute(name,new T.BufferAttribute(d,w));}if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));if(!g.attributes.normal)g.computeVertexNormals();g.setIndex(src.index?Array.from(src.index.array):Array.from({length:n},(_,i)=>i));const M=inv.clone().multiply(o.matrixWorld);g.applyMatrix4(M);if(M.determinant()<0){const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t;}}return g;}),g=mergeGeometries(parts,false);if(!g)continue;const a=list[0],m=new T.Mesh(g,a.material);m.name=a.name||a.material.name;m.castShadow=a.castShadow;m.receiveShadow=a.receiveShadow;m.renderOrder=a.renderOrder;root.add(m);drop.push(...list);}
  for(const o of drop)o.removeFromParent();return root;}
 return{T,rand,volume,compact,canvas,texture,normalFrom,fabric,plain,satin,petal,greenery,glass,bulb,sprigTexture,merge,xf,rose,daisy,bow,plait,garland,sag,shade,alpha,star,flake,TILE};
}
