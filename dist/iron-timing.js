import {decodeIron} from './iron.js?v=13';

export function timingPanel(host,signal,replace){
  const button=host.querySelector('button'),summary=host.querySelector('output');
  button.disabled=false;
  let worker,timer;
  function finish(message){
    clearTimeout(timer);worker?.terminate();worker=null;
    button.textContent='Run again';
    summary.textContent=message;
  }
  signal.addEventListener('abort',()=>finish(''),{once:true});
  button.onclick=()=>{
    if(worker){finish('Stopped.');return;}
    const start=performance.now();
    button.textContent='Cancel';summary.textContent='Starting…';
    try{worker=new Worker(new URL('iron-bench.js?v=13',import.meta.url),{type:'module'});}
    catch{finish('This browser could not start the measurement.');return;}
    worker.onerror=e=>{e.preventDefault();finish('Could not load the benchmark. The displayed boot is still available.');};
    const timeout=()=>{clearTimeout(timer);timer=setTimeout(()=>finish('A reference timed out. Check the connection and retry.'),20000);};
    timeout();
    worker.onmessage=({data})=>{
      if(signal.aborted)return;
      if(data.error){finish('Rebuild stopped. '+data.error);return;}
      if(data.progress){summary.textContent=data.progress;timeout();return;}
      const {measure,mesh,wait,bytes}=data.totals;
      replace(decodeIron(data.buffer));
      const total=performance.now()-start;
      const ms=t=>Math.round(t)+' ms';
      finish(ms(measure+mesh)+' processing · '+(total/1000).toFixed(2)+' s elapsed');
      const details=document.createElement('span');
      details.textContent='Decode and measure '+ms(measure)+' · Mesh '+ms(mesh)+' · Network wait '+ms(wait)+' for '+Math.round(bytes/1000)+' kB';
      summary.append(details);
    };
  };
}
