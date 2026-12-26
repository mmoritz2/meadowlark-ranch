/* Half as wide and half as high: a quarter of the memory. Half floats of the same sign and size can be put in the middle as whole numbers. */
export function halfSky(image){
 const {data,width,height}=image;if(!(data instanceof Uint16Array)||width&1||height&1)return image;
 const parts=data.length/(width*height),w=width>>1,h=height>>1,out=new Uint16Array(w*h*parts);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let p=0;p<parts;p++){
  const a=(y*2*width+x*2)*parts+p,b=a+width*parts;out[(y*w+x)*parts+p]=(data[a]+data[a+parts]+data[b]+data[b+parts]+2)>>2;}
 image.data=out;image.width=w;image.height=h;return image;
}
