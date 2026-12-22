import config from './runtime-config.mjs';
import {createGate, FADE_MS, fadeLevel, clamp, shouldFade, soundtrackConfig} from './welcome-core.mjs';
const $ = id => document.getElementById(id);
const gate = createGate(), ready=$('ready'), proceed=$('proceed'), skip=$('skip'), status=$('status'), motion=$('motion');
const music=$('music'), sound=$('sound'), volume=$('volume'), media= soundtrackConfig(config,location);
let level=clamp(Number(volume.value)/100), ctx, gain, departureTimer, fadeFrame, pendingPlay=false;
ready.addEventListener('change',()=>{gate.ready(ready.checked);proceed.disabled=gate.state!=='ready';});
function sync() {
  const playing=!music.paused&&!music.ended;
  $('sound-icon').textContent=playing?'Ⅱ':'▶';
  sound.setAttribute('aria-label',playing?'Pause soundtrack':'Play soundtrack');
  $('sound-status').textContent=music.error?'Audio unavailable':playing?'Now playing':'Play music';
}
async function unlockGain() {
  try {
    if (!ctx) {
      const Audio=window.AudioContext||window.webkitAudioContext;
      if (!Audio) return;
      ctx=new Audio();
      gain=ctx.createGain();gain.gain.value=level;
      ctx.createMediaElementSource(music).connect(gain).connect(ctx.destination);
      music.volume=1;
    }
    if(ctx.state==='suspended') await ctx.resume();
  } catch { /* Native volume remains a fallback where supported. */ }
}
function setLevel(value){ level=clamp(value); if(gain)gain.gain.value=level;else try{music.volume=level;}catch{} }
async function play(gesture=false){
  if(!media||pendingPlay||gate.state==='departing')return;
  pendingPlay=true;
  try{
    // The play request must occur during a real gesture when autoplay is blocked.
    if(gesture)void unlockGain();
    await music.play();
    if(gate.state==='departing')music.pause();
  } catch { $('sound-status').textContent='Tap Play to listen'; }
  finally{pendingPlay=false;sync();}
}
if(media){
  $('track-title').textContent=media.title;$('track-artist').textContent=media.artist;
  $('artist-credit').textContent=media.credit;
  if(media.logo){const logo=$('artist-logo');logo.src=media.logo;logo.alt=media.artist;logo.hidden=false;logo.addEventListener('error',()=>{logo.hidden=true;});}
  for(const item of media.links){const a=document.createElement('a');a.textContent=item.label;a.href=item.url;a.rel='noopener noreferrer';a.target='_blank';$('artist-links').append(a);}
  music.src=media.source;music.loop=media.loop;setLevel(level);$('soundtrack').hidden=false;$('artist').hidden=false;
  if(media.autoplay)void play();
}
music.addEventListener('play',sync);music.addEventListener('pause',sync);music.addEventListener('ended',sync);
music.addEventListener('error',()=>{sound.disabled=true;sync();});
sound.addEventListener('click',()=>{if(gate.state==='departing')return;if(!music.paused)music.pause();else void play(true);});
volume.addEventListener('input',()=>setLevel(Number(volume.value)/100));
motion.setAttribute('aria-pressed',String(matchMedia('(prefers-reduced-motion: reduce)').matches));
if(motion.getAttribute('aria-pressed')==='true'){document.body.classList.add('paused');motion.textContent='Resume animation';}
motion.addEventListener('click',()=>{
  const pause=motion.getAttribute('aria-pressed')!=='true';
  motion.setAttribute('aria-pressed',String(pause));motion.textContent=pause?'Resume animation':'Pause animation';
  document.body.classList.toggle('paused',pause);document.body.classList.toggle('motion-allowed',!pause);
});
let left=false;
function leave(){if(left)return;left=true;clearTimeout(departureTimer);cancelAnimationFrame(fadeFrame);music.pause();location.assign('/');}
function depart(){
  proceed.disabled=true;ready.disabled=true;sound.disabled=true;volume.disabled=true;
  const playing=!music.paused&&!music.ended;
  if(!shouldFade({playing,level,error:music.error})){leave();return;}
  const started=performance.now(),initial=level;
  proceed.classList.add('departing');$('proceed-label').textContent='Entering Nyayas';
  status.textContent='Fading the soundtrack…';
  // Web Audio is preferred (including mobile). Native volume is a fallback.
  if(gain&&ctx?.state==='running'){
    const now=ctx.currentTime;gain.gain.cancelScheduledValues(now);gain.gain.setValueAtTime(initial,now);gain.gain.linearRampToValueAtTime(0,now+FADE_MS/1000);
  }else{
    const tick=()=>{try{music.volume=fadeLevel(initial,performance.now()-started);}catch{}if(!left)fadeFrame=requestAnimationFrame(tick);};
    tick();
  }
  departureTimer=setTimeout(leave,FADE_MS);
}
proceed.addEventListener('click',()=>{if(gate.proceed())depart();});
skip.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();if(gate.skip()){music.pause();leave();}});
window.addEventListener('pagehide',()=>{clearTimeout(departureTimer);cancelAnimationFrame(fadeFrame);music.pause();});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
