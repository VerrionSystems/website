const byId = id => document.getElementById(id);
const media = '/studio/media/';
const tabs = Array.from(document.querySelectorAll('[data-product]'));
const video = byId('watch-film');
const still = byId('watch-photo');
const caption = byId('watch-caption');
const filmButton = byId('show-film');
const stillButton = byId('show-still');
const filmLabel = byId('film-label');
const restOverlay = byId('rest-overlay');
const restDigits = byId('rest-digits');
const watchAction = document.querySelector('[data-action="athlif"]');
const voiceAction = document.querySelector('[data-action="voice"]');
const crownSpot = byId('crown-spot');
const setSpot = byId('set-spot');
const bubbleSpot = byId('bubble-spot');
const announce = message => { byId('result').textContent = message; };
const filmWeightAt = 1.42;
const filmRestAt = 3.25;
// The native countdown changes on these two frames of the five-second film.
const filmRestTicks = [filmRestAt + 13 / 24, filmRestAt + 36 / 24];
const restLength = 150;
let selected = '';
let watchPhase = 'set';
let loggedWeight = 87.5;
let restUntil = 0;
let mode = 'still';
let filmRequest = 0;
let timer = null;
let voicePhase = 'idle';

const cueObserver = window.IntersectionObserver && new IntersectionObserver(entries => {
  for (const entry of entries) entry.target.classList.toggle('in-view', entry.isIntersecting && entry.intersectionRatio >= .75);
}, { threshold: .75 });

function pointToPhotoControl(control) {
  cueObserver?.disconnect();
  document.querySelector('.photo-cue')?.remove();
  if (!control) return;
  const ring = document.createElement('span');
  ring.className = 'photo-cue';
  ring.setAttribute('aria-hidden', 'true');
  const photo = control.closest('.picture-stage').querySelector('img.photograph');
  if (!photo.complete || !photo.naturalWidth) {
    ring.hidden = true;
    photo.addEventListener('load', () => { ring.hidden = false; }, { once: true });
  }
  control.append(ring);
  if (cueObserver) cueObserver.observe(ring);
  else ring.classList.add('in-view');
}

