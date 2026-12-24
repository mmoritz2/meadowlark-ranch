// A speed pad: a whirl of wind that glows over the grass, with a golden horseshoe in its middle.
// It lies on the ground as the ground is, turns by itself, bursts when a horse runs over it and
// shows with its ring how far it is ready again. One draw call, no pictures to load.
export const PAD_RADIUS=1.5,PAD_REST=4;
const VERTEX=`
attribute vec2 part;   // 0 the ground, 1 the veil of light around it; how high up in the veil
varying vec2 vAt;
varying vec2 vPart;
varying float vSeen;
void main(){
 vAt=position.xz/${PAD_RADIUS.toFixed(2)};vPart=part;
 vSeen=1.-smoothstep(70.,95.,distance(cameraPosition,modelMatrix[3].xyz));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const FRAGMENT=`
uniform float clock,charge,burst;
varying vec2 vAt;
varying vec2 vPart;
varying float vSeen;
const float TURN=6.2831853;
float lot(float n){return fract(sin(n*91.7)*4375.85);}
// Arms of wind that run inwards in a spiral: thin lines, each with bright gusts travelling along it.
vec2 wind(float r,float turn,float arms,float wound,float thick,float pace,float thin){
 float at=turn*arms+wound*log2(max(r,.03))+clock*pace,arm=mod(floor(at),arms),f=fract(at)-.5;
 float across=abs(f)/length(vec2(arms/TURN,wound*1.4427))*r;                       // how far from the line, on the ground
 float wide=thick*(.55+.9*lot(arm+arms))*smoothstep(.0,.55,r),soft=wide+thin*.6;
 float gust=fract(lot(arm+arms*3.)+r*1.15+clock*(.42+.25*lot(arm+5.)));
 float s=exp(-across*across/(soft*soft))*(wide/soft)*(.10+.90*gust*gust*smoothstep(1.,.86,gust));
 return vec2(s,s*s);
}
float streak(float at){float p=fract(at);return p*p*p*smoothstep(1.,.955,p);}
float shoe(vec2 p){
 p.y*=.86;float a=abs(atan(p.x,p.y)),r=length(p),wide=.066-.012*smoothstep(1.2,2.4,a);
 vec2 end=.285*vec2(sin(2.42),cos(2.42));
 return a<2.42?abs(r-.285)-wide:length(vec2(abs(p.x),p.y)-end)-wide;
}
void main(){
 float r=length(vAt),turn=atan(vAt.y,vAt.x)/TURN,awake=mix(.16,1.,charge*charge);
 vec3 air=vec3(.10,.46,1.),pale=vec3(.66,.88,1.),gold=vec3(1.,.62,.14);
 vec3 light=vec3(0.);float cover=0.;
 if(vPart.x<.5){
  float thin=max(fwidth(r),.002);
  float open=smoothstep(.97,.80,r)*smoothstep(.30,.50,r);
  vec2 blow=(wind(r,turn,7.,1.9,.021,.55,thin)+wind(r,turn,5.,1.3,.034,.34,thin)*.75)*open;
  light+=air*blow.x*1.25+pale*blow.y*.95;cover+=blow.x*.88;
  // The ring: a fine line that fills up again while the pad rests.
  float full=smoothstep(charge+.004,charge-.004,fract(turn+.25))+step(.999,charge);
  float ring=exp(-pow((r-.945)/(.011+thin*.7),2.)),halo=exp(-pow((r-.945)/.075,2.));
  light+=(pale*ring*.62+air*halo*.26)*mix(.14,1.,min(full,1.));cover+=(ring*.62+halo*.24)*mix(.14,1.,min(full,1.));
  // A breath of blue over the grass, so that the whirl reads on bright ground too.
  float bed=smoothstep(1.,.35,r);light+=air*bed*.09*awake;cover+=bed*.30*awake;
  // The horseshoe, with nail holes and a glint that wanders over it.
  float d=shoe(vAt),edge=max(fwidth(d),.002),body=smoothstep(edge,-edge,d),glow=exp(-max(d,0.)*24.);
  float holes=0.;for(int i=0;i<3;i++){float a=.62+.52*float(i);vec2 h=.285*vec2(sin(a),cos(a)/.86);holes+=smoothstep(.019,.013,length(vec2(abs(vAt.x),vAt.y)-h));}
  float glint=pow(.5+.5*cos(TURN*turn-clock*1.5),18.);
  float rim=smoothstep(-.030,-.004,d)*body;
  body*=1.-holes*.85;
  vec3 metal=mix(gold*.52,vec3(1.,.80,.36),rim)+vec3(1.,.93,.72)*glint*.6;
  light*=1.-glow*.75;light=mix(light,metal*mix(.35,1.,awake),body*.96);cover=mix(max(cover,glow*.42*awake),.96,body);
  light+=gold*glow*(1.-body)*.10*awake;
  // The burst runs outwards from the middle.
  float wave=1.15-burst*burst*1.15,front=exp(-pow((r-wave)/.10,2.))*burst;
  light+=mix(air,pale,.5)*front*.95+air*burst*burst*.25*bed;cover+=front*.55;
  float hem=1.-smoothstep(.985,1.,r);light*=hem;cover*=hem;
 }else{
  float h=vPart.y,foot=pow(1.-h,2.4),column=turn*34.,c=floor(column),f=fract(column)-.5;
  float veil=.35+.65*streak(-turn*2.+clock*.45)+.3*streak(-turn*3.+clock*.31);
  float up=fract(lot(c)+clock*(.22+.30*lot(c+7.))),mote=exp(-pow((h-up)*15.,2.)-f*f*42.)*step(.45,lot(c+21.))*(1.-up)*smoothstep(0.,.12,up);
  light=air*foot*veil*.26+mix(pale,gold,step(.6,lot(c+5.)))*mote*1.2;cover=foot*veil*.16+mote*.5;
  light=light*awake+mix(air,pale,.4)*burst*foot*.55;cover=cover*awake+burst*foot*.3;
 }
 gl_FragColor=vec4(light,clamp(cover,0.,1.))*vSeen;
 if(gl_FragColor.a<.003)discard;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

// The ground and the veil in one shape, laid over the hill where it stands.
function shape(THREE,heightAt){
 const place=[],part=[],index=[],round=48,steps=6,rise=[0,.30,1];
 const point=(x,y,z,kind,high)=>{place.push(x,y+heightAt(x,z),z);part.push(kind,high);};
 point(0,.05,0,0,0);
 for(let s=1;s<=steps;s++)for(let i=0;i<round;i++){
  const a=i/round*Math.PI*2,r=PAD_RADIUS*s/steps,at=1+(s-1)*round+i,next=1+(s-1)*round+(i+1)%round;
  point(Math.cos(a)*r,.05,Math.sin(a)*r,0,0);
  if(s===1)index.push(0,next,at);else index.push(at-round,next-round,at,at,next-round,next);
 }
 const wall=1+steps*round;
 rise.forEach((h,level)=>{for(let i=0;i<=round;i++){
  const a=i/round*Math.PI*2,r=PAD_RADIUS*(.945+.03*h);point(Math.cos(a)*r,.05+.55*h,Math.sin(a)*r,1,h);
  if(level&&i<round){const at=wall+level*(round+1)+i,low=at-round-1;index.push(low,low+1,at,at,low+1,at+1);}
 }});
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(place,3));
 geometry.setAttribute('part',new THREE.Float32BufferAttribute(part,2));
 geometry.setIndex(index);geometry.computeBoundingSphere();
 return geometry;
}

