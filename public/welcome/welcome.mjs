import config from './runtime-config.mjs';
import {createGate, FADE_MS, fadeLevel, clamp, shouldFade, soundtrackConfig} from './welcome-core.mjs';
const $ = id => document.getElementById(id);
const gate = createGate(), ready=$('ready'), proceed=$('proceed'), skip=$('skip'), status=$('status'), motion=$('motion');
const music=$('music'), sound=$('sound'), volume=$('volume'), initialMedia= soundtrackConfig(config,location);
let media=initialMedia, objectUrl=null;
let level=clamp(Number(volume.value)/100), ctx, gain, departureTimer, fadeFrame, pendingPlay=false;
function setReady(value){gate.ready(value);proceed.disabled=gate.state!=='ready';}
ready.addEventListener('change',()=>setReady(ready.checked));
const verify=$('verify'), widget=$('turnstile-widget'), note=$('verification-note');
const endpoint='/.netlify/functions/welcome-verify';
let widgetId, turnstileSettings, verifyGeneration=0;
function verificationFailure(message){if(gate.state==='departing')return;verifyGeneration++;setReady(false);status.textContent=message;verify.hidden=false;verify.disabled=false;verify.textContent='Retry verification';}
async function verifyToken(token){
  const generation=++verifyGeneration;
  status.textContent='Checking verification…';setReady(false);
  try{
    const result=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token}),cache:'no-store',signal:AbortSignal.timeout(12000)});
    const data=await result.json();
    if(generation!==verifyGeneration||gate.state==='departing')return;
    if(!result.ok||data.verified!==true||data.mode!==turnstileSettings.mode)throw new Error('Verification rejected');
    setReady(true);status.textContent=data.mode==='test'?'Test verification passed. Select Proceed.':'Verification passed. Select Proceed.';
  }catch{if(generation===verifyGeneration)verificationFailure('Verification failed. Retry or continue directly to learning.');}
}
function loadTurnstile(){
  if(window.turnstile)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
    const timeout=setTimeout(()=>{script.remove();reject(new Error('Turnstile timed out'));},12000);
    script.onload=()=>{clearTimeout(timeout);resolve();};script.onerror=()=>{clearTimeout(timeout);script.remove();reject(new Error('Turnstile unavailable'));};document.head.append(script);
  });
}
async function startVerification(){
  verifyGeneration++;verify.disabled=true;setReady(false);status.textContent='Loading verification…';
  try{
    const response=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new Error('Verification unavailable');
    turnstileSettings=await response.json();
    if(!turnstileSettings.sitekey||!['test','live'].includes(turnstileSettings.mode))throw new Error('Verification not configured');
    note.firstChild.textContent=turnstileSettings.mode==='test'?'Turnstile test mode — exercises the widget and server, not actual bot detection. ':'Human verification uses Cloudflare Turnstile. ';
    await loadTurnstile();
    if(gate.state==='departing')return;
    if(widgetId!==undefined){window.turnstile.remove(widgetId);widgetId=undefined;}
    verify.hidden=true;status.textContent='Complete the verification challenge.';
    window.turnstile.ready(()=>{if(gate.state==='departing')return;try{widgetId=window.turnstile.render(widget,{sitekey:turnstileSettings.sitekey,action:turnstileSettings.action,theme:'dark',size:window.innerWidth<390?'compact':'normal',callback:verifyToken,'error-callback':()=>verificationFailure('Verification unavailable. Retry or continue directly to learning.'),'expired-callback':()=>verificationFailure('Verification expired. Please retry.'),'timeout-callback':()=>verificationFailure('Verification timed out. Please retry.')} );}catch{verificationFailure('Unable to display verification. Please retry.');}});
  }catch{verificationFailure('Verification unavailable. Retry or continue directly to learning.');}
}
verify.addEventListener('click',startVerification);
if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
  verify.hidden=true;note.hidden=true;$('local-ready').hidden=false;status.textContent='Local interaction test: ready, then proceed.';
}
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
  } catch { sync();$('sound-status').textContent='Tap Play to listen';return; }
  finally{pendingPlay=false;}
  sync();
}
function installMedia(){
  $('track-title').textContent=media.title;$('track-artist').textContent=media.artist;
  $('artist-credit').textContent=media.credit;
  if(media.logo){const logo=$('artist-logo');logo.src=media.logo;logo.alt=media.artist;logo.hidden=false;logo.addEventListener('error',()=>{logo.hidden=true;});}
  for(const item of media.links){const a=document.createElement('a');a.textContent=item.label;a.href=item.url;a.rel='noopener noreferrer';a.target='_blank';$('artist-links').append(a);}
  music.src=media.source;music.loop=media.loop;setLevel(level);$('soundtrack').hidden=false;$('artist').hidden=false;
  sound.disabled=false;
  if(media.autoplay)void play();
}
if(media)installMedia();
if(!media&&(/^(deploy-preview-\d+--nyayas|[a-f0-9]{24}--nyayas)\.netlify\.app$/.test(location.hostname)||['localhost','127.0.0.1','[::1]'].includes(location.hostname))){
  $('local-sound').hidden=false;
  $('local-track').addEventListener('change',()=>{
    const file=$('local-track').files?.[0];if(!file||gate.state==='departing')return;
    if(!/\.mp3$/i.test(file.name)||file.size>50*1024*1024){status.textContent='Select an MP3 smaller than 50 MB.';return;}
    music.pause();if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(file);
    media={source:objectUrl,artist:'Chikwata 263',title:'Chikwata Chauya',credit:'Private listening test · recording selected on this device',links:[],loop:false,autoplay:false};
    installMedia();sync();void play(true);
  });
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
  proceed.disabled=true;ready.disabled=true;sound.disabled=true;volume.disabled=true;verify.disabled=true;$('local-track').disabled=true;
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
window.addEventListener('pagehide',()=>{clearTimeout(departureTimer);cancelAnimationFrame(fadeFrame);music.pause();if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
