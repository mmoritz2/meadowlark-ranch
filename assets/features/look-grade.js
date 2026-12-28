/* World presentation: exposure, tone curve and the final colour print.
   The light itself belongs to world-atmosphere.js; this package never touches
   it. A flat saturation boost used to run here in daylight and it was what
   turned grass neon and sand orange, so colour is now controlled by what it is:
   sky may be rich, while foliage and earth have a ceiling on their purity. */
export const id='look-grade';

const DEF={
 on:true,
 tone:'aces', exposure:1,
 sat:1.06,           // overall
 sky:.14,            // extra richness, blue sky and water only
 leafRed:.36,        // how far red may fall below green in foliage
 leafBlue:.66,       // how far blue may fall below green in foliage
 earth:.68,          // how far blue may fall below red in soil, coats and leaves
 contrast:1.09, pivot:.40,
 lift:.10,           // opens deep shade a little, keeps black black
 warm:.012, cool:.014,
 vignette:.05,
 mix:1, bloom:.04,
};

/* Applied in display space, after OutputPass has tone-mapped and encoded. */
const FRAG=`
uniform sampler2D tDiffuse;
uniform float uSat,uSky,uLeafRed,uLeafBlue,uEarth,uContrast,uPivot,uLift,uWarm,uCool,uVignette,uNight,uMix;
varying vec2 vUv;
const vec3 LUMA=vec3(0.2126,0.7152,0.0722);
/* A ceiling with a shoulder: natural colours pass unchanged, only what is
   purer than any real leaf or soil bends over. */
float ceiling(float v,float k){float q=v/k;q*=q;return v/sqrt(sqrt(1.0+q*q));}
void main(){
 vec4 tex=texture2D(tDiffuse,vUv);
 vec3 src=clamp(tex.rgb,0.0,1.0),c=src;
 float l=dot(c,LUMA),top=max(c.r,max(c.g,c.b));
 float lit=smoothstep(.02,.16,l);
 /* Colour. */
 float blue=smoothstep(.05,.24,(c.b-max(c.r,c.g))/max(top,.001))*smoothstep(.12,.36,l);
 c=max(vec3(l)+(c-l)*(1.0+(uSat-1.0+uSky*blue*(1.0-uNight))*lit),0.0);
 float g=max(c.g,.0001),leaf=smoothstep(0.0,.06,(c.g-max(c.r,c.b))/g);
 vec3 plant=vec3(c.g*(1.0-ceiling(max(0.0,(c.g-c.r)/g),uLeafRed)),c.g,c.g*(1.0-ceiling(max(0.0,(c.g-c.b)/g),uLeafBlue)));
 c=mix(c,plant,leaf);
 float r=max(c.r,.0001),earth=smoothstep(0.0,.05,(c.r-c.g)/r)*step(c.b,c.g);
 c.b=mix(c.b,c.r*(1.0-ceiling(max(0.0,(c.r-c.b)/r),uEarth)),earth);
 c*=l/max(dot(c,LUMA),.0001);          /* colour only: brightness stays put */
 /* Moonlight is too dim for colour vision: everything drifts toward one cool
    silver, except lamps and lit windows, which are bright and warm. */
 c=mix(c,l*vec3(.80,.97,1.38),.50*uNight*(1.0-smoothstep(.45,.8,l))*(1.0-smoothstep(.10,.40,c.r-c.b)));
 /* Shade opens by a gain, which keeps its hue, and contrast fades out before
    black, so a dark horse at night keeps its shape. */
 c*=1.0+uLift*(1.0-smoothstep(0.0,.34,l))*lit;
 c=mix(c,(c-uPivot)*uContrast+uPivot,smoothstep(.06,.30,l));
 /* Warm light, cool shade: a whisper of what sun and sky do outdoors. */
 float l2=dot(c,LUMA),shade=(1.0-smoothstep(.10,.50,l2))*smoothstep(.01,.12,l2);
 c+=vec3(-.40,-.05,1.0)*uCool*shade+vec3(1.0,.35,-.75)*uWarm*smoothstep(.35,.90,l2);
 vec2 v=vUv-.5;
 c*=1.0-uVignette*smoothstep(.22,.95,dot(v,v)*2.0);
 // The last step before the screen: nothing may stay see-through, or the white page shines through trees and people
 // (their alpha carries marks for the contact shade, and on phones nobody takes those off again).
 gl_FragColor=vec4(clamp(mix(src,c,uMix),0.0,1.0),1.0);
}`;