function putImage(image, filename) {
  const src = media + filename;
  if (image.getAttribute('src') !== src) image.setAttribute('src', src);
}
function remaining() {
  return Math.min(restLength, Math.max(0, Math.ceil((restUntil - Date.now()) / 1000)));
}
function timeText(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
function clearTimer() {
  if (timer !== null) window.clearInterval(timer);
  timer = null;
}
function drawClock() {
  const seconds = remaining();
  restDigits.setAttribute('x', String(-(seconds % 10) * 186));
  restDigits.setAttribute('y', String(-Math.floor(seconds / 10) * 72));
  caption.textContent = seconds ? 'Set complete · Rest ' + timeText(seconds) : 'Rest complete · Set two is next';
  if (!seconds) clearTimer();
}
function startClock() {
  clearTimer();
  if (selected !== 'athlif' || watchPhase !== 'rest' || mode !== 'still') return;
  if (!restDigits.hasAttribute('href')) restDigits.setAttribute('href', media + 'rest-digits.webp');
  drawClock();
  if (remaining()) timer = window.setInterval(drawClock, 250);
}
function actionText(button, text) {
  button.querySelector('span').textContent = text;
}
function renderStill() {
  const atRest = watchPhase === 'rest';
  const changed = watchPhase === 'weight';
  putImage(still, atRest ? 'athlif-rest.webp' : changed ? 'athlif-adjusted.webp' : 'athlif-still.webp');
  crownSpot.hidden = watchPhase !== 'set';
  setSpot.hidden = atRest;
  pointToPhotoControl(atRest ? null : changed ? setSpot : crownSpot);
  restOverlay.toggleAttribute('hidden', !atRest);
  actionText(watchAction, atRest ? 'Reset example' : changed ? 'Complete set' : 'Turn the crown');
  still.alt = atRest ? 'Athlif rest after logging ' + loggedWeight + ' kg for five reps. Set two is next.'
    : 'Bench press on the watch. ' + (changed ? '90' : '87.5') + ' kg for five reps.';
  if (atRest) startClock();
  else {
    clearTimer();
    caption.textContent = 'Bench press · ' + (changed ? '90' : '87.5') + ' kg × 5';
  }
}
function stopFilm() {
  ++filmRequest;
  mode = 'still';
  video.pause();
  video.hidden = true;
  stillButton.setAttribute('aria-pressed', 'true');
  filmButton.setAttribute('aria-pressed', 'false');
  filmButton.dataset.playing = 'false';
  filmLabel.textContent = 'Film · 5s';
}
function resetWatch() {
  stopFilm();
  watchPhase = 'set';
  loggedWeight = 87.5;
  restUntil = 0;
  renderStill();
}
function takeOverFilm() {
  if (mode !== 'film') return;
  const t = video.currentTime;
  stopFilm();
  loggedWeight = t >= filmWeightAt ? 90 : 87.5;
  watchPhase = t >= filmRestAt ? 'rest' : t >= filmWeightAt ? 'weight' : 'set';
  if (watchPhase === 'rest') restUntil = Date.now() + (restLength - (t - filmRestAt)) * 1000;
}
function turnCrown() {
  const followFocus = crownSpot.matches(':focus-visible');
  takeOverFilm();
  watchPhase = 'weight';
  loggedWeight = 90;
  renderStill();
  if (followFocus) setSpot.focus();
  announce('Weight increased from 87.5 to 90 kilograms. Five reps. Ready to complete the set.');
}
function completeSet() {
  const followFocus = setSpot.matches(':focus-visible');
  takeOverFilm();
  watchPhase = 'rest';
  restUntil = Date.now() + restLength * 1000;
  renderStill();
  if (followFocus) watchAction.focus();
  announce('Set one completed at ' + loggedWeight + ' kilograms for five reps. The two minute thirty second rest timer has started.');
}
function renderFilmStatus() {
  if (mode !== 'film') return;
  const t = video.currentTime;
  caption.textContent = t >= filmRestAt
    ? 'Set complete · Rest ' + timeText(restLength - filmRestTicks.filter(at => t >= at).length)
    : 'Bench press · ' + (t >= filmWeightAt ? '90' : '87.5') + ' kg × 5';
  actionText(watchAction, t >= filmRestAt ? 'Reset example' : t >= filmWeightAt ? 'Complete set' : 'Turn the crown');
}
async function toggleFilm() {
  if (mode === 'film' && !video.paused && !video.ended) {
    video.pause();
    return;
  }
  const request = ++filmRequest;
  if (mode !== 'film') {
    clearTimer();
    watchPhase = 'set';
    loggedWeight = 87.5;
    restOverlay.setAttribute('hidden', '');
    crownSpot.hidden = true;
    setSpot.hidden = true;
    pointToPhotoControl(null);
    putImage(still, 'athlif-still.webp');
    still.alt = 'Athlif watch at the start of the crown and set example.';
    if (!video.hasAttribute('src')) video.src = media + 'athlif-film.mp4';
    else video.currentTime = 0;
  } else if (video.ended) video.currentTime = 0;
  mode = 'film';
  filmButton.setAttribute('aria-pressed', 'true');
  stillButton.setAttribute('aria-pressed', 'false');
  filmLabel.textContent = 'Loading…';
  renderFilmStatus();
  try {
    await video.play();
  } catch {
    if (request !== filmRequest || mode !== 'film') return;
    resetWatch();
    caption.textContent = 'Film unavailable · The still is ready to try';
    announce('The film could not play. The interactive watch still is available.');
  }
}
video.addEventListener('playing', () => {
  if (mode !== 'film') return;
  video.hidden = false;
  filmButton.dataset.playing = 'true';
  filmLabel.textContent = 'Pause';
});
video.addEventListener('pause', () => {
  if (mode !== 'film') return;
  filmButton.dataset.playing = 'false';
  filmLabel.textContent = video.ended ? 'Replay' : 'Resume';
});
video.addEventListener('ended', () => {
  if (mode !== 'film') return;
  filmButton.dataset.playing = 'false';
  filmLabel.textContent = 'Replay';
  renderFilmStatus();
  announce('Film finished. The crown took the weight to 90 kilograms, the set was completed, and the rest timer started.');
});
video.addEventListener('timeupdate', renderFilmStatus);
filmButton.addEventListener('click', toggleFilm);
stillButton.addEventListener('click', resetWatch);
crownSpot.addEventListener('click', turnCrown);
setSpot.addEventListener('click', completeSet);
watchAction.addEventListener('click', () => {
  takeOverFilm();
  if (watchPhase === 'set') turnCrown();
  else if (watchPhase === 'weight') completeSet();
  else { resetWatch(); announce('Example reset. Bench press at 87.5 kilograms.'); }
});

const voiceStates = {
  idle: {image:'voice-idle.webp',action:'Try the bubble',caption:'A note, written by voice',alt:'Verrion Voice bubble above the Android keyboard in an empty sample note.',hotspot:'Tap the Verrion Voice bubble'},
  listening: {image:'voice-listening.webp',action:'Insert sample',caption:'“Send the draft on Friday, no wait, on Thursday.”',alt:'The local dictation controls and confirm button are visible in the sample note.',hotspot:'Confirm and insert the sample'},
  inserted: {image:'voice-inserted.webp',action:'Reset example',caption:'“Send the draft on Thursday.”',alt:'The note now reads “Send the draft on Thursday.”',hotspot:'Reset the dictation example'},
};
function renderVoice() {
  const state = voiceStates[voicePhase];
  const image = byId('voice-photo');
  putImage(image,state.image);
  image.alt = state.alt;
  actionText(voiceAction,state.action);
  byId('voice-caption').textContent = state.caption;
  bubbleSpot.setAttribute('aria-label',state.hotspot);
  bubbleSpot.classList.toggle('is-confirm', voicePhase === 'listening');
  pointToPhotoControl(voicePhase === 'inserted' ? null : bubbleSpot);
}
function advanceVoice() {
  voicePhase = voicePhase === 'idle' ? 'listening' : voicePhase === 'listening' ? 'inserted' : 'idle';
  renderVoice();
  announce(voicePhase === 'listening' ? 'Sample speech. ' + voiceStates.listening.caption
    : voicePhase === 'inserted' ? 'Inserted into the note. Send the draft on Thursday.' : 'The dictation example is ready.');
}
voiceAction.addEventListener('click', advanceVoice);
bubbleSpot.addEventListener('click', advanceVoice);

function selectProduct(id, persist = false) {
  if (!tabs.some(tab => tab.dataset.product === id)) id = tabs[0].dataset.product;
  if (selected === 'athlif' && id !== 'athlif') {
    if (mode === 'film') { takeOverFilm(); renderStill(); }
    clearTimer();
  }
  selected = id;
  for (const tab of tabs) {
    const product = tab.dataset.product;
    const active = product === id;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    byId('panel-' + product).hidden = !active;
    const figure = byId('scene-' + product);
    if (figure) figure.hidden = !active;
  }
  if (id === 'voice') renderVoice();
  else if (id === 'athlif' && mode === 'still') renderStill();
  if (persist) {
    const url = new URL(location.href);
    url.searchParams.set('product',id);
    history.replaceState(null,'',url);
    announce(id === 'athlif' ? 'Athlif selected.' : 'Verrion Voice selected.');
  }
}
for (const [index,tab] of tabs.entries()) {
  tab.addEventListener('click', () => selectProduct(tab.dataset.product,true));
  tab.addEventListener('keydown', event => {
    const keys = {ArrowRight:(index+1)%tabs.length,ArrowLeft:(index+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1};
    if (!(event.key in keys)) return;
    event.preventDefault();
    const next = tabs[keys[event.key]];
    next.focus();
    selectProduct(next.dataset.product,true);
  });
}
window.addEventListener('popstate', () => selectProduct(new URL(location.href).searchParams.get('product')));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (mode === 'film') video.pause();
    clearTimer();
  } else startClock();
});
byId('copy-email').addEventListener('click',async event => {
  const button = event.currentTarget;
  const address = 'hello@verrionsystems.com';
  let copied = false;
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(address); copied = true; }
    else {
      const input = document.createElement('textarea');
      input.value = address;
      input.className = 'sr-only';
      document.body.append(input);
      input.select();
      copied = document.execCommand('copy');
      input.remove();
      button.focus();
    }
  } catch { copied = false; }
  button.textContent = copied ? 'Address copied' : 'Select email to copy';
  byId('copy-result').textContent = copied ? 'Email address copied.' : address;
});
selectProduct(new URL(location.href).searchParams.get('product'));
document.documentElement.classList.add('enhanced');
