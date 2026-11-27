'use strict';

function createVideoFramer(source) {
  const frame=document.createElement('canvas');
  frame.width=1080;
  frame.height=1920;
  const context=frame.getContext('2d',{alpha:false});
  const border=48;
  const innerWidth=frame.width-2*border;
  const innerHeight=frame.height-2*border;
  const scale=Math.min(innerWidth/source.width,innerHeight/source.height);
  const width=Math.round(source.width*scale),height=Math.round(source.height*scale);
  const x=Math.floor((frame.width-width)/2),y=Math.floor((frame.height-height)/2);
  context.fillStyle='#000000';
  context.fillRect(0,0,frame.width,frame.height);
  context.imageSmoothingQuality='high';
  return {
    canvas:frame,
    draw() {
      // Extend only the scene background into the small gap left by fitting the full 9:16 composition.
      context.drawImage(source,0,0,source.width,1,border,border,innerWidth,y-border);
      context.drawImage(source,0,source.height-1,source.width,1,border,y+height,innerWidth,frame.height-border-y-height);
      context.drawImage(source,x,y,width,height);
      return frame;
    }
  };
}

function pcmWave(signal,sampleRate) {
  const header=new ArrayBuffer(44), view=new DataView(header);
  function word(at,s){for(let i=0;i<s.length;i++)view.setUint8(at+i,s.charCodeAt(i));}
  word(0,'RIFF');view.setUint32(4,36+signal.length*2,true);word(8,'WAVE');word(12,'fmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);view.setUint16(32,2,true);
  view.setUint16(34,16,true);word(36,'data');view.setUint32(40,signal.length*2,true);
  const samples=Int16Array.from(signal,x=>Math.round(Math.max(-1,Math.min(1,x))*32767));
  return new Blob([header,samples],{type:'audio/wav'});
}

window.renderBeatMovie=async function(data) {
  load(data);
  if(config.profile!=='beat')throw Error('批量入口使用节拍配置；旧秒点项目可在网页回放。');
  await Tape.ready();
  state.overview=false;state.mode='candles';
  const frames=Math.round(config.duration*30),parts=[];
  const framer=createVideoFramer(canvas);
  let failure;
  const options={codec:'avc1.42002a',width:1080,height:1920,bitrate:6500000,
    framerate:30,latencyMode:'realtime',avc:{format:'annexb'}};
  if(!(await VideoEncoder.isConfigSupported(options)).supported)throw Error('浏览器需要支持 WebCodecs H.264 编码。');
  const encoder=new VideoEncoder({output(chunk){
    const bytes=new Uint8Array(chunk.byteLength);chunk.copyTo(bytes);parts.push(bytes);
  },error(error){failure=error;}});
  const wav=pcmWave(await BeatMusic.offline(config,nodes),48000);
  try{
    encoder.configure(options);
    for(let frame=0;frame<frames;frame++){
      selectTime(frame/30);
      const stamp=Math.round(frame*1e6/30);
      const video=new VideoFrame(framer.draw(),{timestamp:stamp,duration:Math.round((frame+1)*1e6/30)-stamp});
      try{encoder.encode(video,{keyFrame:frame%60===0});}finally{video.close();}
      if(encoder.encodeQueueSize>10)await encoder.flush();
      if(failure)throw failure;
    }
    await encoder.flush();
  }finally{if(encoder.state!=='closed')encoder.close();}
  if(failure)throw failure;
  selectTime(config.duration);
  return {video:new Blob(parts),audio:wav,frames,duration:config.duration};
};