const VERT=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;

export function install(G){
 const THREE=G.THREE, scene=G.scene, renderer=G.renderer, composer=G.composer;
 /* Feature-detect before anything: a headless or software boot can hand us a context with no
    composer, and a look package that throws takes its own settings row down with it. */
 if(!THREE||!renderer||!scene)return;

 const P=Object.assign({},DEF);
 G.look={params:P};

 const rawRender=renderer.render.bind(renderer);

 /* ---- 1. tone mapping -------------------------------------------------------------------
    Changing this recompiles every material once, which is why it happens here at install and
    not on a toggle. CustomToneMapping is deliberately not on the menu: OutputShader.js has no
    branch for it, so on the composer path a custom curve would silently apply NO tone mapping
    at all and the picture would blow out to white. */
 const TONES={aces:THREE.ACESFilmicToneMapping,agx:THREE.AgXToneMapping,cineon:THREE.CineonToneMapping,
  reinhard:THREE.ReinhardToneMapping,linear:THREE.LinearToneMapping,none:THREE.NoToneMapping};
 /* What the page shipped with, kept so that turning the grade off really does give back the
    plain render rather than half of it. */
 const TONE0=renderer.toneMapping, EXP0=renderer.toneMappingExposure;
 let expose=1,glow=1;                     // what the hour asks for, on top of the table
 const applyTone=()=>{
  const t=P.on?TONES[P.tone]:TONE0;
  if(t!==undefined&&renderer.toneMapping!==t)renderer.toneMapping=t;
  renderer.toneMappingExposure=(P.on?P.exposure:EXP0)*expose;
 };

 /* ---- 2. the grade pass -----------------------------------------------------------------
    Appended LAST, after OutputPass, and that order is the whole point. Bloom is a lens
    effect and belongs where it already is: in scene-linear light, before the tone map, so it
    blooms on real highlight energy rather than on display values. The grade is the opposite —
    it is a correction to the printed picture, so it belongs after the print. Put the grade
    before OutputPass and it would be lifting linear radiance that ACES then re-crushes, which
    is the same argument as putting a colour cast on a negative and hoping the lab misses it.
    A duck-typed pass rather than the addons ShaderPass because ranch3d.html does not import
    ShaderPass and this package may not add an import to it; EffectComposer only ever asks a
    pass for enabled, needsSwap, clear, renderToScreen, setSize and render. */
 let pass=null,gradeMat=null;
 if(composer&&composer.addPass){
  const mat=gradeMat=new THREE.ShaderMaterial({
   uniforms:Object.fromEntries([['tDiffuse',{value:null}],...['uSat','uSky','uLeafRed','uLeafBlue','uEarth','uContrast','uPivot','uLift','uWarm','uCool','uVignette','uNight','uMix'].map(k=>[k,{value:0}])]),
   vertexShader:VERT,fragmentShader:FRAG,depthWrite:false,depthTest:false});
  /* One triangle, not two: it covers the viewport with no seam down the diagonal and one
     fewer vertex to transform. Same trick three's own FullScreenQuad plays. */
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,2,0,0,2],2));
  const quad=new THREE.Mesh(geo,mat); quad.frustumCulled=false;
  const qScene=new THREE.Scene(); qScene.add(quad);
  const qCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  pass={
   enabled:true, needsSwap:true, clear:false, renderToScreen:false,
   setSize(){},
   dispose(){mat.dispose();geo.dispose();},
   render(r,writeBuffer,readBuffer){
    mat.uniforms.tDiffuse.value=readBuffer.texture;
    r.setRenderTarget(this.renderToScreen?null:writeBuffer);
    if(this.clear&&!this.renderToScreen)r.clear();
    rawRender(qScene,qCam);
   },
  };
  composer.addPass(pass);
 }

 /* Bloom is already in the chain at a very shy strength. It is not on the contract by name, so
    find it by the shape of it rather than by an index that another package could shift. */
 let bloomPass=null;
 if(composer&&composer.passes)for(const p of composer.passes)
  if(p&&typeof p.strength==='number'&&typeof p.radius==='number'&&!bloomPass)bloomPass=p;
 const bloomWas=bloomPass?bloomPass.strength:0;

 /* One place, and only one, that copies the table onto the renderer and the GPU. Everything
    that changes a parameter — install, the settings toggle, a QA sweep — ends up here, so
    there is no way for the picture and the table to disagree. */
 const sync=()=>{
  applyTone();
  if(pass)pass.enabled=!!P.on;
  if(gradeMat){const u=gradeMat.uniforms;
   u.uSat.value=P.sat;u.uSky.value=P.sky;u.uLeafRed.value=P.leafRed;u.uLeafBlue.value=P.leafBlue;u.uEarth.value=P.earth;
   u.uContrast.value=P.contrast;u.uPivot.value=P.pivot;u.uLift.value=P.lift;u.uWarm.value=P.warm;u.uCool.value=P.cool;
   u.uVignette.value=P.vignette;u.uMix.value=P.mix;}
  if(bloomPass)bloomPass.strength=(P.on?P.bloom:bloomWas)*glow;
 };
 sync();
 /* The atmosphere sets these with the hour: eyes open at night, and lamps and
    low sun bloom more than noon does. They apply with the grade on or off. */
 G.look.hour=(exposure,bloom=1,night=0)=>{
  if(gradeMat)gradeMat.uniforms.uNight.value=night;
  if(expose===exposure&&glow===bloom)return;
  expose=exposure;glow=bloom;applyTone();
  if(bloomPass)bloomPass.strength=(P.on?P.bloom:bloomWas)*glow;
 };

 /* ---- 3. the player's way out -----------------------------------------------------------
    On by default, and behind the Graphics tab the settings screen already has rather than a
    new piece of chrome. account-economy.js owns that panel and this package may not edit it,
    so the row is spliced into the html the panel already returns — G.ui.defs is on the
    contract for exactly this. If the panel is ever renamed this quietly does nothing, which
    is the right failure. */
 const S=G.save, U=G.ui;
 if(S&&S.ensure)S.ensure(s=>{if(s.lookGrade===undefined)s.lookGrade=1;});
 const setOn=v=>{P.on=!!v;sync();if(S&&S.sync)S.sync(s=>{s.lookGrade=v?1:0;});};
 G.look.setOn=setOn;
 G.look.get=()=>Object.assign({},P);
 G.look.set=o=>{Object.assign(P,o||{});sync();};

 if(U&&U.defs&&U.defs.settingsPanel&&typeof U.defs.settingsPanel.render==='function'){
  const D=U.defs.settingsPanel, inner=D.render;
  D.render=function(p,s){
   let h=inner.call(this,p,s);
   /* The bloom row is the marker for 'this render was the Graphics tab'; on every other tab
      the string is simply absent and the row is not offered. */
   if(typeof h!=='string')return h;
   const i=h.indexOf('acct:bloom'); if(i<0)return h;
   const j=h.indexOf('</div>',i); if(j<0)return h;
   const row='<div class="setRow"><span class="lbl">Colour grade<span class="sub">Natural colour, soft highlights and detailed shade</span></span>'
    +'<button data-fx="look:toggle">'+(P.on?'🎨 On — turn off':'Off — turn on')+'</button></div>';
   return h.slice(0,j+6)+row+h.slice(j+6);
  };
 }
 if(U&&U.action)U.action('look',a=>{
  if(a[0]==='toggle'){setOn(!P.on);if(U.rerender)U.rerender('settingsPanel');
   if(G.toast)G.toast(P.on?'🎨 Colour grade on.':'🎨 Colour grade off — the plain render.');}
 });

 G.on('boot',s=>{ if(s&&s.lookGrade===0){P.on=false;sync();} });
 /* QA reads the whole table out of render_game_to_text, so a screenshot run can say which
    grade it photographed instead of trusting that the file on disk was the file served. */
 G.on('state',o=>{o.look=Object.assign({},P,{pass:!!pass,bloomFound:!!bloomPass});});
}
