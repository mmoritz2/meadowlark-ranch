/* Where a horse has been brushed: a coarse map over each of his sides, in his resting place (metres, +z his nose, +x his
   left). The coat (horse-coat-surface.js) and the hide of the dragon horses (dragon-horse-skin.js) read it point by point:
   the brush raises the dust, and where it went the hair lies flat and shines. No picture, only numbers in the shader. */
export const NZ=16,NY=12,Z0=-1.0,Z1=1.2,Y0=.45,Y1=2.1;
const SIDE=NZ*NY,DZ=(Z1-Z0)/(NZ-1),DY=(Y1-Y0)/(NY-1),f=x=>x.toFixed(6);
/** csLook: how much dust lies on what was not brushed, how much what was brushed shines. */
export const SHINE_PARS=`uniform vec2 csLook;varying float csShine;\n`;
export const SHINE_VERTEX_PARS=`uniform vec4 csMap[${SIDE*2/4}];\n${SHINE_PARS}float csAt(int i){return csMap[i>>2][i&3];}
float csOn(int l,vec2 k){return mix(mix(csAt(l),csAt(l+${NY}),k.x),mix(csAt(l+1),csAt(l+${NY+1}),k.x),k.y);}\n`;
/** at: the resting place in metres, as GLSL */
export const shineVertex=at=>`csShine=0.0;if(csLook.x+csLook.y>.001){vec3 a=${at};vec2 g=clamp((a.zy-vec2(${f(Z0)},${f(Y0)}))/vec2(${f(DZ)},${f(DY)}),vec2(0.0),vec2(${f(NZ-1.001)},${f(NY-1.001)}));ivec2 c=ivec2(g);vec2 k=fract(g);int l=c.x*${NY}+c.y;csShine=mix(csOn(l+${SIDE},k),csOn(l,k),smoothstep(-.05,.05,a.x));}`;
const NONE=new Float32Array(SIDE*2);
export const shineUniforms=T=>({csMap:{value:NONE},csLook:{value:new T.Vector2(0,0)}});

const cell=(side,i,j)=>(side>0?0:SIDE)+i*NY+j;
/** A map of its own for one horse. */
export function createShine(){
 const map=new Float32Array(SIDE*2);
 return {map,
  /** how well a place is brushed, 0..1 */
  at(side,z,y){const a=Math.max(0,Math.min(NZ-1.001,(z-Z0)/DZ)),b=Math.max(0,Math.min(NY-1.001,(y-Y0)/DY)),i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,q=(k,l)=>map[cell(side,k,l)];return (q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v;},
  /** the brush goes over a place: much where it is, less beside it */
  rub(side,z,y,much,r=.17){const i0=Math.max(0,Math.ceil((z-r-Z0)/DZ)),i1=Math.min(NZ-1,Math.floor((z+r-Z0)/DZ)),j0=Math.max(0,Math.ceil((y-r-Y0)/DY)),j1=Math.min(NY-1,Math.floor((y+r-Y0)/DY));let done=0;
   for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const d=Math.hypot(Z0+i*DZ-z,Y0+j*DY-y)/r;if(d>=1)continue;const c=cell(side,i,j),k=(1-d*d),was=map[c];map[c]=Math.min(1,was+much*k*k);done+=map[c]-was;}
   return done;},
  /** everything that is not on the way of a brush (his legs, what lies under a wing) follows slowly */
  rest(side,want,k,keep){for(let i=0;i<NZ;i++)for(let j=0;j<NY;j++){const c=cell(side,i,j);if(!keep(Z0+i*DZ,Y0+j*DY)&&map[c]<want)map[c]+=(want-map[c])*k;}},
  fill(v=1){map.fill(v);},
 };
}
