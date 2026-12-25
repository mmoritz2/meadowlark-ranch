/* The rows of the breed catalogue, ready for the horse body that wears them (akhal-proud.js): name, coat, colours and how
 * tall the breed stands. */
export function breedRows(catalog,horse){
 return Object.fromEntries(Object.entries(catalog.breeds).map(([key,entry])=>[key,{...horse,id:key,name:entry.name,label:entry.label||entry.name,
  family:entry.family,foundation:entry.foundation||entry.file.replace(/\.glb$/,''),coat:entry.coat,conformation:entry.conformation,morphology:entry.morphology,
  nativeRoster:true,referenceMotion:false,artistBreed:false,withersM:entry.withersM,
  description:'Realistic breed variant with moving mane and tail, walk, trot, canter, collected gallop and jump.'}]));
}
