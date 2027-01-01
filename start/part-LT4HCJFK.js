const __home=p=>new URL(p,document.baseURI).href;
var LAND={value:{x:0,y:0}},CHOICES=["auto","bloom","sun","ember","frost"],ramp=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));function landOf(choice,season){if(choice!=="auto")return{snow:choice==="frost",x:choice==="ember"?1:0,y:choice==="bloom"?1:0};let{id,day=45,days=91}=season;return{snow:id==="frost",x:id==="ember"?.3+.7*ramp(day,1,32):0,y:id==="bloom"?Math.min(.45+.55*ramp(day,1,22),1-.75*ramp(day,days-30,days)):0}}var TONES=[[.8,.43,.045],[.76,.25,.03],[.58,.125,.012],[.7,.5,.045]],PETALS=[[.99,.57,.47],[.99,.93,.72]],vec=a=>"vec3("+a.map(v=>v.toFixed(3)).join()+")",GOLD=TONES.map(vec),PETAL=PETALS.map(vec),mod=(v,n)=>v-n*Math.floor(v/n),fract=v=>v-Math.floor(v);function crownAt(x,z){let a=mod(Math.floor(Math.fround(x)*4),128),b=mod(Math.floor(Math.fround(z)*4),128),dice=fract(a*.75487767+b*.56984029+a*b*.0173);return{dice,leaf:TONES[dice<.38?0:dice<.62?1:dice<.78?2:3],bloom:dice>.73,petal:PETALS[dice<.88?0:1]}}var LEAF_PARS=`uniform vec2 landYear;flat varying float landDice;
`,LEAF_VERTEX=`
    landDice=0.0;
    if(landYear.x+landYear.y>0.002){
      vec2 landFoot=modelMatrix[3].xz;
      #ifdef USE_INSTANCING
        landFoot=(modelMatrix*instanceMatrix[3]).xz;
      #endif
      vec2 landP=mod(floor(landFoot*4.0),vec2(128.0));landDice=fract(landP.x*.75487767+landP.y*.56984029+landP.x*landP.y*.0173);
    }`,LEAF_FRAGMENT=`
    if(landYear.x>0.002){
      vec3 landGold=landDice<0.38?${GOLD[0]}:landDice<0.62?${GOLD[1]}:landDice<0.78?${GOLD[2]}:${GOLD[3]};
      float landLight=clamp(0.18+leafLuma*6.6,0.18,1.05);
      vec3 landLeaf=mix(landGold,landGold.yyz*vec3(1.05,.98,1.0),smoothstep(.09,.02,leafLuma)*.22)*landLight;
      diffuseColor.rgb=mix(diffuseColor.rgb,landLeaf,landYear.x*(0.80+0.20*fract(landDice*7.0))*leafMask);
    }
    if(landYear.y>0.002){
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.47,.055)*(0.20+leafLuma*5.5),landYear.y*(0.45+0.40*fract(landDice*7.0))*leafMask);
      vec3 landFlower=(landDice<0.88?${PETAL[0]}:${PETAL[1]})*(0.70+leafLuma*2.4);
      diffuseColor.rgb=mix(diffuseColor.rgb,min(landFlower,vec3(.95)),landYear.y*smoothstep(.72,.74,landDice)*leafMask*0.90);
    }`,GRASS="mix(mix(vec3(1.0),vec3(1.40,1.00,.64),landYear.x),vec3(.96,1.08,.84),landYear.y)";export{LAND,CHOICES,landOf,crownAt,LEAF_PARS,LEAF_VERTEX,LEAF_FRAGMENT,GRASS};
