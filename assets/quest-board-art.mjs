// Original notice sheet for the quest board: planed boards, pinned papers with
// handwritten-looking lines, a hoofprint, a ribbon and a small trail map.
function sheet(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=600;const c=canvas.getContext('2d');
 let seed=20261221;const r=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 for(let k=0;k<5;k++){const y=k*120,t=118+k%3*7;c.fillStyle=`rgb(${t+14},${t-16},${t-52})`;c.fillRect(0,y,1024,120);
  for(let i=0;i<46;i++){c.strokeStyle=`rgba(${r()<.5?'52,33,18':'196,154,104'},${.05+r()*.11})`;c.lineWidth=.6+r()*2;const yy=y+r()*120;c.beginPath();c.moveTo(0,yy);c.bezierCurveTo(300,yy+r()*8-4,700,yy+r()*8-4,1024,yy+r()*6-3);c.stroke();}
  c.fillStyle='rgba(28,17,9,.62)';c.fillRect(0,y+116,1024,4);}
 const paper=(x,y,w,h,turn,tint,draw)=>{c.save();c.translate(x,y);c.rotate(turn);c.shadowColor='rgba(20,12,6,.55)';c.shadowBlur=12;c.shadowOffsetX=4;c.shadowOffsetY=7;c.fillStyle=tint;c.fillRect(-w/2,-h/2,w,h);c.shadowColor='transparent';
  for(let i=0;i<60;i++){c.fillStyle=`rgba(120,92,52,${r()*.05})`;c.fillRect(-w/2+r()*w,-h/2+r()*h,r()*40,r()*14);}
  draw(w,h);c.fillStyle='#8f2f25';c.beginPath();c.arc(0,-h/2+16,8,0,7);c.fill();c.fillStyle='rgba(255,220,200,.7)';c.beginPath();c.arc(-2,-h/2+13,2.4,0,7);c.fill();c.restore();};
 const lines=(x,y,w,n,gap)=>{c.strokeStyle='rgba(58,44,32,.78)';c.lineWidth=2.6;for(let i=0;i<n;i++){let px=x;const end=x+w*(i===n-1?.55:.88+r()*.12);while(px<end){const l=12+r()*34;c.beginPath();c.moveTo(px,y+i*gap);for(let q=px;q<Math.min(end,px+l);q+=5)c.lineTo(q,y+i*gap+(r()-.5)*4.5);c.stroke();px+=l+9;}}};
 const title=(text,y,size,color='#3b2618')=>{c.fillStyle=color;c.font=`700 ${size}px Georgia, serif`;c.textAlign='center';c.fillText(text,0,y);};
 paper(512,86,430,116,-.008,'#efe3c4',()=>title('QUESTS',34,74));
 paper(176,338,262,372,-.045,'#f2ead4',(w,h)=>{title('LOST SHOE',-h/2+74,31);c.strokeStyle='#544a42';c.lineWidth=17;c.lineCap='round';c.beginPath();c.arc(0,-8,50,Math.PI*.82,Math.PI*2.18);c.stroke();c.fillStyle='#d8cdb4';for(let k=0;k<7;k++){const a=Math.PI*(.92+k*.193);c.fillRect(Math.cos(a)*50-3,-8+Math.sin(a)*50-3,6,6);}lines(-98,88,196,4,24);});
 paper(474,364,250,330,.03,'#e6efe2',(w,h)=>{title('TRAIL RIDE',-h/2+70,30,'#2d452f');c.strokeStyle='#6e8b5c';c.lineWidth=5;c.beginPath();c.moveTo(-90,70);c.bezierCurveTo(-60,-30,0,60,30,-20);c.bezierCurveTo(50,-70,80,-40,92,-62);c.setLineDash([15,11]);c.stroke();c.setLineDash([]);c.strokeStyle='#5f91a8';c.lineWidth=9;c.beginPath();c.moveTo(-100,8);c.quadraticCurveTo(-10,34,102,18);c.stroke();c.fillStyle='#a9472f';c.beginPath();c.moveTo(92,-62);c.lineTo(92,-96);c.lineTo(66,-85);c.lineTo(92,-74);c.fill();lines(-94,104,188,2,22);});
 paper(728,318,216,262,-.024,'#f4e2d2',(w,h)=>{c.fillStyle='#31557a';c.beginPath();c.arc(0,-24,46,0,7);c.fill();c.fillStyle='#f4e8d0';c.font='700 44px Georgia, serif';c.textAlign='center';c.fillText('1st',0,-8);c.fillStyle='#31557a';for(const s of[-1,1]){c.beginPath();c.moveTo(s*8,18);c.lineTo(s*34,74);c.lineTo(s*20,68);c.lineTo(s*8,80);c.fill();}lines(-80,100,160,1,20);});
 paper(904,382,178,300,.05,'#efe6c9',(w,h)=>{title('HELP',-h/2+68,30);title('WANTED',-h/2+102,27);lines(-66,-10,132,6,24);});
 return canvas;
}
export function dressQuestBoard(T,group,anisotropy=4){
 const ambient=Math.random;let id=.417;Math.random=()=>(id=(id+.6180339887)%1);
 try{
  const texture=new T.CanvasTexture(sheet());texture.userData.paintedOnce=true;texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=anisotropy;
  const material=new T.MeshStandardMaterial({name:'Quest board notices',map:texture,roughness:.9});
  const mesh=new T.Mesh(new T.PlaneGeometry(1.64,.94),material);mesh.name='Quest board notices';mesh.position.set(0,1.6,.056);mesh.receiveShadow=true;group.add(mesh);
  const back=mesh.clone();back.rotation.y=Math.PI;back.position.z=-.056;group.add(back);return mesh;
 }finally{Math.random=ambient;}
}
