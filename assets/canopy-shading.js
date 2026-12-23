// Approximate sky occlusion from the actual leaf area, once per loaded scan.
// A small voxel field is shared by the detailed mesh and its offline view bake;
// it preserves authored leaves and adds no per-frame ray tracing or geometry.
// Plain numbers instead of a vector object per corner: the same sums in the same
// order, in a tenth of the time (tools/test-start-work-is-equal.mjs compares them).
const RAYS=Array.from({length:12},(_,i)=>{const y=.18+.78*(i+.5)/12,r=Math.sqrt(1-y*y),angle=i*2.399963;return [Math.cos(angle)*r,y,Math.sin(angle)*r];});
// The cells a ray crosses, as steps from its own cell.
const STEPS=RAYS.map(([dx,dy,dz])=>{const out=[];for(let t=1.5;t<60;t+=1)out.push(Math.floor(.5+dx*t),Math.floor(.5+dy*t),Math.floor(.5+dz*t));return new Int32Array(out);});
function placedPositions(o){
  const p=o.geometry.attributes.position,e=o.matrixWorld.elements,out=new Float64Array(p.count*3);
  for(let i=0,k=0;i<p.count;i++,k+=3){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=1/(e[3]*x+e[7]*y+e[11]*z+e[15]);
    out[k]=(e[0]*x+e[4]*y+e[8]*z+e[12])*w;out[k+1]=(e[1]*x+e[5]*y+e[9]*z+e[13])*w;out[k+2]=(e[2]*x+e[6]*y+e[10]*z+e[14])*w;
  }
  return out;
}
export function prepareCanopyShade(THREE,root){
  root.updateMatrixWorld(true);
  const leaves=[],placed=[];let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  root.traverse(o=>{if(o.isMesh&&/leaves/.test(o.material?.name||'')){
    const p=placedPositions(o);for(let k=0;k<p.length;k+=3){
      const x=p[k],y=p[k+1],z=p[k+2];
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;
    }
    leaves.push(o);placed.push(p);
  }});
  if(!leaves.length)return null;
  // Summer pasture foliage has a greener pigment than the dry source scans.
  // Apply once to shared materials; the view baker uses this same preparation.
  const summer=new THREE.Color().setRGB(.82,1,.66);
  for(const material of new Set(leaves.map(o=>o.material)))material.color.multiply(summer);
  const sx=x1-x0,sy=y1-y0,sz=z1-z0,cell=Math.max(sx,sy,sz)/44;
  const ox=x0+-cell*2,oy=y0+-cell*2,oz=z0+-cell*2,nx=Math.ceil(sx/cell)+5,ny=Math.ceil(sy/cell)+5,nz=Math.ceil(sz/cell)+5,row=nx,layer=nx*ny;
  const density=new Float32Array(nx*ny*nz),shade=new Float32Array(density.length).fill(1);
  let area=0,triangles=0;
  for(let n=0;n<leaves.length;n++){const p=placed[n],idx=leaves[n].geometry.index,count=idx?idx.count:p.length/3;
    for(let i=0;i<count;i+=3){
      const a=(idx?idx.getX(i):i)*3,b=(idx?idx.getX(i+1):i+1)*3,c=(idx?idx.getX(i+2):i+2)*3;
      const ax=p[a],ay=p[a+1],az=p[a+2],bx=p[b],by=p[b+1],bz=p[b+2],cx=p[c],cy=p[c+1],cz=p[c+2];
      const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az,qx=uy*vz-uz*vy,qy=uz*vx-ux*vz,qz=ux*vy-uy*vx;
      const weight=Math.sqrt(qx*qx+qy*qy+qz*qz)*.5;area+=weight;triangles++;
      const px=(((ax+bx)+cx)*(1/3)-ox)/cell-.5,py=(((ay+by)+cy)*(1/3)-oy)/cell-.5,pz=(((az+bz)+cz)*(1/3)-oz)/cell-.5;
      const ix=Math.floor(px),iy=Math.floor(py),iz=Math.floor(pz),fx=px-ix,fy=py-iy,fz=pz-iz,share=weight*.52/(cell*cell);
      // Leaf cards include transparent margins. Their average coverage is about
      // half a rectangle; distribute area continuously across neighbouring cells.
      const at=ix+row*iy+layer*iz,gx=1-fx,gy=1-fy,gz=1-fz,near=share*gx,far=share*fx;
      density[at]+=near*gy*gz;density[at+1]+=far*gy*gz;density[at+row]+=near*fy*gz;density[at+row+1]+=far*fy*gz;
      density[at+layer]+=near*gy*fz;density[at+layer+1]+=far*gy*fz;density[at+layer+row]+=near*fy*fz;density[at+layer+row+1]+=far*fy*fz;
    }
  }
  let occupied=0,min=1,max=0;
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){
    const id=x+nx*(y+ny*z);if(density[id]<1e-6)continue;occupied++;let visibility=0;
    for(let r=0;r<12;r++){const s=STEPS[r];let optical=0;
      for(let k=0;k<s.length;k+=3){const ix=x+s[k],iy=y+s[k+1],iz=z+s[k+2];if(ix<0||ix>=nx||iy<0||iy>=ny||iz<0||iz>=nz)break;optical+=density[ix+row*iy+layer*iz];}
      visibility+=Math.exp(-optical*.85);
    }
    shade[id]=.36+.64*visibility/12;min=Math.min(min,shade[id]);max=Math.max(max,shade[id]);
  }
  for(let n=0;n<leaves.length;n++){const p=placed[n],values=new Float32Array(p.length/3);
    for(let i=0,k=0;k<p.length;i++,k+=3){
      const px=(p[k]-ox)/cell-.5,py=(p[k+1]-oy)/cell-.5,pz=(p[k+2]-oz)/cell-.5,ix=Math.floor(px),iy=Math.floor(py),iz=Math.floor(pz),fx=px-ix,fy=py-iy,fz=pz-iz,at=ix+row*iy+layer*iz,gx=1-fx,gy=1-fy,gz=1-fz;
      values[i]=shade[at]*gx*gy*gz+shade[at+1]*fx*gy*gz+shade[at+row]*gx*fy*gz+shade[at+row+1]*fx*fy*gz
        +shade[at+layer]*gx*gy*fz+shade[at+layer+1]*fx*gy*fz+shade[at+layer+row]*gx*fy*fz+shade[at+layer+row+1]*fx*fy*fz;
    }
    leaves[n].geometry.setAttribute('canopyShade',new THREE.BufferAttribute(values,1));
  }
  return {triangles,area,cell,occupied,min,max};
}

export function patchCanopyShade(shader){
  shader.vertexShader='attribute float canopyShade; varying float vCanopyShade;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCanopyShade=canopyShade;');
  shader.fragmentShader='varying float vCanopyShade;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n diffuseColor.rgb*=vCanopyShade;');
}
