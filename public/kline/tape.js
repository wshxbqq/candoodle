'use strict';

const Tape = (() => {
  const red='#ff4947', teal='#19e1bd', white='#f4f5f8', dim='#9da8b6', gold='#ffc259';
  const mono='Menlo, monospace', sans='"PingFang SC","Microsoft YaHei",sans-serif', serif='"Songti SC",serif';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,f)=>a+(b-a)*f;
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
  const yearText=y=>Number(y)<0?'前'+Math.abs(y):String(y);
  let images={}, pending=Promise.resolve();
  function portraits(avatars={}) {
    const result={};images=result;
    pending=Promise.all(Object.entries(avatars).map(async ([key,src])=>{
      const pic=new Image();pic.src=src;await pic.decode();result[key]=pic;
    }));
    return pending;
  }
  // Rebuild particles from their emission time so scrubbing and export draw the same frame.
  function sparks(g,age,beat,index,intensity,x,origin,tip,color,sprayY=null,sprayOn=true,spread=0) {
    const hit=age-beat, shards=color===teal;
    const palette=shards?['#c9d1da','#a3adb8','#7f8a96','#dde3e9','#b5bec8']:[color,'#ffd66d','#c8fcf3','#ff926e','#9acbff','#e6acff'];
    const rand=k=>{const v=Math.sin(k*18.73+index*41.87)*4567.83;return v-Math.floor(v);};
    const draw=(k,a,fromY,burst)=>{
      const life=(burst ? .34+.32*intensity : .28+.2*intensity)+rand(k+17)*(shards?.22:.26);
      if(a<0||a>life)return;
      const angle=rand(k+3)*Math.PI*2;
      const speed=(burst?55:32)+(burst?230:70)*rand(k+35)*(.35+intensity*.65);
      const dir=shards?1:-1;
      const vx=Math.cos(angle)*speed,vy=(burst?Math.sin(angle):dir*(.4+Math.abs(Math.sin(angle))))*speed+dir*22;
      const ox=(rand(k+91)-.5)*spread;
      const dx=x+ox+vx*a,dy=fromY+vy*a+(shards?215:163)*a*a;
      const remaining=1-a/life;
      const size=(shards?(burst?4.6:3.4):(burst?2.4:1.4))*(1+rand(k+51)*(shards?1.2:1.7))*(shards?.55+.55*remaining:.4+.6*remaining);
      g.save();g.globalAlpha=remaining**.72;
      if(!shards && k%3===0) {
        const trail=Math.min(a,burst?.062:.035);
        g.beginPath();g.moveTo(dx-vx*trail,dy-(vy+326*a)*trail);g.lineTo(dx,dy);
        g.strokeStyle=palette[k%palette.length];g.lineWidth=size*.7;g.stroke();
      }
      g.translate(dx,dy);g.rotate(angle+a*(k%2?6:-5));
      g.fillStyle=g.strokeStyle=palette[k%palette.length];g.lineWidth=1.1;
      if(shards) {
        const sides=k%5===0?4:3,spin=rand(k+71)*Math.PI*2;
        g.beginPath();
        for(let j=0;j<sides;j++){
          const theta=spin+j*Math.PI*2/sides+rand(k*7+j)*.55;
          const rr=size*(.55+.7*rand(k*11+j));
          if(j)g.lineTo(rr*Math.cos(theta),rr*Math.sin(theta));else g.moveTo(rr*Math.cos(theta),rr*Math.sin(theta));
        }
        g.closePath();
        if(k%4===0){g.strokeStyle=palette[(k+1)%palette.length];g.lineWidth=1.2;g.stroke();}
        else g.fill();
      } else if(k%5===0)g.fillRect(-size*.45,-2*size,size*.9,4*size);
      else {
        g.beginPath();
        if(k%5===1)g.arc(0,0,size,0,Math.PI*2);
        else {
          const sides=[3,4,6][k%5-2];
          for(let j=0;j<sides;j++){
            const theta=j*Math.PI*2/sides;
            if(j)g.lineTo(size*Math.cos(theta),size*Math.sin(theta));else g.moveTo(size,0);
          }
          g.closePath();
        }
        if(k%4===0)g.stroke();else g.fill();
      }
      g.restore();
    };
    const spray=Math.round(shards?10+22*intensity:28+50*intensity);
    if(sprayOn) for(let k=0;k<spray;k++){
      const f=(k+.15)/spray;
      draw(k,age-f*beat,sprayY??lerp(origin,tip,smooth(f)),false);
    }
    if(hit<0 || hit>1.05)return;
    const count=Math.round(shards?14+34*intensity:14+130*intensity);
    for(let k=0;k<count;k++)draw(k+spray,hit,tip,true);
    if(hit<.37) {
      const ring=shards?'#c8d0d8':color;
      g.save();g.globalAlpha=1-hit/.37;g.strokeStyle=ring;g.shadowColor=ring;g.shadowBlur=12;
      if(hit<.073){g.fillStyle=shards?'#e8edf1':'#fff6db';g.beginPath();g.arc(x,tip,(1-hit/.073)*(6+5*intensity),0,Math.PI*2);g.fill();}
      for(let j=0;j<2;j++){
        g.lineWidth=j?1:2.4;g.beginPath();
        g.ellipse(x,tip,3+hit*(118+175*intensity)*(1+j*.28),2+hit*(70+72*intensity),0,0,Math.PI*2);g.stroke();
      }
      g.restore();
    }
  }
  function frame(g,c,facts,t,mode,overview,reduce) {
    // The player and soundtrack keep running while the audience reads the settled overview.
    const clock=t;
    t=Math.min(t,c.overviewAt);
    const rows=facts;
    const W=540,H=960;
    const activeIndex=rows.findLastIndex(r=>r.at<=t);
    const i=c.chartOnly?Math.max(0,activeIndex):activeIndex,n=rows[Math.max(i,0)];
    const sheet=c.dossier?.find(card=>t>=card.at && t<card.end);
    const eventIndex=i,story=n;
    const storyAge=t-story.at;
    const phase=c.phases.find(p=>p.name===n.phase)??c.phases[0];
    const SNAP=.13;
    // Strong moves snap into place at once; ordinary moves reach their close quickly and then wobble at the top.
    const bigMove=!n.marker && (n.intensity??0)>=.5;
    const impactAt=row=>!row?Infinity:(row.intensity??0)>=.5?row.at+SNAP:row.visualHit;
    const age=t-n.at, impact=t-impactAt(n);
    const punched=bigMove && impact>=0 && impact<.65 && !reduce && !!n.delta;
    const span=n.visualHit-n.at;
    const ramp=span>1e-6?clamp(age/span,0,1):(t>=n.at?1:0);
    const movePath=(min,max)=>{
      if(reduce || n.marker || !n.delta) return lerp(n.open,n.close,ramp);
      const moveT=Math.min(.2,Math.max(.09,span*.42));
      const u=clamp(age/moveT,0,1);
      let value=lerp(n.open,n.close,smooth(u));
      if(u>=1){
        const wig=Math.min(span-moveT,.85);
        if(wig>.05){
          const wu=clamp((age-moveT)/wig,0,1);
          const amp=Math.max(.12,Math.min(Math.abs(n.delta)*.14,(max-min)*.06));
          value+=amp*Math.sin(wu*Math.PI*4)*(1-wu)**.75;
        }
      }
      return value;
    };
    const latest=rows.slice(0,i+1).findLast(r=>!r.marker);
    const color=n.marker ? gold : n.delta<0 ? teal : red;
    const prev=rows[i-1];
    const landAge=prev?t-impactAt(prev):Infinity;
    const landing=!reduce && prev && prev.delta && prev.isEvent!==false && landAge>=0 && landAge<.9 ? prev : null;
    const pulseAge=landing?landAge:impact;
    const pulse=(landing||punched) ? Math.cos(pulseAge*21)*Math.exp(-pulseAge*8) : 0;
    const fmt=v=>v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
    const sign=v=>(v>=0?'+':'−')+fmt(Math.abs(v));
    const text=(s,x,y,size,col=white,face=sans,align='left',max=490,bold=600)=>{
      g.font=bold+' '+size+'px '+face;g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';
      g.fillText(String(s),x,y,max);
    };
    const box=(x,y,w,h,fill)=>{g.fillStyle=fill;g.fillRect(x,y,w,h);};
    const line=(x,y,xx,yy,col,width=1)=>{g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.strokeStyle=col;g.lineWidth=width;g.stroke();};
    const face=(x,y,size)=>{
      const img=images[(latest?.delta??1)<0?'down':'up'];
      g.save();g.translate(x+size/2,y+size/2);
      if(!reduce && storyAge>=0 && storyAge<.48 && !story.marker) g.rotate(Math.sin(storyAge*38)*Math.exp(-storyAge*7)*.14);
      box(-size/2-2,-size/2-2,size+4,size+4,color);
      if(img) g.drawImage(img,-size/2,-size/2,size,size);
      else {box(-size/2,-size/2,size,size,'#252832');text(c.person.slice(0,1),0,2,size*.65,gold,serif,'center',size);}
      g.restore();
    };
    g.setTransform(2,0,0,2,0,0);g.globalAlpha=1;box(0,0,W,H,'#090b0f');
    if(i<0) {
      drawMarketOpening(g,c,facts,images,t,reduce,{text,box,line,face});
      return -1;
    }
    const musicalStrength=row=>{
      if(row.isEvent===false) return row.kind==='accent'?.28:.035;
      if(c.rhythm!=='melody')return clamp(row.intensity||0,0,1);
      return row.phraseHead ? .75+.25*row.intensity : row.intensity*(row.stamp?.65:.23);
    };
    const strength=musicalStrength(n),landStrength=landing?musicalStrength(landing):0;
    const maxShake=clamp(c.effects?.shake??19,0,28);
    const activeShock=punched && n.isEvent!==false ? maxShake*(.12+.88*strength)*Math.exp(-impact*7.8):0;
    const landShock=landing ? maxShake*(.12+.88*landStrength)*Math.exp(-landAge*7.8):0;
    const shock=Math.max(activeShock,landShock);
    const P={l:23,r:459,t:281,b:610};
    const pullback=c.afterword?.length ? rows.at(-1).visualHit : c.outro;
    const outro=overview?1:smooth((t-pullback)/(c.overviewAt-c.outro));
    const scroll=i+smooth(clamp(1-(n.visualHit-t)/.24,0,1))-1;
    const right=lerp(Math.max(4.4,scroll+2.1),rows.length+.5,outro);
    const left=lerp(Math.max(-1,right-9),-1,outro);
    const X=k=>lerp(P.l,P.r,(k-left)/(right-left));
    function bounds(idx) {
      const start=Math.max(0,idx-7), visible=rows.slice(start,idx+1).filter(r=>!r.marker);
      const base=visible[0]?.open??latest?.close??c.initialScore;
      const low=Math.min(base,...visible.map(r=>r.low)),high=Math.max(base,...visible.map(r=>r.high));
      const pad=Math.max((high-low)*.2,Math.abs(base)*.07,2);
      return [low-pad,high+pad];
    }
    const a=bounds(Math.max(0,i-1)),b=bounds(i),adjust=reduce?clamp(age/.2,0,1):smooth(clamp(age/(bigMove?SNAP:.16),0,1));
    const min=lerp(lerp(a[0],b[0],adjust),c.score[0]-(c.score[1]-c.score[0])*.04,outro);
    const max=lerp(lerp(a[1],b[1],adjust),c.score[1]+(c.score[1]-c.score[0])*.09,outro);
    const Y=v=>lerp(P.b,P.t,(v-min)/(max-min));
    const baseValue=latest!==n ? latest?.close??c.initialScore :
      bigMove ? lerp(n.open,n.close,smooth(clamp(age/SNAP,0,1))) :
      movePath(min,max);
    const current=baseValue;
    g.canvas.dataset.price=current.toFixed(2);
    const change=latest ? current-latest.open : 0;
    const body=clamp((P.r-P.l)/(right-left)*.57,3,31);
    const kick=shock*.45*Math.sin(pulseAge*68);
    const endX=X(i)+kick,endY=Y(current);
    // The camera snaps in, holds on the peak, then snaps back instead of drifting.
    const zoomEnv=v=>v<0?0:v<.06?smooth(v/.06):v<.6?1:v<.72?1-smooth((v-.6)/.12):0;
    const activeZoom=!reduce && bigMove ? (.12+.22*(n.intensity??0))*zoomEnv(age) : 0;
    const landZoom=landing && (landing.intensity??0)>=.5
      ? (.12+.22*landing.intensity)*zoomEnv(landAge) : 0;
    const closeup=Math.max(activeZoom,landZoom);
    const frameZoom=(1+shock*.0023)*(1+closeup);
    g.canvas.dataset.zoom=frameZoom.toFixed(3);
    const focusRow=landZoom>activeZoom&&landing?landing:n;
    const focusX=clamp(focusRow===n?endX:X(focusRow.index),P.l+95,P.r-42);
    const focusY=clamp(Y(focusRow===n?current:focusRow.close),P.t+95,P.b-105);
    g.save();
    g.translate(Math.sin(pulseAge*76)*shock,Math.sin(pulseAge*63)*shock*.65);
    g.translate(focusX,focusY);g.scale(frameZoom,frameZoom);g.translate(-focusX,-focusY);
    box(P.l,P.t,P.r-P.l,P.b-P.t,'#101219');
    const tick=10**Math.floor(Math.log10(Math.max(1e-8,max-min)/4));
    const step=[1,2,5,10].map(k=>k*tick).find(k=>k>=(max-min)/5)||tick*10;
    for(let j=Math.ceil(min/step);j*step<=max;j++) {
      const y=Y(j*step);line(P.l,y,P.r,y,'#232a34');text(Number((j*step).toFixed(2)),P.r+5,y,12,dim,mono,'left',52);
    }
    const candles=rows.slice(0,i+1).filter(r=>!r.marker);
    const neonStart=c.duration-4.4,neonT=clock-neonStart;
    const neonOn=!!c.neonEnding && outro>.995 && neonT>=0;
    const geo=[];
    g.save();g.beginPath();g.rect(P.l,P.t,P.r-P.l,P.b-P.t);g.clip();
    for(let k=Math.max(0,Math.ceil(left));k<=i;k++) if(k%2===0) line(X(k),P.t,X(k),P.b,'#191e28');
    // A very light guide marks the live column.
    const bandW=clamp(body*2.8,20,36);
    box(endX-bandW/2,P.t,bandW,P.b-P.t,'rgba(208,219,233,.05)');
    for(const window of [20,5]) {
      const prices=[];g.beginPath();
      for(const [k,row] of candles.entries()){
        prices.push(row===n?current:row.close);
        const slice=prices.slice(-window);
        const y=Y(slice.reduce((s,v)=>s+v,0)/slice.length);
        if(!k) g.moveTo(X(row.index),y);else g.lineTo(X(row.index),y);
      }
      g.strokeStyle=window===5?'#e0ae4b':'#91a3c6';g.lineWidth=window===5?1.6:1.2;g.stroke();
    }
    if(mode==='line') {
      g.beginPath();
      candles.forEach((row,k)=>{const x=X(row.index),y=Y(row===n?current:row.close);k?g.lineTo(x,y):g.moveTo(x,y);});
      g.strokeStyle=white;g.lineWidth=2;g.stroke();
    } else for(const row of candles) {
      const active=row===n;
      const cx=X(row.index)+(active?kick:0);
      if(cx<P.l-body || cx>P.r+body)continue;
      const close=active?current:row.close,col=row.delta<0?teal:red;
      const prog=active&&row.close!==row.open?clamp((close-row.open)/(row.close-row.open),0,1):1;
      const highV=active?Math.max(lerp(row.open,row.high,prog),close):row.high;
      const lowV=active?Math.min(lerp(row.open,row.low,prog),close):row.low;
      const top=Y(Math.max(row.open,close)), h=Math.max(1.8,Math.abs(Y(row.open)-Y(close)));
      line(cx,Y(highV),cx,Y(lowV),col,1.5);
      g.save();g.shadowColor=col;g.shadowBlur=active?8+(punched?18*Math.exp(-impact*5):0):1;
      box(cx-body/2,top,body,h,row.delta<0?teal:'#37171c');g.strokeStyle=col;g.lineWidth=active?2.6:1.8;g.strokeRect(cx-body/2,top,body,h);g.restore();
      if(h>5){g.save();g.strokeStyle='rgba(255,255,255,.42)';g.lineWidth=1;line(cx,top+2,cx,top+h-2,g.strokeStyle,1);g.restore();}
      geo.push({cx,top,h,body,col});
    }
    if(!n.marker) {
      g.setLineDash([3,3]);line(endX,endY,P.r,endY,color,1);g.setLineDash([]);
    }
    if(!reduce)for(const row of candles.slice(-12)){
      const burst=impactAt(row),elapsed=t-burst;
      if(!row.delta || elapsed>1.05)continue;
      const x=X(row.index)+(row===n?kick:0),col=row.delta<0?teal:red;
      if(row.isEvent!==false) {
        sparks(g,t-row.at,burst-row.at,row.index,musicalStrength(row),x,Y(row.open),Y(row.close),col,row===n?Y(current):Y(row.close),row===n,body);
      } else if(row.kind==='accent' && elapsed>=0 && elapsed<.15){
        g.save();g.globalAlpha=1-elapsed/.15;g.strokeStyle=col;g.lineWidth=2;
        g.beginPath();g.arc(x,Y(row.close),3+elapsed*50,0,Math.PI*2);g.stroke();g.restore();
      }
    }
    if(neonOn && geo.length){
      const N=geo.length;
      let from=0,to=N;
      if(neonT<2) to=Math.ceil(neonT/2*N);
      else if(neonT<2.4) to=N;
      else from=Math.min(N,Math.ceil((neonT-2.4)/2*N));
      for(let k=0;k<N;k++){
        if(k>=to||k<from)continue;
        const q=geo[k];
        g.save();g.shadowColor=q.col;g.shadowBlur=16;g.strokeStyle=q.col;g.lineWidth=2.4;
        g.strokeRect(q.cx-q.body/2-1.6,q.top-1.6,q.body+3.2,q.h+3.2);
        g.shadowBlur=6;g.strokeStyle='#fff6df';g.lineWidth=.9;
        g.strokeRect(q.cx-q.body/2-1.6,q.top-1.6,q.body+3.2,q.h+3.2);
        g.restore();
      }
    }
    g.restore();
    if(neonOn && neonT>=2){
      const fade=neonT>4.1?Math.max(0,1-(neonT-4.1)/.3):1;
      g.save();g.globalAlpha=fade;
      g.shadowColor='#ffcf7a';g.shadowBlur=18;g.strokeStyle='#ffcf7a';g.lineWidth=2;
      g.strokeRect(P.l-3,P.t-3,P.r-P.l+6,P.b-P.t+6);
      g.shadowBlur=6;g.strokeStyle='#fff3d0';g.lineWidth=.8;
      g.strokeRect(P.l-3,P.t-3,P.r-P.l+6,P.b-P.t+6);
      g.restore();
    }
    const sy=clamp(endY,P.t+10,P.b-10);
    if(!n.marker){box(P.r,sy-9,59,18,color);text(fmt(current),P.r+29,sy,12,'#07100f',mono,'center',55,800);}
    const anchor=n;
    const tagX=anchor?X(anchor.index):endX,tagY=anchor===n?(n.marker?sy:clamp(Y(n.close),P.t+10,P.b-10)):clamp(Y(anchor?.close??current),P.t+10,P.b-10);
    const tag=story.label||story.title;
    g.font='700 18px '+sans;
    const ty=tagY-P.t>62?tagY-48:tagY+22;
    // Keep the latest stamped event readable through the close-up, even if the next event has already begun.
    const stampSlot=r=>(r.intensity??0)>=.5?Math.max(r.visualHit-r.at,1.35):1.18;
    const stampRow=rows.slice(0,i+1).findLast(r=>r.stamp && r.delta && t-r.at<stampSlot(r));
    const stampAge=stampRow?t-stampRow.at:Infinity;
    const stampLife=stampRow?stampSlot(stampRow):0;
    const stampVisible=!!stampRow && stampAge>=0 && stampAge<stampLife;
    const tagLeft=stampVisible && ty<P.t+129 && ty+28>P.t+46 ? P.l+187 : P.l+4;
    const tw=clamp(g.measureText(tag).width+(story.marker?67:130),110,Math.min(325,P.r-tagLeft-4));
    const tx=clamp(tagX-tw*.65,tagLeft,P.r-tw-4);
    const storyColor=story.marker?gold:story.delta<0?teal:red;
    if(tagX>=P.l && !overview && outro<.85){
      line(tagX,sy,clamp(tagX,tx+8,tx+tw-8),ty+(ty<sy?28:0),storyColor,1.4);
      box(tx,ty,tw,28,'#101318');line(tx,ty+28,tx+tw,ty+28,storyColor,2);
      text(tag,tx+8,ty+14,17,white,sans,'left',tw-(story.marker?60:124),750);
      text(yearText(story.year),tx+tw-(story.marker?7:73),ty+14,14,'#b6cce1',mono,'right',39,650);
      if(!story.marker)text(fmt(story.close),tx+tw-6,ty+14,14,storyColor,mono,'right',62,750);
    }
    box(P.l+5,P.t+7,35,35,'#111823');g.strokeStyle=color;g.strokeRect(P.l+5,P.t+7,35,35);
    text(phase.glyph,P.l+22,P.t+24,24,color,serif,'center',32,850);
    // Intersect each career stage with the same horizontal viewport as the candles.
    let k=0;
    while(k<=i){
      const start=k;while(k<=i && rows[k].phase===rows[start].phase)k++;
      const x1=clamp(X(start-.5),P.l,P.r),x2=clamp(X(k-.5),P.l,P.r);
      if(x2-x1<1)continue;
      box(x1,617,x2-x1-1,19,rows[start].phase===n.phase?'#344965':'#202630');
      if(x2-x1>20)text(rows[start].phase,(x1+x2)/2,627,13,white,sans,'center',x2-x1-3);
    }
    let lastLabel=-100;
    for(let j=0;j<=i;j++)if((j===0||rows[j-1].year!==rows[j].year)&&X(j)>=P.l&&X(j)<=P.r&&X(j)-lastLabel>48){
      text(yearText(rows[j].year),X(j),651,11,dim,mono,'center',40);lastLabel=X(j);
    }
    let start=i,end=i;
    while(start>0&&rows[start-1].phase===n.phase)start--;
    while(end+1<rows.length&&rows[end+1].phase===n.phase)end++;
    const stageProgress=clamp((t-rows[start].at)/Math.max(.001,(rows[end+1]?.at??c.overviewAt)-rows[start].at),0,1);
    box(24,671,492,4,'#29323b');box(24,671,492*stageProgress,4,color);
    text(n.phase+'进度  '+Math.round(stageProgress*100)+'%',516,696,15,dim,sans,'right',208);
    text('当前身份',24,692,13,dim);text(phase.role||phase.name,24,726,29,white,serif,'left',375,800);
    text('大事记',24,772,16,'#b5cdf2');
    if(sheet){
      text(sheet.period,516,772,15,dim,mono,'right',230);
      box(24,788,492,132,'#151920');box(24,788,3,132,'#b5cdf2');
      text(sheet.title,37,810,22,white,sans,'left',464,750);
      const lines=sheet.lines;
      for(let j=0;j<lines.length;j++){
        text(lines[j],37,844+j*27,18,'#d3d9df',sans,'left',464,500);
      }
    } else {
    const slide=reduce?1:smooth(storyAge/.20);
    for(let offset=2;offset>=0;offset--){
      const row=facts[eventIndex-offset];if(!row)continue;
      const base=offset===0?809+(1-slide)*8:lerp(offset===1?819:884,offset===1?885:919,slide);
      g.globalAlpha=offset===0?1:offset===1?.62:.37;
      if(!offset){box(24,base-21,492,64,'#151920');box(24,base-21,3,64,storyColor);}
      text(row.date||yearText(row.year),36,base,14,offset?dim:storyColor,mono,'left',81);
      text(row.title,124,base,offset?16:21,white,sans,'left',382,730);
      if(!offset)text(row.detail||row.caption||'',37,base+29,16,'#d3d9df',sans,'left',464,500);
    }
    }
    g.globalAlpha=1;line(24,948,516,948,'#262b35',2);line(24,948,lerp(24,516,t/c.overviewAt),948,'#a2bada',2);
    g.restore();
    face(24,48,55);
    text(c.person,94,67,32,white,serif,'left',205,850);
    text(c.scope||phase.role,95,99,13,dim,sans,'left',185);
    text(yearText(n.year),24,145,46,'#bed6ff',mono,'left',149,750);
    const fullDate=/^\d{4}-\d{2}-\d{2}$/;
    const exactAge=fullDate.test(c.birthDate) && fullDate.test(n.date);
    const years=n.year-c.birthYear-(exactAge && n.date.slice(5)<c.birthDate.slice(5)?1:0);
    const ageLabel=Number.isInteger(c.birthYear)?(exactAge?'':'约')+years+'岁 · ':'';
    text(ageLabel+phase.name,24,186,18,white,sans,'left',236,650);
    const px=516,priceText=fmt(current),priceSize=41*(1+.08*pulse);
    g.font='800 '+priceSize+'px '+mono;
    const priceWidth=Math.min(248,Math.ceil(g.measureText(priceText).width)+21);
    box(px-priceWidth,94,priceWidth,54,n.marker?'#23212b':n.delta<0?'#08322d':'#361517');
    g.save();g.shadowColor=color;g.shadowBlur=7+Math.abs(pulse)*7;
    text(priceText,px-10,122,priceSize,color,mono,'right',priceWidth-16,800);g.restore();
    const pct=latest?.open ? sign(change/Math.abs(latest.open)*100)+'%' : '—';
    text(story.marker?(story.markerLabel||'作品回看'):pct+'   '+sign(change),px,168,17*(1+.12*pulse),color,mono,'right',240,700);
    const prior=rows.slice(0,i).filter(r=>!r.marker);
    const hi=Math.max(c.initialScore,current,...prior.map(r=>r.close)),lo=Math.min(c.initialScore,current,...prior.map(r=>r.close));
    const stats=[['历史最高',fmt(hi)],['历史最低',fmt(lo)],['发行价',fmt(c.initialScore)],
      ['较发行价',c.initialScore?sign((current-c.initialScore)/Math.abs(c.initialScore)*100)+'%':'—']];
    stats.forEach(([name,value],k)=>{
      const x=24+125*k;text(name,x,211,12,dim);text(value,x,232,17,k===3?(current>=c.initialScore?red:teal):white,mono,'left',119,700);
    });
    line(22,247,518,247,'#333c49');
    text('人生指数',24,265,17,white);text('MA5',142,265,13,gold,mono);text('MA20',200,265,13,'#9bb9fa',mono);

    if(stampVisible){
      const alpha=clamp((stampLife-stampAge)/.23,0,1),size=36+(!reduce?5*Math.exp(-stampAge*12):0);
      const stampY=P.t+72,stampColor=stampRow.delta<0?teal:red;
      g.save();g.globalAlpha=alpha;
      const shade=g.createLinearGradient(P.l+4,0,P.l+195,0);
      shade.addColorStop(0,'rgba(12,15,21,.92)');shade.addColorStop(.8,'rgba(12,15,21,.78)');shade.addColorStop(1,'rgba(12,15,21,0)');
      box(P.l+4,stampY-25,191,83,shade);g.shadowColor=stampColor;g.shadowBlur=8;
      text(stampRow.stamp,P.l+10,stampY,size,stampColor,serif,'left',170,900);
      text(stampRow.open?sign(stampRow.delta/Math.abs(stampRow.open)*100)+'%':'—',P.l+11,stampY+34,26,stampColor,mono,'left',162,850);g.restore();
    }
    return activeIndex;
  }
  return {frame,portraits,ready:()=>pending};
})();
