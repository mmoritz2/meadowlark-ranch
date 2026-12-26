// The arrow over the next fence, gateway or stop on the way: gold, with a rounded edge that catches the light, always turned to
// the camera. It grows small and goes when the horse is there, so that it never stands in front of the rider in a jump.
const NEAR=4.5,FAR=9;
/** Its size at a distance in metres: whole from FAR on, gone inside NEAR. */
export function arrowSize(distance){const t=Math.max(0,Math.min(1,(distance-NEAR)/(FAR-NEAR)));return t*t*(3-2*t);}
export function createWayArrow({THREE,player,camera}){
 const s=new THREE.Shape();s.moveTo(0,-.36);s.lineTo(.34,.02);s.lineTo(.13,.02);s.lineTo(.13,.36);s.lineTo(-.13,.36);s.lineTo(-.13,.02);s.lineTo(-.34,.02);s.closePath();
 const g=new THREE.ExtrudeGeometry(s,{depth:.09,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:3,steps:1});g.translate(0,0,-.045);
 // The light on it is painted once: bright above, deep gold below. It has no need of the sun and is as easy to see at night.
 const n=g.attributes.normal,c=new Float32Array(n.count*3),dark=new THREE.Color('#b8741a'),gold=new THREE.Color('#ffc94d'),light=new THREE.Color('#fff0b8'),q=new THREE.Color();
 for(let i=0;i<n.count;i++){const up=n.getY(i)*.8-n.getX(i)*.35;q.copy(gold).lerp(up>0?light:dark,Math.min(1,Math.abs(up)*1.1));c.set([q.r,q.g,q.b],i*3);}
 g.setAttribute('color',new THREE.BufferAttribute(c,3));g.deleteAttribute('uv');
 const arrow=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true}));arrow.name='The way on';arrow.visible=false;
 const own=THREE.Object3D.prototype.updateMatrix;
 arrow.updateMatrix=function(){
  const p=this.position,dx=player.pos.x-p.x,dz=player.pos.z-p.z,k=Math.max(.001,arrowSize(Math.sqrt(dx*dx+dz*dz)));
  this.scale.set(k,k,k);this.rotation.y=Math.atan2(camera.position.x-p.x,camera.position.z-p.z);own.call(this);
 };
 return arrow;
}
