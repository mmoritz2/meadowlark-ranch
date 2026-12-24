/* A message server that lives inside one test: same topic rules as the real one, nothing leaves the computer. */
const fits=(filter,topic)=>{const f=filter.split('/'),t=topic.split('/');for(let i=0;i<f.length;i++){if(f[i]==='#')return true;if(t[i]===undefined||(f[i]!=='+'&&f[i]!==t[i]))return false;}return f.length===t.length;};
export function createBroker(){
 const clients=new Set(),retained=new Map(),log=[];
 function publish(topic,payload,opts={}){
  log.push({topic,payload:String(payload)});
  if(opts.retain){if(String(payload)==='')retained.delete(topic);else retained.set(topic,String(payload));}      // an empty row takes the kept one away, as on the real one
  for(const c of clients)if(c.filters.some(f=>fits(f,topic)))c.hear(topic,String(payload));
 }
 function connect(hear){
  const c={filters:[],hear,connected:true,
   subscribe(f){for(const x of [].concat(f)){c.filters.push(x);for(const [t,p] of retained)if(fits(x,t))hear(t,p);}},
   publish(t,p,o){publish(t,p,o||{});},end(){c.connected=false;clients.delete(c);},on(){}};
  clients.add(c);return c;
 }
 return {connect,publish,log,retained};
}
