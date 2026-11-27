'use strict';

const BeatScore = (() => {
  const beatLength = bpm => 60 / bpm;
  const opening = Object.freeze({poster:4, auction:3, stamp:1, hold:1});
  const ending = Object.freeze({pullback:2, hold:16});
  function dateKey(event) {
    if (!event.date) return '';
    const key = String(event.date);
    if (!/^\d{4}-\d\d(?:-\d\d)?$/.test(key) || +key.slice(0,4)!==event.year)
      throw Error('date 请用与 year 一致的 YYYY-MM 或 YYYY-MM-DD。');
    const iso = key.length===7 ? key+'-01' : key;
    const parsed = new Date(iso+'T00:00:00Z');
    if (!Number.isFinite(+parsed) || parsed.toISOString().slice(0,10)!==iso) throw Error('日期无效：'+key);
    return key;
  }
  function ordered(events) {
    const sorted=[...events].sort((a,b)=>a.year-b.year);
    for(let i=0;i<sorted.length;) {
      let j=i+1;
      while(j<sorted.length && sorted[j].year===sorted[i].year) j++;
      const known=sorted.slice(i,j).filter(event=>dateKey(event)).sort((a,b)=>a.date.localeCompare(b.date));
      let k=0;
      for(let pos=i;pos<j;pos++) if(sorted[pos].date) sorted[pos]=known[k++];
      i=j;
    }
    return sorted;
  }
  function convertArchive(data) {
    if(!Array.isArray(data.nodes) || !data.start || !data.end) return data;
    return {profile:'beat',person:data.person,birthYear:data.start.year,initialScore:data.start.score,
      phases:[{name:'生平',glyph:'记',role:data.scope||'生平纪事'}],
      events:[...data.nodes.map(n=>({...n,title:n.event,detail:n.score_reason,phase:'生平'})),
        {year:data.end.year,title:data.end.event,phase:'生平',detail:'生平回看'}]};
  }
  function compile(input) {
    const data=convertArchive(input);
    if(data.profile!=='beat') return data;
    const bpm=data.bpm??112.5, beat=beatLength(bpm);
    if(!Number.isFinite(bpm)||bpm<40||bpm>240) throw Error('bpm 须为 40–240。');
    if(!Array.isArray(data.events)||!data.events.length || !Array.isArray(data.phases)||!data.phases.length)
      throw Error('节拍配置需要 events 与 phases。');
    const names=new Set(data.phases.map(p=>p.name));
    if(names.size!==data.phases.length || data.phases.some(p=>!p.name||typeof p.glyph!=='string'||Array.from(p.glyph).length!==1))
      throw Error('每个阶段须有唯一名称和一个汉字。');
    const initialScore=data.initialScore??100;
    // A new issue opens near its offer price, but not exactly on it. Pin with openingPrice when a take must be repeatable.
    const openingPrice=Number.isFinite(data.openingPrice)?data.openingPrice:
      Math.round(initialScore*(1+(Math.random()*2-1)*.035)*100)/100;
    const openingBeats=data.chartOnly ? 0 : opening.poster+opening.auction+opening.stamp+opening.hold;
    const melody=data.rhythm==='melody';
    const user=data.rhythm==='user';
    const durations=melody?[1,2,3,4,6,8,16]:[2,4,6,8,16];
    const accentBeat=melody?BeatMusic.melodyBeat:BeatMusic.drumBeat;
    // The first event is announced on the first accent after the opening.
    // User taps are measured from the loop body (recording beat 32); start the music there so taps land on the drums.
    const musicStartBeat=user?32:accentBeat(0)-openingBeats;
    // User-marked drum points (loop-body seconds) become the accent grid: every point carries
    // at least one candle and extra candles subdivide the gap between two points.
    let userAt=null, userHead=null;
    if(user){
      const raw=data.userBeats??(typeof window!=='undefined'?window.lifeKUserBeats:null);
      if(!Array.isArray(raw)||!raw.length||raw.some((v,i)=>!Number.isFinite(v)||v<0||(i&&v<=raw[i-1])))
        throw Error('userBeats 须为递增的非负秒数数组（或载入 音效/用户鼓点.js）。');
      const openingSec=openingBeats*beat;
      let points=raw.filter(v=>v>=openingSec);
      if(!points.length) throw Error('userBeats 须包含开盘之后的标记点。');
      const total=data.events.length;
      // Use a contiguous prefix of the marked body points so no scheduled point is left empty;
      // extra events subdivide the gap between two points.
      if(total<points.length) points=points.slice(0,total);
      const base=Math.floor(total/points.length), rem=total%points.length;
      userAt=[];userHead=[];
      for(let p=0;p<points.length;p++){
        const count=base+(p<rem?1:0);
        const from=points[p];
        const to=points[p+1]??(points[p]+(points[p]-points[p-1]||2*beat));
        for(let k=0;k<count;k++){userAt.push(from+(to-from)*k/count);userHead.push(k===0);}
      }
    }
    let ticks=openingBeats, previous=openingPrice, rangeMin=Math.min(initialScore,openingPrice),rangeMax=Math.max(initialScore,openingPrice);
    const dossier=[];
    const entryAt=tick=>Math.max(0,Math.round((accentBeat(tick-openingBeats)-musicStartBeat)*beat*30)/30);
    function insertCards(cards) {
      for(const card of cards??[]) {
        if(!card.title || !card.period || !Array.isArray(card.lines) || !card.lines.length ||
           !Number.isInteger(card.beats) || card.beats<4 || card.beats%2) throw Error('档案页需要标题、年代、段落及偶数拍阅读时间。');
        const at=entryAt(ticks);
        ticks+=card.beats;
        dossier.push({...card,at,end:entryAt(ticks)});
      }
    }
    const events=ordered(data.events).map((row,index)=>{
      if(!user) insertCards(row.before);
      const phase=row.phase??data.phases[0].name;
      if(!names.has(phase)) throw Error('未知阶段：'+phase);
      const weight=row.beats??(row.stamp?6:4);
      if(!user && !durations.includes(weight)) throw Error('beats 可选：'+durations.join('、')+'。');
      const elapsed=ticks-openingBeats;
      const phraseHead=user?userHead[index]:(melody && elapsed%16===0);
      // The event is announced on this accent; its candle then grows until the next accent.
      const at=user?userAt[index]:entryAt(ticks), hit=at;
      ticks+=weight;
      const visualHit=user?(userAt[index+1]??at+4*beat):entryAt(ticks);
      if(row.close===undefined) return {...row,phase,beats:weight,at,hit,visualHit,phraseHead};
      const open=row.open??previous;
      // Real candles show a high-low shadow beyond the body. Without explicit OHLC, derive a seeded, asymmetric wick.
      const jump=Math.abs(row.close-open);
      const rand=k=>{const v=Math.sin((index+1)*12.9898+(k+1)*78.233)*43758.5453;return v-Math.floor(v);};
      const wick=Math.max(jump*.6,Math.abs(row.close)*.01);
      const low=row.low??Math.min(open,row.close)-wick*(.5+.55*rand(1));
      const high=row.high??Math.max(open,row.close)+wick*(.5+.55*rand(2));
      rangeMin=Math.min(rangeMin,low);rangeMax=Math.max(rangeMax,high);
      previous=row.close;
      return {...row,phase,beats:weight,at,hit,visualHit,phraseHead,open,low,high};
    });
    const last=events.at(-1);
    if(!user) insertCards(data.afterword);
    const outro=user?last.visualHit:(data.afterword?.length ? dossier.at(-1).end :
      last.close===undefined ? (melody ? last.at : ticks*beat) : last.visualHit);
    const overviewAt=outro+ending.pullback*beat;
    const duration=overviewAt+ending.hold*beat;
    return {...data,bpm,beat,musicStartBeat,initialScore,openingPrice,events,dossier,years:[events[0].year-1,events.at(-1).year+1],
      score:[rangeMin-1,rangeMax+1],duration,outro,overviewAt};
  }

  return {compile,convertArchive,opening};
})();
