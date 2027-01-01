/* Printed and woven cloth for the pads and wraps somebody makes at Bo's bench, and the horse's name in thread.
 * print(kind) gives a function: metres across, metres along → how much of the second colour lies there (0..1) and how much of
 * the pale thread (0..1). Worked out pixel by pixel, in steps, so that nothing stops while somebody rides. */
const sat=v=>v<0?0:v>1?1:v,wrap=(v,n)=>v-Math.floor(v/n)*n,mid=(v,n)=>wrap(v,n)-n/2;
const soft=(d,e=.0012)=>sat(.5-d/e);                                        // d: distance outside of the shape, metres
/* cells of a print: every second row moved by half, every motif turned a little in its own way */
let round=0;                                                               // so many motifs all the way round (legwear: the last one meets the first)
const cell=(x,y,w,h)=>{const r=Math.floor(y/h),o=(r&1)*w/2,c=Math.floor((x+o)/w),k=round?wrap(c,round):c;return {x:x+o-(c+.5)*w,y:y-(r+.5)*h,turn:(wrap(k*7+r*13,5)-2)*.13};};
const spin=(p,a)=>{const s=Math.sin(a),c=Math.cos(a);return [p.x*c-p.y*s,p.x*s+p.y*c];};
const star=(x,y,r)=>{const a=Math.atan2(x,y),k=Math.PI/5,b=Math.abs(wrap(a+k,2*k)-k),d=Math.hypot(x,y),px=d*Math.cos(b),py=d*Math.sin(b),q=r*.44,ex=q*Math.cos(k)-r,ey=q*Math.sin(k),l=Math.hypot(ex,ey);return ((px-r)*ey-py*ex)/l*Math.sign(ey);};
const heart=(x,y,r)=>{const k=r*1.75;x=Math.abs(x)/k;y=y/k+.56;if(x+y>1)return (Math.hypot(x-.25,y-.75)-.35355)*k;const m=.5*Math.max(x+y,0);return Math.min(Math.hypot(x,y-1),Math.hypot(x-m,y-m))*Math.sign(x-y)*k;};
export const PRINTS={
 stripe:(x,y)=>{const a=Math.abs(mid(y,.052));return [soft(a-.011),soft(Math.abs(a-.0175)-.0011)];},
 plaid:(x,y)=>{const S=.084,a=Math.abs(mid(x,S)),b=Math.abs(mid(y,S)),twill=.5+.5*Math.sin((x+y)*1900);const wide=(soft(a-.014)+soft(b-.014))*.46,fine=(soft(Math.abs(a-.0215)-.0016)+soft(Math.abs(b-.0215)-.0016))*.42,pale=Math.max(soft(Math.abs(a-.035)-.0011),soft(Math.abs(b-.035)-.0011));return [sat(wide+fine)*(.84+.16*twill),pale*.72];},
 check:(x,y)=>{const S=.030,a=mid(x,S*2)>0,b=mid(y,S*2)>0;return [a&&b?1:a||b?.50+.06*Math.sin((a?x:y)*2600):0,0];},
 dots:(x,y)=>{const p=cell(x,y,.046,.040);return [soft(Math.hypot(p.x,p.y)-.0095),0];},
 stars:(x,y)=>{const p=cell(x,y,.080,.066),[u,v]=spin(p,p.turn),q=cell(x+.04,y+.0,.080,.066);return [soft(star(u,v,.0185)),soft(Math.hypot(q.x,q.y)-.0021)];},
 hearts:(x,y)=>{const p=cell(x,y,.072,.062),[u,v]=spin(p,p.turn),q=cell(x+.036,y,.072,.062);return [soft(heart(u,-v,.0160)),soft(Math.hypot(q.x,q.y)-.0019)];},
 daisies:(x,y)=>{const p=cell(x,y,.084,.072),[u,v]=spin(p,p.turn*3),d=Math.hypot(u,v),a=Math.atan2(u,v),petal=d-.0215*(.60+.40*Math.pow(Math.abs(Math.cos(a*4)),.7));return [soft(d-.0058),soft(petal)*(1-soft(d-.0066))];},
 /* the bands of an old trading blanket: broad, narrow, and a row of stepped diamonds */
 blanket:(x,y)=>{const S=.244,b=Math.abs(mid(y,S)),u=Math.abs(mid(x,.072)),step=Math.floor(u/.0072)*.0072,dia=soft(b+step*.95-.034),inner=soft(b+step*.95-.0145);return [sat(Math.max(dia-inner,soft(Math.abs(b-.056)-.0065),soft(Math.abs(b-.101)-.012))),sat(Math.max(inner,soft(Math.abs(b-.069)-.0018),soft(Math.abs(b-.0435)-.0018)))];},
 shoes:(x,y)=>{const p=cell(x,y,.084,.074),[u,v]=spin(p,p.turn),d=Math.hypot(u,v*.92),ring=Math.abs(d-.0165)-.0042,open=v<-.0135&&Math.abs(u)<.0105?.01:-1,a=Math.atan2(u,v),nail=Math.abs(d-.0165)<.0016&&Math.abs(Math.sin(a*4))>.93;return [soft(Math.max(ring,open))*(nail?.25:1),0];}
};
/** how wide one motif is, metres */
export const WIDE={stripe:.05,plaid:.084,check:.060,dots:.046,stars:.080,hearts:.072,daisies:.084,blanket:.072,shoes:.084};
/** colour bytes of a whole cloth, the lowest row first; around: it closes in a ring of so many motifs. size: [across, along] in pixels, metres: the same in metres. Returns steps. */
export function* dye({kind,size,metres,base,second,thread,out,rows=12,around=0}){
 const f=PRINTS[kind];if(!f)return out;const [w,h]=size,[mx,my]=metres;
 for(let j=0;j<h;j++){const y=(h-j-.5)/h*my;round=around;for(let i=0;i<w;i++){const o=(j*w+i)*4,x=((i+.5)/w-(around?0:.5))*mx,[a,b]=f(x,y),lit=out[o+3]/255;
   for(let k=0;k<3;k++){const c=base[k]+(second[k]-base[k])*a,d=c+(thread[k]-c)*b;out[o+k]=Math.max(0,Math.min(255,d*lit*255));}out[o+3]=255;}
  if(j%rows===rows-1)yield;}
 return out;
}
/** The name in satin stitch: colour with see-through ground, and its height. Long names become smaller, never cut. */
export function sewnName(THREE,words,{thread='#f0e6cc',edge='#3a2a1c',make=()=>document.createElement('canvas')}={}){
 const W=1024,H=224,put=(draw)=>{const c=make();c.width=W;c.height=H;const g=c.getContext('2d');draw(g);return c;},text=String(words||'').trim().slice(0,24);if(!text)return null;
 let px=168;const font=()=>'700 '+px+'px "Fredoka","Baloo 2","Nunito",ui-rounded,system-ui,sans-serif',fit=g=>{for(;px>48;px-=6){g.font=font();if(g.measureText(text).width<=W-84)break;}g.font=font();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';};
 const colour=put(g=>{fit(g);g.lineWidth=20;g.strokeStyle=edge;g.strokeText(text,W/2,H/2+6);g.fillStyle=thread;g.fillText(text,W/2,H/2+6);
  g.globalCompositeOperation='source-atop';g.lineWidth=2;for(let i=-H;i<W+H;i+=5){g.strokeStyle=i%10?'rgba(60,40,20,.20)':'rgba(255,255,255,.22)';g.beginPath();g.moveTo(i,H);g.lineTo(i+H*.42,0);g.stroke();}});
 const height=put(g=>{fit(g);g.fillStyle='#000';g.fillRect(0,0,W,H);g.lineWidth=20;g.strokeStyle='#555';g.strokeText(text,W/2,H/2+6);for(const [l,c]of[[10,'#8a8a8a'],[0,'#c8c8c8']]){g.lineWidth=l||1;g.strokeStyle=g.fillStyle=c;if(l)g.strokeText(text,W/2,H/2+6);g.fillText(text,W/2,H/2+6);}});
 const tex=(c,srgb)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t;};
 return {map:tex(colour,true),bumpMap:tex(height,false),aspect:W/H};
}
