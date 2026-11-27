'use strict';

const KPlayback = (() => {
  const defaults = {volume:.82, particles:24, shake:8, slowRate:.65, slowRamp:.8};
  const clamp = (value,min,max) => Math.min(max,Math.max(min,value));

  function withIntensity(nodes) {
    const maxDelta = nodes.reduce((max,node) => Math.max(max, Math.abs(node.delta ?? 0)), 0);
    return nodes.map(node => ({...node, intensity:maxDelta ? Math.abs(node.delta ?? 0)/maxDelta : 0}));
  }

  function motionTime(time,nodes,effects) {
    const ramp=effects.slowRamp, reduction=1-effects.slowRate;
    const hold=1, recovery=1.5, catchUp=1.4;
    if(!ramp || !reduction) return time;
    for(const node of nodes) {
      if(node.intensity<=.75) continue;
      const elapsed=time-node.at;
      const advance=reduction*ramp/2;
      const delay=reduction*(hold+recovery/2);
      if(elapsed>=-2*ramp && elapsed< -ramp) {
        const p=(elapsed+2*ramp)/ramp;
        return time+advance*p*p*(3-2*p);
      }
      if(elapsed>=-ramp && elapsed<0) {
        const p=(elapsed+ramp)/ramp;
        return time+advance*(1-p*p);
      }
      if(elapsed>=0 && elapsed<hold) return node.at+elapsed*effects.slowRate;
      if(elapsed>=hold && elapsed<hold+recovery) {
        const restoring=elapsed-hold;
        return time-reduction*(hold+restoring-restoring**2/(2*recovery));
      }
      if(elapsed>=hold+recovery && elapsed<hold+recovery+catchUp) {
        const p=(elapsed-hold-recovery)/catchUp;
        return time-delay*(1-p*p*(3-2*p));
      }
    }
    return time;
  }

  function cueTime(node) {
    return node.at+(node.intensity>.75 ? .18 : 0);
  }

  function cueGain(node,volume) {
    return volume*(.06+.94*node.intensity**1.45);
  }

  function parseCSV(raw) {
    const rows=[];
    let row=[], field='', quoted=false, closed=false;
    const finishField=()=>{row.push(field);field='';closed=false;};
    const finishRow=()=>{
      finishField();
      if(row.some(cell=>cell.trim())) rows.push(row);
      row=[];
    };
    const input=raw.replace(/^\uFEFF/,'');
    for(let i=0;i<input.length;i++) {
      const c=input[i];
      if(quoted) {
        if(c!=='"') field+=c;
        else if(input[i+1]==='"') {field+='"';i++;}
        else {quoted=false;closed=true;}
      } else if(c===',') finishField();
      else if(c==='\r' || c==='\n') {
        if(c==='\r' && input[i+1]==='\n') i++;
        finishRow();
      } else if(c==='"' && !field && !closed) quoted=true;
      else if(closed || c==='"') throw new Error(`CSV 第 ${rows.length+1} 行引号格式错误。`);
      else field+=c;
    }
    if(quoted) throw new Error('CSV 有未闭合的引号。');
    if(field || row.length || closed) finishRow();
    const header=rows.shift()?.map(cell=>cell.trim().toLowerCase()) ?? [];
    const numeric=['year','at','open','close','high','low','beats'];
    const literals=['title','detail','caption','date','phase','label','stamp','source'];
    if(!['year','title','close'].every(key=>header.includes(key)) ||
       new Set(header).size!==header.length || !header.every(key=>[...numeric,...literals].includes(key))) {
      throw new Error('CSV 需要 year、title、close；节拍模式可填 beats，手动模式须填 at。');
    }
    return rows.map((cells,index)=>{
      if(cells.length!==header.length) throw new Error(`CSV 第 ${index+2} 行列数不一致。`);
      const event={};
      for(const [i,key] of header.entries()) {
        const value=cells[i].trim();
        if(value) event[key]=numeric.includes(key) ? Number(value) : value;
      }
      return event;
    });
  }

  let context, decoded;
  const voices=new Set();
  function unlock() {
    if(!window.AudioContext || !window.lifeKSoundAssets) return Promise.reject(new Error('音效资源不可用'));
    context ??= new AudioContext();
    decoded ??= Promise.all(['rise','fall','bell'].map(name => {
      const bytes=Uint8Array.from(atob(window.lifeKSoundAssets[name]),character=>character.charCodeAt(0));
      return context.decodeAudioData(bytes.buffer);
    }));
    return Promise.all([context.resume(),decoded]).then(([,buffers])=>({context,buffers}));
  }

  function playCue(audio,node,volume,output=audio.context.destination,at=audio.context.currentTime) {
    if(!node.delta || !volume) return;
    const source=audio.context.createBufferSource(), gain=audio.context.createGain();
    const big=(node.intensity??0)>=.5 && audio.buffers[2];
    source.buffer=big ? audio.buffers[2] : audio.buffers[node.delta>0 ? 0 : 1];
    gain.gain.value=big ? volume*.9 : cueGain(node,volume);
    source.connect(gain).connect(output);
    voices.add(source);
    source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();};
    source.start(at);
  }

  function stopCues() {
    for(const source of voices) source.stop();
    voices.clear();
  }

  function particles(ctx,node,age,x,y,color,count) {
    if(node.intensity<.4 || age<0 || age>1.35) return;
    const progress=age/1.35, travel=node.delta>0 ? -1 : 1;
    const hash=index=>((Math.sin(index*78.233+node.year*12.9898)*43758.5453)%1+1)%1;
    ctx.fillStyle=color;
    for(let i=0;i<Math.round(count*node.intensity);i++) {
      const horizontal=(hash(i)-.5)*120, vertical=22+hash(i+34)*100;
      const size=1.3+hash(i+88)*3;
      ctx.globalAlpha=.78*(1-progress)**2;
      ctx.fillRect(x+horizontal*progress, y+travel*vertical*progress, size, size);
    }
    ctx.globalAlpha=1;
  }

  return {defaults,withIntensity,motionTime,cueTime,cueGain,parseCSV,unlock,playCue,stopCues,particles,clamp};
})();
