/* Work that would hold a picture up, done in slices between the pictures. A job is a generator that pauses every few
 * milliseconds. The job with the smallest rank goes first; ranks are asked for anew each time, because horses walk. A job
 * ends in one of three ways: done(value), failed(error), or dropped(), when it was stopped or is not alive any more. */
export function createSlices(clock=()=>performance.now()){
 const jobs=[];
 const drop=job=>{const i=jobs.indexOf(job);if(i>=0)jobs.splice(i,1);};
 function add(steps,{rank=()=>1,alive=()=>true,done,failed,dropped}={}){
  const job={steps,rank,alive,done,failed,over:false,stop(){if(job.over)return;job.over=true;drop(job);try{steps.return?.();}catch(e){console.warn('Dropped work',e);}dropped?.();}};
  jobs.push(job);return job;
 }
 /* Works until the time for this picture is used up: budget(rank) says how many milliseconds a job of that rank may take.
    A job that fails is dropped and reported; the others go on. */
 function run(budget=()=>8){
  const from=clock();let worked=0;
  while(jobs.length){
   for(const job of [...jobs])if(!job.alive())job.stop();
   let next=null,first=Infinity;for(const job of jobs){const r=job.rank();if(!next||r<first){next=job;first=r;}}
   if(!next)break;const allowed=budget(first);if(worked&&clock()-from>=allowed)break;
   try{let at;do{at=next.steps.next();worked++;}while(!at.done&&clock()-from<allowed);if(at.done&&!next.over){next.over=true;drop(next);next.done?.(at.value);}}
   catch(e){next.over=true;drop(next);console.warn('Work between the pictures failed',e);next.failed?.(e);}
   if(clock()-from>=allowed)break;
  }
  return worked;
 }
 return {add,run,get busy(){return jobs.length>0;},get jobs(){return jobs.length;}};
}
