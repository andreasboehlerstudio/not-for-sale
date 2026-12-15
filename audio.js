// A dry source and a single stereo room shared by all three installations.
// Both the noise and the impulse response are generated locally on first use.
let ctx, master, room, noiseBuffer, pianoBus, limiter;
let audible=false, foot=0, chord=0;
const random=(lo,hi)=>lo+Math.random()*(hi-lo);

function makeRoom() {
  const rate=ctx.sampleRate;
  noiseBuffer=ctx.createBuffer(1,Math.ceil(rate*1.6),rate);
  const samples=noiseBuffer.getChannelData(0);
  for(let i=0;i<samples.length;i++) samples[i]=random(-1,1);

  // Narrow, unequal first reflections off the two plaster walls, then a soft
  // high-frequency roll-off in the diffuse tail. No feedback loop.
  const ir=ctx.createBuffer(2,Math.ceil(.79*rate),rate);
  for(let side=0;side<2;side++) {
    const data=ir.getChannelData(side);
    let previous=0;
    for(let i=Math.floor(.038*rate);i<data.length;i++) {
      previous=previous*.63+random(-1,1)*.37;
      data[i]=previous*.017*Math.exp(-i/(rate*.145));
    }
    const taps=side?[.023,.033,.059,.096]:[.017,.041,.067,.088];
    taps.forEach((time,i)=>{data[Math.floor(time*rate)]+=[.17,-.12,.10,.063][i]});
  }
  const reverb=ctx.createConvolver();
  reverb.normalize=false;
  reverb.buffer=ir;
  room=ctx.createGain();
  pianoBus=ctx.createGain();
  pianoBus.connect(room);
  limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-10;
  limiter.ratio.value=5;
  limiter.knee.value=6;
  limiter.attack.value=.003;
  limiter.release.value=.15;
  master=ctx.createGain();
  master.gain.value=0;
  room.connect(limiter);
  room.connect(reverb).connect(limiter);
  limiter.connect(master).connect(ctx.destination);
}

export function enableSound(enabled) {
  if(enabled && !ctx) {
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio) return false;
    try { ctx=new Audio(); makeRoom(); }
    catch { ctx?.close?.(); ctx=null; return false; }
  }
  audible=Boolean(enabled && ctx);
  if(!ctx) return false;
  if(audible && ctx.state!=='running') ctx.resume().catch(()=>{});
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(audible ? .45 : 0,ctx.currentTime,.005);
  return audible;
}

// Original eight-beat funeral miniature. The pianist receives one cue per
// beat. Nothing loops or keeps playing while the game is paused.
const chords=[
  [146.83,349.23,440], [220,329.63,523.25], [130.81,329.63,392],
  [196,293.66,349.23], [116.54,293.66,440], [174.61,261.63,392],
  [110,220,329.63], [164.81,277.18,392]
];

