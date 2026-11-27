'use strict';

function drawMarketOpening(g, project, rows, images, time, reduced, {text,box,line,face}) {
  const beat = time / project.beat, base = project.initialScore;
  const openPrice = project.openingPrice ?? base;
  const limit = x => Math.max(0, Math.min(1, x));
  const ink = '#081e29', cream = '#fff0cc', orange = '#ff7650', mint = '#65eed9';
  const serif = '"Songti SC",serif', sans = '"PingFang SC",sans-serif', mono = 'Menlo,monospace';
  const yearText=y=>Number(y)<0?'前'+Math.abs(y):String(y);
  const birth = [project.birthYear==null?'':yearText(project.birthYear),project.birthplace].filter(Boolean).join(' · ');
  const origin = birth ? birth + (project.birthplace ? '出生' : '年') : project.scope;
  const timing=BeatScore.opening, lockBeat=timing.poster+timing.auction;
  const auction = limit((beat-timing.poster)/.25);
  const zoom = reduced ? 1 : 1 + .025 * limit(beat/timing.poster);
  const right = 504;
  // The stamp lands on the auction lock. Its impact shakes the frame, throws debris and beats once.
  const slap = (beat-lockBeat)*project.beat;
  const live = !reduced && beat>=lockBeat && slap<1.4;
  const decay = live ? Math.exp(-slap*6.1) : 0;
  const shakeX = live ? Math.sin(slap*88)*17*decay : 0;
  const shakeY = live ? Math.sin(slap*67+1.3)*11*decay : 0;
  const shakeR = live ? Math.sin(slap*79+.7)*.012*decay : 0;
  const stampX = 270-shakeX*1.6+(live?Math.sin(slap*117)*7*decay:0);
  const stampY = 555-shakeY*1.5+(live?Math.cos(slap*103)*5*decay:0);
  function debris(cx,cy,age) {
    if(!live || age<0 || age>1.1) return;
    const palette=[orange,cream,'#ffd66d',mint];
    for(let k=0;k<78;k++){
      const a=Math.sin(k*37.17+11.3)*.5+.5, b=Math.sin(k*91.7+5.1)*.5+.5;
      const angle=a*Math.PI*2, speed=135+430*b;
      const x=cx+(b-.5)*160+Math.cos(angle)*speed*age;
      const y=cy+(a-.5)*58+(Math.sin(angle)*speed*.8-58)*age+430*age*age;
      const life=.36+.5*b;
      if(age>life) continue;
      const fade=(1-age/life)**1.35, size=(2+2.6*b)*(.45+.55*fade);
      g.save();g.globalAlpha=.88*fade;g.fillStyle=palette[k%palette.length];
      g.translate(x,y);g.rotate(angle+age*(k%2?5:-4));
      if(k%3===0) g.fillRect(-size*.45,-2*size,size*.9,4*size);
      else if(k%3===1) {g.beginPath();g.arc(0,0,size,0,Math.PI*2);g.fill();}
      else {g.beginPath();g.moveTo(0,-size*1.2);g.lineTo(size,size*.8);g.lineTo(-size,size*.8);g.closePath();g.fill();}
      g.restore();
    }
  }
  g.save();
  if(live) {g.translate(270+shakeX,480+shakeY);g.rotate(shakeR);g.translate(-270,-480);}
  if (images.poster) {
    const image=images.poster, cover=zoom+.055+(live?.04*decay:0);
    const scale=Math.max(540/image.width,960/image.height)*cover;
    g.drawImage(image,(540-image.width*scale)/2,(960-image.height*scale)/2,image.width*scale,image.height*scale);
  } else {
    const wash=g.createLinearGradient(0,0,540,960);
    wash.addColorStop(0,'#155661');wash.addColorStop(.58,ink);wash.addColorStop(1,'#803d2e');
    box(0,0,540,960,wash);face(342,143,134);
  }
  const wash=g.createLinearGradient(0,0,410,0);
  wash.addColorStop(0,'rgba(1,21,27,.64)');wash.addColorStop(1,'rgba(1,21,27,0)');
  box(0,0,540,960,wash);
  if (auction<1) {
    g.save();g.globalAlpha=1-auction;
    box(32,95,37,4,orange);text(project.scope||'人物生涯',32,126,19,cream,sans);
    g.font='900 71px '+serif;
    const nameSize=71*Math.min(1,259/Math.max(1,g.measureText(project.person).width));
    text(project.person,29,237,nameSize,cream,serif,'left',259,900);
    text('人生',28,344,94,cream,serif,'left',240,900);
    text('K 线',28,447,100,'#ff8051',serif,'left',232,900);
    box(0,720,540,240,'rgba(4,24,29,.85)');
    text('生涯走势',35,753,19,cream,sans);
    text(yearText(rows[0].year)+' — '+yearText(rows.at(-1).year),right,753,17,cream,mono,'right',200);
    line(35,775,right,775,'#63817e');
    const values=[openPrice,...rows.filter(r=>!r.marker).map(r=>r.close)];
    const min=Math.min(...values),span=Math.max(1,Math.max(...values)-min);
    const x=i=>35+469*i/(values.length-1||1),y=v=>890-89*(v-min)/span;
    const points=(values.length-1)*(reduced?1:.38+.62*limit(beat/3));
    g.beginPath();g.moveTo(x(0),y(openPrice));
    for(let k=1;k<=Math.ceil(points);k++){
      const f=Math.min(1,points-k+1);
      g.lineTo(x(k-1+f),y(values[k-1]+f*(values[k]-values[k-1])));
    }
    g.strokeStyle='#fbb67d';g.lineWidth=3;g.shadowColor=orange;g.shadowBlur=6;g.stroke();
    g.shadowBlur=0;text('人物生涯 · 创意指数',35,928,14,'#d0c7af',sans);
    g.restore();
  }
  if (auction>0) {
    g.save();g.globalAlpha=auction;
    box(0,0,540,960,'rgba(3,22,30,.78)');
    const locked=beat>=lockBeat, u=limit((beat-timing.poster)/timing.auction), clock=9*3600+15*60+Math.round(600*u);
    const phase=t=>Math.sin(t*4.4)+.47*Math.sin(t*8.9+.35);
    const tick=reduced?4:Math.floor(Math.min(time,lockBeat*project.beat)*24)/24;
    const raw=locked||reduced?openPrice:openPrice*(1+.032*(1-u*.65)*phase(tick));
    const color=locked?orange:phase(tick)>=phase(tick-1/24)?orange:mint;
    const clockLabel=[Math.floor(clock/3600),Math.floor(clock/60)%60,clock%60].map(n=>String(n).padStart(2,'0')).join(':');
    text(project.person,33,102,42,cream,serif,'left',316,900);
    text(origin||'人生 K 线',35,147,20,'#f1d8ab',sans);
    line(33,180,507,180,'#8ea29d');
    box(26,254,488,469,'rgba(3,22,30,.94)');
    g.strokeStyle=color;g.lineWidth=1.2;g.strokeRect(26,254,488,469);
    box(26,254,6,39,color);text('开盘集合竞价',49,280,22,cream,sans);
    text(clockLabel,490,280,19,'#d3dfdc',mono,'right',152);
    text(locked?'开盘价':'预计开盘价',270,359,20,'#c6d9d6',sans,'center');
    g.save();g.shadowColor=color;g.shadowBlur=locked?22:13;
    text(raw.toFixed(2),270,445,86,color,mono,'center',442,900);g.restore();
    for(let i=0;i<48;i++){
      const wave=.5+.5*Math.sin(i*1.76+tick*6)*Math.cos(i*.23-tick*3.2);
      const h=9+wave*wave*106+Math.abs(Math.sin(i*3.13+tick))*15;
      box(48+i*9.3,635-h,5.6,h,Math.sin(i*4.04+tick*2)>0?orange:mint);
    }
    line(47,637,493,637,'#667b7b');text(locked?'已 开 盘':'撮 合 中',270,681,17,color,sans,'center');
    if(locked){
      const stampProgress=limit((beat-lockBeat)/timing.stamp);
      const s=stampProgress*timing.stamp*project.beat;
      const thump=reduced?1:1+.26*Math.exp(-slap*8.4)*Math.sin(slap*47+.4);
      if(live && slap<.12){
        const flash=g.createRadialGradient(stampX,stampY,8,stampX,stampY,155);
        flash.addColorStop(0,'rgba(255,244,216,.65)');flash.addColorStop(.45,'rgba(255,150,108,.28)');flash.addColorStop(1,'rgba(255,118,80,0)');
        g.save();g.globalAlpha=1-slap/.12;box(stampX-155,stampY-155,310,310,flash);g.restore();
      }
      g.save();g.translate(stampX,stampY);
      if(!reduced && stampProgress<1){
        for(let k=0;k<3;k++){
          const r=s*235-k*22;
          if(r<3)continue;
          g.globalAlpha=auction*.65*(1-limit(r/175))*(1-stampProgress);g.strokeStyle=cream;g.lineWidth=2;
          g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
        }
      }
      g.globalAlpha=auction;g.rotate(-.10+(live?Math.sin(slap*57)*.055*decay:0));
      g.scale(thump,thump);
      box(-93,-32,186,64,'#502321');g.strokeStyle=orange;g.lineWidth=3;g.strokeRect(-93,-32,186,64);
      text('开 盘',0,1,43,'#ff996c',serif,'center',164,900);g.restore();
    }
    text([birth,'发行价 '+base.toFixed(2)].filter(Boolean).join('   ·   '),270,805,21,cream,sans,'center',476);
    g.restore();
    if(locked) debris(stampX,stampY,slap);
  }
  g.restore();
}
