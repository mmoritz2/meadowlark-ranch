/* A warm wind as one sees it from far away: bands of light air with golden dust in them, wound round and round, wider toward the top,
   until they are lost in the sky. The leaves, the seeds and the circling birds in it are those of the flying school. One draw call. */
import {WINDS,WIND_R} from './plan.mjs?v=sky-flights-1';
const TALL=72,BANDS=4;
export function createWindBands(T,G){
 const P=[],A=[],ix=[],n=150;for(const w of WINDS){const y=G.world.groundH(w.x,w.z);for(let b=0;b<BANDS;b++)for(let i=0;i<=n;i++){const u=i/n;for(const s of [-1,1]){P.push(w.x,y,w.z);A.push(u,s,b/BANDS*6.2832+w.x,.6+.4*Math.sin(b*2.3+w.z));}if(i<n){const o=P.length/3-2;ix.push(o,o+1,o+2,o+1,o+3,o+2);}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aB',new T.Float32BufferAttribute(A,4));g.setIndex(ix);
 const u={uTime:{value:0},uSun:{value:new T.Color()},uSky:{value:new T.Color()},uHaze:{value:new T.Color()},uFog:{value:.001},uOn:{value:1}};
 const m=new T.ShaderMaterial({name:'Sky islands | warm wind',uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute vec4 aB;uniform float uTime;varying vec4 vB;varying float vD;varying float vN;
   void main(){float h=aB.x,r=mix(${(WIND_R*.42).toFixed(2)},${(WIND_R*1.05).toFixed(2)},pow(h,.8))*(.82+.18*aB.w),a=aB.z+h*11.-uTime*(.85+.2*aB.w);
    vec3 p=position+vec3(sin(a)*r,h*${TALL}.+aB.y*(1.1+2.6*h)*aB.w,cos(a)*r);p.x+=sin(uTime*.31+h*3.)*1.6*h*h;p.z+=cos(uTime*.27+h*2.6)*1.6*h*h;
    vec4 v=viewMatrix*vec4(p,1.);vD=-v.z;vB=aB;vec3 out1=vec3(sin(a),0.,cos(a)),to=normalize(cameraPosition-p);vN=1.-abs(dot(out1,to));gl_Position=projectionMatrix*v;}`,
  fragmentShader:`uniform float uTime,uFog,uOn;uniform vec3 uSun,uSky,uHaze;varying vec4 vB;varying float vD,vN;
   float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
   void main(){float h=vB.x,s=vB.y,run=h*34.-uTime*1.5+vB.z*3.;
    float thread=n2(vec2(run*.55,s*2.2+vB.z))*.62+n2(vec2(run*1.9,s*6.+3.))*.38,a=smoothstep(.30,.80,thread)*(1.-s*s)*(1.-s*s);
    a*=smoothstep(0.,.035,h)*(1.-smoothstep(.62,1.,h))*(.55+.45*vN)*(.5+.5*n2(vec2(h*5.-uTime*.16,vB.z)));
    float far=1.-exp(-uFog*uFog*vD*vD);a*=.62*uOn*(1.-far*.55)*smoothstep(1.5,7.,vD);
    // dust that catches the sun
    vec2 c=vec2(run*3.2,s*7.+vB.z*9.),q=floor(c),f=fract(c)-.5;float k=h2(q),spark=step(.90,k)*smoothstep(.30,.0,length(f-.3*vec2(k-.5,h2(q+7.)-.5)))*(.5+.5*sin(uTime*3.+k*60.))*(1.-smoothstep(.75,1.,h))*smoothstep(90.,20.,vD);
    vec3 col=mix(uSky*.85+uSun*.55,uHaze,far*.5);col=mix(col,uSun*vec3(1.30,1.08,.74)+uSky*.15,.55);a=max(a,spark*.75*uOn);col=mix(col,uSun*vec3(1.35,1.1,.72)+.05,min(1.,spark*1.4));
    if(a<.004)discard;gl_FragColor=vec4(col,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const mesh=new T.Mesh(g,m);mesh.name='Sky islands | warm winds';mesh.frustumCulled=false;mesh.renderOrder=22;mesh.visible=false;
 const sun=G.scene.children.find(o=>o.isDirectionalLight&&o.castShadow),hemi=G.scene.children.find(o=>o.isHemisphereLight);
 return {mesh,tick(t){u.uTime.value=t;if(sun)u.uSun.value.copy(sun.color).multiplyScalar(sun.intensity*.30);if(hemi)u.uSky.value.copy(hemi.color).multiplyScalar(hemi.intensity*.32);const f=G.scene.fog;if(f){u.uHaze.value.copy(f.color);u.uFog.value=f.density??.0012;}}};}