export function sound(kind) {
  if(!audible || !ctx) return;
  const now=ctx.currentTime;
  const pan=kind==='piano' ? -.36 : kind==='camera' ? .27 :
    kind==='step' ? ((foot++%2) ? -.105 : .105) : kind==='glass' ? random(-.28,.28) : 0;
  // Close sounds bypass the gallery reflections but still hit the same
  // compressor and mute control as every other effect.
  const close=kind==='obituary'||kind==='heart';
  let out=close ? limiter : kind==='piano' ? pianoBus : room;
  if(pan && ctx.createStereoPanner) {
    const panner=ctx.createStereoPanner();
    panner.pan.value=pan;
    panner.connect(out);
    out=panner;
  }
  function envelope(source,start,length,level,attack) {
    const amp=ctx.createGain();
    amp.gain.setValueAtTime(0,start);
    amp.gain.linearRampToValueAtTime(level,start+attack);
    amp.gain.exponentialRampToValueAtTime(.00005,start+length);
    source.connect(amp).connect(out);
  }
  function tone(hz,length,level,offset=0,end=hz,attack=.003) {
    const osc=ctx.createOscillator(), start=now+offset;
    osc.frequency.setValueAtTime(hz,start);
    if(end!==hz) osc.frequency.exponentialRampToValueAtTime(end,start+length);
    envelope(osc,start,length,level,attack);
    osc.start(start);
    osc.stop(start+length+.004);
  }
  function noise(hz,length,level,offset=0,q=.8,attack=.002) {
    const src=ctx.createBufferSource(), shape=ctx.createBiquadFilter(), start=now+offset;
    src.buffer=noiseBuffer;
    shape.type='bandpass'; shape.frequency.value=hz; shape.Q.value=q;
    src.connect(shape);
    envelope(shape,start,length,level,attack);
    src.start(start,random(0,.41),length);
  }

  if(kind==='step' || kind==='land' || kind==='jump') {
    const land=kind==='land', lift=kind==='jump';
    const pitch=random(.92,1.08), weight=land ? 1.47 : lift ? .66 : random(.82,1);
    tone(153*pitch,.16,.32*weight,0,66*pitch);
    tone(252*pitch,.07,.092*weight,.004,163);
    noise(426*pitch,.135,.52*weight,0,.68);
    noise(1700*pitch,.064,.26*weight,.008,1.12);
    noise((lift?2670:1130)*pitch,lift ? .21 : .109,.25*weight,.059,.86,.011);
    if(land) {
      tone(99,.36,.33,.041,40);
      noise(810,.25,.54,.055,.5);
    }
  } else if(kind==='heart') {
    // One lub-dub. A shorter, higher second pulse and a little chest noise
    // keep the pair distinct even on speakers that roll off the bass.
    const tuning=random(.975,1.025), second=random(.182,.199);
    tone(78*tuning,.32,.4,0,51,.014);
    tone(148*tuning,.17,.126,.008,101,.01);
    noise(193,.155,.54,.003,.98,.014);
    tone(89*tuning,.225,.326,second,60,.009);
    tone(172*tuning,.128,.103,second+.004,116,.007);
    noise(237,.127,.37,second,.9,.008);
  } else if(kind==='burial') {
    // A descending harp flourish in the pianist's D minor, interrupted by
    // two damped resonances of the box and a scattering of flower stems.
    const notes=[1174.66,880,698.46,587.33,440,349.23,293.66];
    notes.forEach((f,i)=>{
      const t=i*(.068-.0036*i), level=.092+.009*i;
      tone(f,.52,level,t,f,.004);
      tone(f*2.003,.26,level*.34,t);
      tone(f*3.017,.14,level*.105,t);
      noise(3400,.037,.064,t,1.5);
    });
    tone(113,.41,.39,.346,64,.009);
    tone(194,.235,.172,.349,138,.005);
    noise(345,.266,.86,.346,.64,.006);
    noise(856,.084,.29,.352,1.65);
    tone(128,.153,.102,.456,92);
    for(let i=0;i<9;i++){
      const t=.337+i*.035+random(0,.024);
      noise(random(1750,4600),random(.095,.167),.21-i*.016,t,1.28,.014);
    }
  } else if(kind==='resurrection') {
    // A backwards breath. Two noise bands open like vowels, then close
    // almost together, leaving a short swish for the first running step.
    const breath=(from,to,level,q,peak)=>{
      const src=ctx.createBufferSource(), shape=ctx.createBiquadFilter(), amp=ctx.createGain();
      src.buffer=noiseBuffer;
      shape.type='bandpass'; shape.Q.value=q;
      shape.frequency.setValueAtTime(from,now);
      shape.frequency.exponentialRampToValueAtTime(to,now+peak);
      amp.gain.setValueAtTime(.008,now);
      amp.gain.exponentialRampToValueAtTime(level,now+peak);
      amp.gain.exponentialRampToValueAtTime(.00005,now+peak+.246);
      src.connect(shape).connect(amp).connect(out);
      src.start(now,random(0,.4),peak+.25);
    };
    breath(250,1080,1.08,.88,.177);
    breath(1030,2860,.66,2.13,.205);
    tone(104,.33,.079,.014,208,.168);
    noise(3960,.213,.163,.193,.84,.019);
  } else if(kind==='obituary') {
    // Felt pad and rubber face hit the newspaper first. A small recoil of
    // the handle and a sheet settling on the desk follow the sharp crack.
    noise(1270,.098,1.34,0,.57,.001);
    noise(4860,.044,.69,.002,.83,.001);
    tone(224,.149,.584,0,99,.001);
    tone(423,.084,.245,.002,260,.001);
    tone(169,.071,.149,.067,253);
    noise(2330,.161,.32,.054,.78,.021);
  } else if(kind==='piano') {
    pianoBus.gain.cancelScheduledValues(now);
    pianoBus.gain.setTargetAtTime(1,now,.004);
    const notes=chords[chord++%chords.length];
    notes.forEach((f,i)=>{
      const velocity=random(.87,1.06)*[.19,.093,.132][i];
      const d=[0,.035,.09][i];
      tone(f,1.12,velocity,d,f,.008);
      tone(f*1.003,.94,velocity*.36,d,f*1.003,.009);
      tone(f*2.002,.63,velocity*.44,d);
      tone(f*3.012,.33,velocity*.14,d);
      tone(f*4.03,.22,velocity*.07,d);
    });
    noise(1510,.086,.051);
  } else if(kind==='camera') {
    for(const t of [0,.068]) {
      noise(1700,.047,.53,t,1.4);
      noise(4740,.054,.24,t+.009);
      tone(574,.043,.125,t,314);
    }
    noise(3020,.15,.13,.099,3);
  } else if(kind==='glass') {
    pianoBus.gain.setTargetAtTime(0,now,.025);
    const f=random(1190,1530);
    tone(f,.44,.155);
    tone(f*1.61,.53,.095);
    tone(f*2.73,.27,.055);
    noise(5240,.135,.28);
    for(let i=0;i<7;i++) {
      const t=random(.025,.25);
      tone(random(2010,4830),random(.077,.25),.068*(1-3*t),t);
      noise(3910,.035,.103,t);
    }
  } else if(kind==='crash') {
    tone(173,.57,.54,0,39);
    tone(74,.86,.39,.042,32);
    noise(220,.93,1.14,0,.51);
    noise(1380,.48,.72,.01,.62);
    for(let i=0;i<10;i++) {
      const t=random(.047,.69);
      noise(random(650,2840),.18,.4*(1-t),t);
      tone(random(150,520),.17,.13*(1-t),t,98);
    }
  } else if(kind==='clap') {
    noise(random(1180,1510),.089,.24,0,.91);
    noise(random(3120,3910),.038,.155,.003);
    noise(970,.117,.037,.039);
  } else if(kind==='cheer') {
    // Restrained gallery applause, staggered rather than a single clap.
    for(let i=0;i<32;i++) {
      const t=random(0,1.02), v=random(.19,.46)*(1-t*.58);
      noise(random(880,2360),.132,v,t,.84);
      noise(random(3060,4520),.047,v*.54,t+.004);
    }
    noise(820,1.14,.12,0,.71,.18);
  } else if(kind==='coin'||kind==='bell') {
    const f=kind==='coin'?960:680;
    tone(f,.33,.24); tone(f*1.5,.67,.193,.068); tone(f*2.99,.23,.033,.065);
  } else if(kind==='fail') {
    tone(284,.45,.24,0,124); tone(145,.45,.16,.13,78);
  } else if(kind==='wipe'||kind==='paper') {
    noise(kind==='wipe'?970:2600,.24,.21,0,.9,.047);
    noise(4400,.094,.069,.096);
  } else if(kind==='tick') tone(990,.042,.118,0,870);
  else tone(480,.085,.202,0,148);
}