// groundH(x,z): the height of the ground there. The pad lies where it is put and never turns as a whole.
export function createSpeedPad({THREE,groundH=()=>0,x=0,z=0}={}){
 const floor=groundH(x,z),geometry=shape(THREE,(dx,dz)=>groundH(x+dx,z+dz)-floor);
 const material=new THREE.ShaderMaterial({name:'Speed pad',uniforms:{clock:{value:(Math.abs(x*7.3+z*3.1))%20},charge:{value:1},burst:{value:0}},vertexShader:VERTEX,fragmentShader:FRAGMENT,
  transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
 const object=new THREE.Mesh(geometry,material),U=material.uniforms;
 object.name='Speed pad';object.position.set(x,floor,z);object.renderOrder=2;object.castShadow=object.receiveShadow=false;object.raycast=()=>{};
 let rest=0;
 object.addEventListener('removed',()=>{geometry.dispose();material.dispose();});
 // left: how many seconds the pad still rests, 0 when it is ready
 function update(dt,left=0){
  left=Math.max(0,left);
  if(left>rest+.5)U.burst.value=1;else U.burst.value=Math.max(0,U.burst.value-dt/.55);
  rest=left;U.charge.value=1-Math.min(1,left/PAD_REST);
  U.clock.value=(U.clock.value+dt*(1+U.burst.value*2.5))%1000;
 }
 return {object,update};
}
