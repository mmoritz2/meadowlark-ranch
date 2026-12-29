/* The carvings of the Shadow Clock, as lines: the same drawing is cut into the slab, printed on the card and shown in the book.
   A box of 100 x 100; every line is [path, width]. */
const n=v=>+v.toFixed(1);
const ring=()=>{const out=[];for(let k=0;k<9;k++){const a=k/9*Math.PI*2+.10,x=42+Math.cos(a)*32,y=59+Math.sin(a)*15,h=12+(k*2%5)*1.3+Math.sin(a)*2,w=3+Math.sin(a)*.5;out.push(['M'+n(x-w)+' '+n(y)+'L'+n(x-w*.8)+' '+n(y-h)+'Q'+n(x)+' '+n(y-h-3)+' '+n(x+w*.8)+' '+n(y-h)+'L'+n(x+w)+' '+n(y)+'Z',1.5]);}return out;};
const pine=(x,y,h)=>['M'+x+' '+y+'V'+n(y-h)+'M'+n(x-h*.27)+' '+n(y-h*.12)+'L'+x+' '+n(y-h*.45)+'L'+n(x+h*.27)+' '+n(y-h*.12)+'M'+n(x-h*.21)+' '+n(y-h*.4)+'L'+x+' '+n(y-h*.72)+'L'+n(x+h*.21)+' '+n(y-h*.4)+'M'+n(x-h*.14)+' '+n(y-h*.68)+'L'+x+' '+n(y-h)+'L'+n(x+h*.14)+' '+n(y-h*.68),1.8];
const rays=(x,y,a,b,k,from=0,to=Math.PI*2)=>{let d='';for(let i=0;i<k;i++){const t=from+(to-from)*(i+.5)/k;d+='M'+n(x+Math.cos(t)*a)+' '+n(y+Math.sin(t)*a)+'L'+n(x+Math.cos(t)*b)+' '+n(y+Math.sin(t)*b);}return d;};
const circle=(x,y,r)=>'M'+n(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+n(r*2)+' 0a'+r+' '+r+' 0 1 0 '+n(-r*2)+' 0Z';
export const PICTURES=Object.freeze({
 sun:[[circle(50,50,13),2.4],[rays(50,50,19,31,16),2],[circle(50,50,4),1.6]],
 west:[['M37 63L39 22Q40 12 47.5 11Q56 12 57 22L59 61',2.2],[circle(48,23.5,4),2],['M51.500 25.500L88 75M46 27L75 74',1.3],['M74 76a8 2.4 0 1 0 16 0a8 2.4 0 1 0-16 0Z',1.5],['M5 74Q30 56 52 61Q66 65 74 74.500M90 77H96',1.9],['M24 71l2-4l2 3.500M64 71l1.500-4l2.500 5',1.3],[circle(19,34,7),1.8],[rays(19,34,9.5,14,10),1.4]],
 tower:[['M31 25Q50 14 69 25V44Q50 51 31 44Z',2.2],['M31 25Q50 33 69 25M31 35Q50 42.500 69 35M50 14V18',1.5],['M34 46L27 83M66 46L73 83M44 48.500L42 83M56 48.500L58 83',2],['M32 57H68M29.500 70H70.500M32 57L70.500 70M68 57L29.500 70',1.3],['M16 83H84',1.8],['M50 55Q46 61 50 63Q54 61 50 55Z',1.4]],
 ring:[...ring(),['M79 88L80 38Q81 30 86 30Q91 31 91.500 38L93 88Z',2.1],[circle(86,40,2.2),1.5],['M8 80Q42 92 78 88',1.6]],
 arch:[['M12 80L15 42Q22 17 50 16Q80 16 86 42L90 80H70L67 55Q61 38 48 40Q37 43 36 60L35 80Z',2.2],['M20 48L30 45M24 31L36 36M52 22L50 33M71 27L64 37M81 47L69 50M17 64L33 62M71 66L88 64',1.3],['M6 80H94',1.8],['M52 80Q50 70 45 67M52 80Q53 68 58 65M52 80V63',1.5]],
 snow:[pine(22,78,44),pine(40,82,34),pine(82,80,40),['M57 80L60 44H68L71 80M58.500 64H69.500M60 44L69.500 64M68 44L58.500 64',1.6],['M56 44H72V34H56ZM54 34L64 26L74 34',1.8],['M10 82Q50 76 92 82',1.6],[rays(47,20,0,8,6),1.5],[circle(74,14,.9)+circle(24,20,.9)+circle(60,10,.9)+circle(88,28,.9),1.3]],
 home:[['M16 58a34 12 0 1 0 68 0a34 12 0 1 0-68 0Z',2.2],['M16 58V65a34 12 0 0 0 68 0V58M24 70V80M76 70V80M24 80Q50 92 76 80',1.9],['M46.500 57L48.500 22H51.500L53.500 57',2],[circle(50,28,1.5),1],[circle(28,59,2.6)+circle(35,64,2.6)+circle(46,66.500,2.6)+circle(58,66,2.6)+circle(70,62,2.6),1.5],['M53 57L69 61.500',1.4]]
});
/** the signs of the hours, in a box of 24 */
export const SIGNS=Object.freeze({
 dew:['M12 3Q5 12.500 7.200 16.800Q9 20 12 20Q15 20 16.800 16.800Q19 12.500 12 3Z','M9.800 15.500Q10.400 17.400 12.200 17.600'],
 bees:['M12 9.500a3.400 5.200 0 1 0 .01 0Z','M8.900 13.200H15.100M8.700 16.200H15.300','M11 9.800Q5 2.500 3.800 7.200Q3.600 10.500 9.200 12M13 9.800Q19 2.500 20.200 7.200Q20.400 10.500 14.800 12','M11 7.200L9.800 4.800M13 7.200L14.200 4.800'],
 short:['M12 7.400a4.600 4.600 0 1 0 .01 0Z','M12 2V4.600M12 19.400V22M2 12H4.600M19.400 12H22M4.900 4.900L6.800 6.800M17.200 17.200L19.100 19.100M19.100 4.900L17.200 6.800M6.800 17.200L4.900 19.100'],
 grass:['M12 21Q11.500 11 12.500 3','M10 21Q8.500 13 4.500 8','M14 21Q15.500 13 19.500 7','M8 21Q6.500 17 3 15M16 21Q17.500 17 21 14.500'],
 gold:['M3 17H21','M6 17a6 6 0 0 1 12 0','M12 4V7.600M4.600 8.600L7.200 11M19.400 8.600L16.800 11','M7 20.500H17']
});
export const svgOf=(id,cls='')=>'<svg viewBox="0 0 100 100" class="'+cls+'" aria-hidden="true">'+(PICTURES[id]||[]).map(([d,w])=>'<path d="'+d+'" stroke-width="'+w+'"/>').join('')+'</svg>';
export const signOf=(id,cls='')=>'<svg viewBox="0 0 24 24" class="'+cls+'" aria-hidden="true">'+(SIGNS[id]||[]).map(d=>'<path d="'+d+'"/>').join('')+'</svg>';

/* ---- cut into stone ---- */
/** A picture of heights (white = deep) becomes: red and green the lean of the surface, blue the depth, alpha what may shine. */
export function carve(px,size,{deep=5}={}){
 const at=(x,y)=>px[(((y+size)%size)*size+(x+size)%size)*4],out=new Uint8ClampedArray(size*size*4);
 for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++,i+=4){
  const dx=(at(x+1,y)-at(x-1,y))/510*deep,dy=(at(x,y+1)-at(x,y-1))/510*deep,l=Math.hypot(dx,dy,1);
  out[i]=128+dx/l*127;out[i+1]=128+dy/l*127;out[i+2]=at(x,y);out[i+3]=255;}
 return out;}
/** draws lines as grooves with soft walls into a canvas: black = whole stone, white = the floor of the groove */
export function grooves(c,size,draw){
 c.fillStyle='#000';c.fillRect(0,0,size,size);c.lineCap=c.lineJoin='round';c.globalCompositeOperation='lighten';
 for(const [k,shade]of[[1.9,40],[1.45,105],[1.05,180],[.72,238]]){c.strokeStyle='rgb('+shade+','+shade+','+shade+')';draw(c,k);}
 c.globalCompositeOperation='source-over';}
