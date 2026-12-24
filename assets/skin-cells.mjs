// Which point of the horse's skin lies nearest? A set of tack asks it seventy thousand times,
// and used to look every answer up by a freshly written word: opening a key door or calling a
// horse stood still for seconds. Here the points lie sorted in one plain block of cells.
// The answers are the very same, down to the order in which equal distances are settled.
export function createSkinCells(points,size){
 const n=points.length,X=new Float64Array(n),Y=new Float64Array(n),Z=new Float64Array(n),at=v=>Math.floor(v/size);
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
 for(let i=0;i<n;i++){
  const p=points[i],x=at(X[i]=p.x),y=at(Y[i]=p.y),z=at(Z[i]=p.z);
  if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;
 }
 const ny=y1-y0+1,nz=z1-z0+1,total=n?(x1-x0+1)*ny*nz:0;
 if(!(total<2e7))throw Error('The skin of this horse is too wide for its tack');
 const cell=i=>((at(X[i])-x0)*ny+at(Y[i])-y0)*nz+at(Z[i])-z0,start=new Int32Array(total+1),order=new Int32Array(n);
 for(let i=0;i<n;i++)start[cell(i)+1]++;
 for(let c=0;c<total;c++)start[c+1]+=start[c];
 const next=start.slice(0,total);for(let i=0;i<n;i++)order[next[cell(i)]++]=i;
 const away=(p,c)=>{const d=c*size-p;if(d>0)return d;const e=p-(c+1)*size;return e>0?e:0;};
 return {
  // Every point within `reach` cells of a place, cell by cell.
  near(px,py,pz,reach,visit){
   const cx=at(px),cy=at(py),cz=at(pz);
   for(let x=Math.max(x0,cx-reach);x<=Math.min(x1,cx+reach);x++)for(let y=Math.max(y0,cy-reach);y<=Math.min(y1,cy+reach);y++)for(let z=Math.max(z0,cz-reach);z<=Math.min(z1,cz+reach);z++){
    const c=((x-x0)*ny+y-y0)*nz+z-z0;for(let k=start[c];k<start[c+1];k++)visit(order[k]);
   }
  },
  nearest(p){
   const px=p.x,py=p.y,pz=p.z,cx=at(px),cy=at(py),cz=at(pz);let best=-1,d=Infinity;
   for(let r=1;r<=4;r++){
    for(let x=Math.max(x0,cx-r),xe=Math.min(x1,cx+r);x<=xe;x++){
     const fx=away(px,x),edgeX=r===1||x===cx-r||x===cx+r;
     for(let y=Math.max(y0,cy-r),ye=Math.min(y1,cy+r);y<=ye;y++){
      const fy=away(py,y),edge=edgeX||y===cy-r||y===cy+r;
      // Inside the shell everything was looked at in the round before.
      for(let z=edge?Math.max(z0,cz-r):cz-r,ze=Math.min(z1,cz+r);z<=ze;z+=edge?1:2*r){
       if(z<z0)continue;
       const c=((x-x0)*ny+y-y0)*nz+z-z0,from=start[c],to=start[c+1];if(from===to)continue;
       const fz=away(pz,z);if((fx*fx+fy*fy+fz*fz)*.999999>d)continue;
       for(let k=from;k<to;k++){const i=order[k],dx=px-X[i],dy=py-Y[i],dz=pz-Z[i],m=dx*dx+dy*dy+dz*dz;if(m<d){d=m;best=i;}}
      }
     }
    }
    if(best>=0&&d<Math.pow((r-1)*size,2))break;
   }
   // Far off the skin: the first of the very nearest points of all.
   if(best<0)for(let c=0;c<total;c++){
    const from=start[c],to=start[c+1];if(from===to)continue;
    const z=c%nz,row=(c-z)/nz,y=row%ny,fx=away(px,(row-y)/ny+x0),fy=away(py,y+y0),fz=away(pz,z+z0);if((fx*fx+fy*fy+fz*fz)*.999999>d)continue;
    for(let k=from;k<to;k++){const i=order[k],dx=px-X[i],dy=py-Y[i],dz=pz-Z[i],m=dx*dx+dy*dy+dz*dz;if(m<d||m===d&&i<best){d=m;best=i;}}
   }
   return best;
  }};
}
