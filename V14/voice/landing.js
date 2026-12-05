const screens={
 style:["Actual Verrion Voice Style screen showing the polished email option","Real app screenshot detail (cropped to show the email style setting). Choose a polished style and configure app preferences."],
 dictionary:["Actual Verrion Voice dictionary correction dialogue","Real app screenshot: add the spelling you want and optionally how it is often heard."],
 models:["Actual Verrion Voice speech model selection screen during testing","Real app screenshot from a model-switch test: choose a verified model for your next dictation."]};
const buttons=[...document.querySelectorAll("[data-feature]")];
for(const b of buttons)b.addEventListener("click",()=>{const name=b.dataset.feature,info=screens[name];if(!info)return;const img=document.getElementById("feature-image");img.src="screens/"+name+".webp";img.alt=info[0];document.getElementById("feature-caption").textContent=info[1];for(const other of buttons)other.setAttribute("aria-pressed",String(other===b));});

// Actual cropped handset controls and keyboard, one captured insertion example.
const modeButtons=[...document.querySelectorAll('[data-mode]')], bubble=document.querySelector('#demo-bubble'), confirm=document.querySelector('#demo-confirm'), discard=document.querySelector('#demo-discard'), photo=document.querySelector('#demo-capture'), phone=document.querySelector('#actual-phone'), overlay=document.querySelector('#demo-overlay'), waiting=document.querySelector('#demo-waiting'), result=document.querySelector('#demo-result'), caption=document.querySelector('#demo-caption'), instructions=document.querySelector('#demo-instruction'), steps=document.querySelector('#gesture-steps');
let mode='tap',state='idle',pointer=null;
const stepCopy={tap:[['Tap the bubble','Start recording without leaving your text field.'],['Speak naturally','Review the pending text while dictating.'],['Confirm to insert','Tap the tick, or discard with the cross.']],hold:[['Hold the bubble','Press and keep holding while you speak.'],['Speak naturally','Dictate while the bubble is held.'],['Release to insert','Lift your finger to insert the text.']]};
function renderDemo(){
 const active=state==='listening',done=state==='inserted';
 phone.dataset.state=state;const keyboard=document.querySelector('#demo-keyboard'),keyboardSrc='screens/'+(done?'result.webp':'listening.webp');if(keyboard.getAttribute('src')!==keyboardSrc)keyboard.src=keyboardSrc;waiting.hidden=done;result.hidden=!done;overlay.hidden=false;
 const photoSrc='screens/'+(active?'listening-controls.png':state==='holding'?'holding-controls.png':'bubble-transparent.png');if(photo.getAttribute('src')!==photoSrc)photo.src=photoSrc;photo.alt=active?'Actual Verrion Voice cross and tick controls':state==='holding'?'Verrion Voice listening waveform':'Actual transparent Verrion Voice bubble';
 overlay.classList.toggle('listening',active);confirm.hidden=discard.hidden=!active;bubble.hidden=active||done;
 bubble.setAttribute('aria-label',mode==='tap'?'Tap the floating bubble':'Hold and release the floating bubble');
 waiting.textContent=state==='holding'?'Keep holding while you speak…':active?'Listening… speak, then tap the tick.':mode==='tap'?'Tap the bubble and speak.':'Hold the bubble while speaking.';
 instructions.textContent=done?'Text inserted. Reset to try again.':state==='holding'?'Release to insert.':active?'Tap the tick to insert, or cross to discard.':mode==='tap'?'Tap the floating Verrion Voice bubble.':'Press and hold the floating Verrion Voice bubble.';
 caption.textContent=done?'Example of real inserted text.':active||state==='holding'?'Dictation in progress.':'Waiting for you to dictate.';
 syncListeningWave();
}
function reset(){state='idle';if(pointer!==null&&bubble.hasPointerCapture(pointer))bubble.releasePointerCapture(pointer);pointer=null;renderDemo()}
function switchMode(next){mode=next;for(const b of modeButtons)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));steps.replaceChildren(...stepCopy[mode].map(([t,d])=>{let li=document.createElement('li'),b=document.createElement('b'),s=document.createElement('span');b.textContent=t;s.textContent=d;li.append(b,s);return li}));reset()}
function start(){state=mode==='tap'?'listening':'holding';renderDemo()}
function insert(){if(state==='listening'||state==='holding'){state='inserted';renderDemo()}}
bubble.addEventListener('click',()=>{if(mode==='tap'&&state==='idle')start()});
bubble.addEventListener('pointerdown',e=>{if(mode==='hold'&&e.isPrimary&&e.button===0){e.preventDefault();pointer=e.pointerId;bubble.setPointerCapture(pointer);start()}});
bubble.addEventListener('pointerup',e=>{if(mode==='hold'&&pointer===e.pointerId){pointer=null;insert()}});
bubble.addEventListener('pointercancel',()=>{if(pointer!==null)reset()});
bubble.addEventListener('lostpointercapture',()=>{if(state==='holding'&&pointer!==null)reset()});
bubble.addEventListener('keydown',e=>{if(mode==='hold'&&(e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();start()}});
bubble.addEventListener('keyup',e=>{if(mode==='hold'&&(e.key===' '||e.key==='Enter')){e.preventDefault();insert()}});
bubble.addEventListener('blur',()=>{if(mode==='hold'&&state==='holding'&&pointer===null)reset()});
confirm.addEventListener('click',insert);discard.addEventListener('click',reset);
document.querySelector('#demo-reset').addEventListener('click',reset);
for(const b of modeButtons)b.addEventListener('click',()=>switchMode(b.dataset.mode));

// Port of VoiceBrand.monogramBar and FloatingVoiceWaveform.smoothedVoiceLevel
// from the signed build and current native Android source. The level is shared
// by all 53 bars. No bar phase, displacement, reordering, or microphone access.
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const demoWaves=[...document.querySelectorAll('.demo-wave')];
const signatureWaves=[...document.querySelectorAll('.signature-wave')];
const nativeBars=new Map([...demoWaves,...signatureWaves].map(svg=>[svg,[...svg.querySelectorAll('.wave-bar')].map((rect,i)=>{
 const taper=Math.sin(Math.PI*i/52);return {rect,rest:4+13*taper,growth:118*taper*taper};
})]));
function nativeWaveLevel(svg,level){
 level=Math.max(0,Math.min(1,level));
 for(const {rect,rest,growth} of nativeBars.get(svg)){
  const height=rest+growth*level;
  rect.setAttribute('height',height.toFixed(3));rect.setAttribute('y',(-height/2).toFixed(3));
 }
}
let waveFrame=0,level=0,lastFrame=0,startTime=0;
// A silent, deterministic sample envelope, not a new waveform animation.
// Native response is 24 ms attack / 86 ms release for the polished overlay.
const sampleLevels=[0,.18,.55,.72,.28,.44,.84,.39,.12,0,0,.26,.61,.47,.76,.23,0,0];
function waveTick(now){
 waveFrame=0;
 if(motionPreference.matches||!['listening','holding'].includes(state))return;
 if(!startTime){startTime=now;lastFrame=now}
 const target=sampleLevels[Math.floor((now-startTime)/145)%sampleLevels.length];
 const elapsed=now-lastFrame, response=target>level?24:86;
 level=level+(target-level)*(1-Math.exp(-elapsed/response));lastFrame=now;
 for(const svg of demoWaves)nativeWaveLevel(svg,level);
 waveFrame=requestAnimationFrame(waveTick);
}
function syncListeningWave(){
 if(['listening','holding'].includes(state)&&!motionPreference.matches){
  if(!waveFrame){startTime=0;lastFrame=0;level=0;waveFrame=requestAnimationFrame(waveTick);}
 }else{
  if(waveFrame)cancelAnimationFrame(waveFrame);waveFrame=0;level=0;startTime=0;
  for(const svg of demoWaves)nativeWaveLevel(svg,0);
 }
}
let scrollWaveFrame=0;
function updateSignatureWaves(){
 scrollWaveFrame=0;
 for(const svg of signatureWaves){
  const section=svg.closest('[data-sc-act]'),r=section.getBoundingClientRect();
  const progress=Math.max(0,Math.min(1,(innerHeight-r.top)/(innerHeight+r.height)));
  // A single scroll-driven level: the native taper and fixed path do the rest.
  const amplitude=motionPreference.matches?0:Math.pow(Math.sin(Math.PI*progress*2),2)*.66;
  nativeWaveLevel(svg,amplitude);
 }
}
function scheduleSignatureWaves(){if(!scrollWaveFrame)scrollWaveFrame=requestAnimationFrame(updateSignatureWaves)}
addEventListener('scroll',scheduleSignatureWaves,{passive:true});addEventListener('resize',scheduleSignatureWaves,{passive:true});
addEventListener('load',scheduleSignatureWaves,{once:true});
motionPreference.addEventListener('change',()=>{syncListeningWave();scheduleSignatureWaves()});
scheduleSignatureWaves();

renderDemo();

// Mount the actual Scroll Craft engine after the semantic page and demo exist.
if (window.ScrollCraft) window.ScrollCraft.mount(document.body);
