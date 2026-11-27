'use strict';

const BeatMusic = (() => {
  const loopBeats = 128;
  const nativeBeat = 68.1003958333 / loopBeats;
  // Actual kick/snare attacks in the drum stem. The first 32 beats include a drum break.
  const phraseStart = 32, phraseBeats = loopBeats-phraseStart;
  const drumMs = [
    17032,17830,19426,20212,21288,22086,23956,24468,25544,26343,27938,28724,
    29801,30854,31916,32980,34057,34855,36451,37236,38313,39111,40973,41492,
    42569,43368,44964,45750,46826,47878,48934,49998,51074,51873,53468,54254,
    55331,56129,57991,58510,59595,60385,61981,62766,63843,64896,65952,67014
  ];
  function drumBeat(elapsedTicks) {
    const slot=8+elapsedTicks/2;
    return Math.floor(slot/drumMs.length)*phraseBeats + drumMs[slot%drumMs.length]/(1000*nativeBeat);
  }
  // Attacks of pitched notes in the same recording. Slot 10 begins the repeated hook.
  const melodyMs = [
    17044,18352,19154,20478,21020,22612,23406,24738,25562,26862,27666,28988,
    29822,30586,31940,32848,34072,35378,36180,37108,38334,39634,40430,41360,
    42584,43888,44690,45618,46848,48144,48954,49866,51086,51856,53194,54124,
    55340,56652,57450,58778,59602,60912,61710,62638,64094,65164,65972,66886
  ];
  // Pitched attacks between the existing anchors, measured on the same recording.
  const melodyPickupMs = [
    17558,18612,19706,20740,21814,22870,23930,24996,26066,27124,28212,29254,
    30322,31384,32448,33504,34582,35638,36736,37764,38840,39896,40986,42022,
    43092,44150,45248,46278,47352,48410,49464,50520,51596,52654,53748,54782,
    55856,56912,57970,59040,60112,61168,62230,63296,64374,65426,66482,67538
  ];
  function melodyBeat(elapsedTicks) {
    const slot=10+Math.floor(elapsedTicks/2);
    const attacks=elapsedTicks%2===0?melodyMs:melodyPickupMs;
    return Math.floor(slot/attacks.length)*phraseBeats + attacks[slot%attacks.length]/(1000*nativeBeat);
  }
  const mixGain = 0.64;
  const cache = new WeakMap();

  function decode(context, encoded) {
    const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    return context.decodeAudioData(bytes.buffer);
  }

  function prepare(context) {
    if (!cache.has(context)) {
      cache.set(context, decode(context, window.lifeKMusicLoop).catch(error => {
        cache.delete(context);
        throw error;
      }));
    }
    return cache.get(context);
  }

  function schedule(context, loop, buffers, project, rows, destination, start, offset=0, speed=1, accents=true) {
    const beat = project.beat ?? 60 / 112.5;
    const remaining = project.duration - offset;
    const sources = [];
    const music = context.createBufferSource();
    const gain = context.createGain();
    music.buffer = loop;
    music.loop = true;
    // Map animation time back into the 128-beat recording, including seeks and speed changes.
    const rate = loop.duration / (loopBeats * beat);
    music.playbackRate.value = rate * speed;
    const end = start + remaining / speed;
    const fade = Math.min(remaining, beat);
    gain.gain.setValueAtTime(mixGain * fade / beat, start);
    gain.gain.setValueAtTime(mixGain * fade / beat, end - fade / speed);
    gain.gain.linearRampToValueAtTime(0, end);
    music.connect(gain).connect(destination);
    const first=project.profile==='beat'?phraseStart:0, span=loopBeats-first;
    const phase=offset/beat+(project.musicStartBeat??0)-first;
    music.loopStart=first*loop.duration/loopBeats;
    music.loopEnd=loop.duration;
    music.start(start, music.loopStart+((phase%span+span)%span)*loop.duration/loopBeats);
    music.stop(end);
    sources.push(music);
    if (accents) {
      // Duck the bed under each big-move bell so the strike reads clearly.
      const bells = rows.filter(row => row.delta && (row.intensity ?? 0) >= .5 && row.hit >= offset);
      for (const row of bells) {
        const at = start + (row.hit - offset) / speed;
        gain.gain.setValueAtTime(mixGain, Math.max(start, at - .02));
        gain.gain.linearRampToValueAtTime(mixGain * .3, at + .03);
        gain.gain.setValueAtTime(mixGain * .3, at + .35);
        gain.gain.linearRampToValueAtTime(mixGain, at + .8);
      }
      for (const row of rows) {
        if (!row.delta || row.hit < offset) continue;
        const big = (row.intensity ?? 0) >= .5 && buffers[2];
        const voice = context.createBufferSource(), volume = context.createGain();
        voice.buffer = big ? buffers[2] : buffers[row.delta > 0 ? 0 : 1];
        if (big) volume.gain.value = .95 * (project.effects?.volume ?? .83);
        else {
          volume.gain.value = (.075 + .42 * row.intensity ** 1.15) * (project.effects?.volume ?? .83);
          if(project.rhythm==='melody') volume.gain.value *= row.phraseHead || row.stamp ? .30 : .08;
        }
        voice.connect(volume).connect(destination);
        // Skip the encoded lead-in so the audible cue attacks with the music.
        voice.start(start + (row.hit - offset) / speed, big ? 0 : row.delta>0 ? .024 : .022);
        sources.push(voice);
      }
    }
    return () => {
      for (const source of sources) {
        try { source.stop(); } catch {}
        source.disconnect();
      }
      gain.disconnect();
    };
  }

  async function offline(project, rows, accents=true) {
    const sr = 48000, context = new OfflineAudioContext(1, Math.round(project.duration * sr), sr);
    const [loop, rise, fall, bell] = await Promise.all([
      prepare(context), decode(context, window.lifeKSoundAssets.rise), decode(context, window.lifeKSoundAssets.fall),
      decode(context, window.lifeKSoundAssets.bell)
    ]);
    schedule(context, loop, [rise, fall, bell], project, rows, context.destination, 0, 0, 1, accents);
    return (await context.startRendering()).getChannelData(0);
  }
  return {prepare, schedule, offline, drumBeat, melodyBeat};
})();
