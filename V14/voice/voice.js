(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const V_PATH =
    'M40.8,2 L79.2,2 C85.8,2 89.9,5.3 93.2,11.4 L133.6,89 90.1,109 33.8,12 C30.7,6.7 34.2,2 40.8,2 Z ' +
    'M267.8,0 L307.2,0 C312.9,0 314.8,3.8 311.7,9.1 L274.5,65 C257.6,60.4 240.7,58.5 223,59.5 L255.4,8.4 C258.9,2.9 262,0 267.8,0 Z ' +
    'M105.5,160.7 L144.8,143.1 162.9,179.4 196.5,123.5 C212.9,117.5 229.1,115.1 246.2,118 L170.7,242.6 C166.1,250.4 154.5,251.7 149.6,242.3 Z';

  // Exact 53-bar Verrion Voice S-waveform coordinates from the Android signature mark.
  const BAR_SPECS = [
    [-58.0, 66.0, 161.83], [-75.08, 72.12, 158.66], [-91.73, 79.29, 154.56],
    [-107.71, 87.86, 148.6], [-122.3, 98.6, 137.08], [-131.95, 113.6, 99.58],
    [-124.38, 129.03, 37.29], [-108.38, 137.47, 21.67], [-91.02, 142.65, 12.03],
    [-73.07, 145.25, 4.91], [-54.95, 145.96, -0.16], [-36.83, 145.32, -3.78],
    [-18.76, 143.67, -6.53], [-0.78, 141.29, -8.48], [17.12, 138.36, -10.01],
    [34.96, 135.03, -11.13], [52.73, 131.4, -11.9], [70.46, 127.57, -12.44],
    [88.16, 123.6, -12.76], [105.85, 119.58, -12.87], [123.54, 115.54, -12.81],
    [141.23, 111.55, -12.57], [158.95, 107.66, -12.18], [176.67, 103.78, -12.08],
    [194.44, 100.11, -11.23], [212.26, 96.73, -10.26], [230.14, 93.65, -9.2],
    [248.08, 90.94, -7.97], [266.07, 88.63, -6.59], [284.12, 86.8, -4.97],
    [302.21, 85.52, -3.05], [320.34, 84.89, -0.77], [338.48, 85.06, 1.98],
    [356.58, 86.2, 5.44], [374.56, 88.57, 9.72], [392.27, 92.49, 15.53],
    [409.4, 98.42, 23.14], [425.42, 106.88, 32.24], [439.69, 118.02, 45.44],
    [448.6, 133.5, 79.95], [444.24, 150.64, 123.96], [431.64, 163.59, 141.56],
    [416.62, 173.74, 149.35], [400.65, 182.34, 153.59], [384.2, 190.0, 156.23],
    [367.48, 197.02, 158.05], [350.58, 203.61, 159.26], [333.56, 209.9, 160.11],
    [316.48, 215.99, 160.63], [299.34, 221.96, 160.9], [282.2, 227.89, 160.89],
    [265.07, 233.87, 160.58], [248.0, 240.0, 159.85]
  ];

  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const smallMQ = matchMedia('(max-width: 860px)');

  if (window.ScrollCraft && typeof window.ScrollCraft.mount === 'function') {
    window.ScrollCraft.mount();
  }

  function clamp01(x) {
    return x < 0 ? 0 : x > 1 ? 1 : x;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  }

  const waveBarsMap = new Map();
  for (const svg of document.querySelectorAll('[data-voice-wave]')) {
    const mode = svg.dataset.voiceWave;
    const idleBubble = svg.classList.contains('sim-bubble__v');
    svg.setAttribute('viewBox', idleBubble ? '-152 -24 624 298' : '-208 -24 736 298');
    if (mode === 'monogram') {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('class', 'wave-v');
      path.setAttribute('d', V_PATH);
      svg.appendChild(path);
    }
    const group = document.createElementNS(SVG_NS, 'g');
    group.setAttribute('class', 'wave-bars');
    const entries = BAR_SPECS.map(([x, y, deg], i) => {
      const taper = Math.sin((Math.PI * i) / 52);
      const rest = 4 + 13 * taper;
      const growth = 112 * taper * taper;
      const width = 2.4 + 3.6 * taper;
      const holder = document.createElementNS(SVG_NS, 'g');
      holder.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${deg.toFixed(2)})`);
      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('class', 'wave-bar');
      rect.setAttribute('x', (-width / 2).toFixed(2));
      rect.setAttribute('y', (-rest / 2).toFixed(2));
      rect.setAttribute('width', width.toFixed(2));
      rect.setAttribute('height', rest.toFixed(2));
      rect.setAttribute('rx', (width / 2).toFixed(2));
      holder.appendChild(rect);
      group.appendChild(holder);
      return { rect, rest, growth };
    });
    svg.appendChild(group);
    waveBarsMap.set(svg, entries);
  }

  function setWaveLevel(svg, level) {
    const bars = waveBarsMap.get(svg);
    if (!bars) return;
    const clamped = clamp01(level);
    for (const { rect, rest, growth } of bars) {
      const h = rest + growth * clamped;
      rect.setAttribute('height', h.toFixed(2));
      rect.setAttribute('y', (-h / 2).toFixed(2));
    }
  }

  // Static resting levels for badges
  for (const svg of document.querySelectorAll('.depth-pill__mark, .sim-bubble__v')) {
    setWaveLevel(svg, 0.24);
  }

  // =========================================================
  // Act 1 (Hero depth) + Act 2 (Peak cleanup scrub) + Trace
  // =========================================================
  const heroSection = document.getElementById('top');
  const heroPlaneBack = document.getElementById('hero-plane-back');
  const heroPlaneWave = document.getElementById('hero-plane-wave');
  const heroPlanePhone = document.getElementById('hero-plane-phone');
  const heroPlaneFront = document.getElementById('hero-plane-front');
  const heroWave = document.getElementById('hero-wave');

  const cleanupAct = document.getElementById('cleanup');
  const pipeline = document.getElementById('cleanup-pipeline');
  const cleanupWave = document.getElementById('cleanup-wave');
  const cleanupPhaseLabel = document.getElementById('cleanup-phase-label');

  const traceFill = document.getElementById('voice-trace-fill');
  const traceLinks = [...document.querySelectorAll('.voice-trace__links a[data-trace-target]')];
  const traceTargets = traceLinks
    .map((a) => ({ a, el: document.getElementById(a.dataset.traceTarget) }))
    .filter((item) => item.el);

  let cleanupManualOverride = false;
  let cleanupAnimId = 0;
  let lastScrollY = window.scrollY || 0;
  let scrollFrame = 0;

  function applyPipelineProgress(p) {
    if (!pipeline) return;
    p = clamp01(p);
    const cleanP = smoothstep(0.18, 0.54, p);
    const outP = smoothstep(0.46, 0.84, p);
    const pipeP = 0.08 + 0.92 * p;

    pipeline.style.setProperty('--clean-p', cleanP.toFixed(4));
    pipeline.style.setProperty('--out-p', outP.toFixed(4));
    pipeline.style.setProperty('--pipe-p', pipeP.toFixed(4));

    let phase = 'listen';
    let label = 'Listening locally';
    if (outP > 0.72) {
      phase = 'inserted';
      label = 'Inserted at cursor';
    } else if (cleanP > 0.15) {
      phase = 'clean';
      label = 'Cleaning on device';
    }
    pipeline.dataset.phase = phase;
    if (cleanupPhaseLabel) cleanupPhaseLabel.textContent = label;

    if (cleanupWave) {
      const surge = 0.2 + Math.pow(Math.sin(Math.PI * clamp01(p * 1.15)), 1.5) * 0.65;
      setWaveLevel(cleanupWave, motionQuery.matches ? 0.42 : surge);
    }
  }

  function animatePipelineShowcase() {
    if (cleanupAnimId) cancelAnimationFrame(cleanupAnimId);
    if (motionQuery.matches) {
      applyPipelineProgress(1);
      return;
    }
    cleanupManualOverride = true;
    const start = performance.now();
    const duration = 900;
    function tick(now) {
      const t = clamp01((now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      applyPipelineProgress(eased);
      if (t < 1) {
        cleanupAnimId = requestAnimationFrame(tick);
      } else {
        cleanupAnimId = 0;
      }
    }
    cleanupAnimId = requestAnimationFrame(tick);
  }

  function paintScrollChoreography() {
    scrollFrame = 0;
    const y = window.scrollY || 0;
    const scrollMoved = Math.abs(y - lastScrollY) > 3;
    const velocity = Math.min(1, Math.abs(y - lastScrollY) / 90);
    lastScrollY = y;

    if (scrollMoved) {
      cleanupManualOverride = false;
    }

    // 1. Dimensional 4-plane hero parallax
    if (heroSection) {
      if (motionQuery.matches) {
        if (heroPlaneBack) heroPlaneBack.style.transform = 'none';
        if (heroPlaneWave) heroPlaneWave.style.transform = 'translate3d(0, -50%, 0)';
        if (heroPlanePhone) heroPlanePhone.style.transform = 'none';
        if (heroPlaneFront) heroPlaneFront.style.transform = 'none';
        if (heroWave) setWaveLevel(heroWave, 0.28);
      } else {
        const r = heroSection.getBoundingClientRect();
        const vh = window.innerHeight || 900;
        const pHero = clamp01(-r.top / Math.max(r.height, vh));
        const scale = smallMQ.matches ? 0.45 : 1;

        if (heroPlaneBack) {
          heroPlaneBack.style.transform = `translate3d(0, ${(-pHero * 46 * scale).toFixed(1)}px, 0)`;
        }
        if (heroPlaneWave) {
          heroPlaneWave.style.transform = `translate3d(0, calc(-50% + ${(pHero * 34 * scale).toFixed(1)}px), 0)`;
        }
        if (heroPlanePhone) {
          heroPlanePhone.style.transform = `translate3d(0, ${(-pHero * 22 * scale).toFixed(1)}px, 0)`;
        }
        if (heroPlaneFront) {
          heroPlaneFront.style.transform = `translate3d(0, ${(-pHero * 38 * scale).toFixed(1)}px, 0)`;
        }
        if (heroWave) {
          const waveLevel = 0.22 + Math.pow(Math.sin(Math.PI * pHero * 1.35 + 0.35), 2) * 0.44 + velocity * 0.16;
          setWaveLevel(heroWave, waveLevel);
        }
      }
    }

    // 2. Peak Act (#cleanup) scroll-scrubbed dictation pipeline
    if (cleanupAct && pipeline) {
      if (motionQuery.matches) {
        applyPipelineProgress(1);
      } else if (!cleanupManualOverride) {
        const cr = cleanupAct.getBoundingClientRect();
        const vh = window.innerHeight || 900;
        let pAct = 0;
        if (smallMQ.matches) {
          pAct = clamp01((vh * 0.72 - cr.top) / Math.max(cr.height * 0.65, 1));
        } else {
          const travel = Math.max(cr.height - vh, 1);
          pAct = clamp01(-cr.top / travel);
        }
        applyPipelineProgress(pAct);
      }
    }

    // 3. Persistent bottom acoustic playhead trace
    if (traceFill) {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      traceFill.style.transform = `scaleX(${clamp01(y / maxScroll).toFixed(4)})`;
    }
    if (traceTargets.length) {
      const anchorY = (window.innerHeight || 900) * 0.36;
      let active = traceTargets[0];
      for (const item of traceTargets) {
        if (item.el.getBoundingClientRect().top <= anchorY) {
          active = item;
        }
      }
      for (const item of traceTargets) {
        if (item === active) item.a.setAttribute('aria-current', 'true');
        else item.a.removeAttribute('aria-current');
      }
    }
  }

  function scheduleScrollPaint() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(paintScrollChoreography);
  }

  addEventListener('scroll', scheduleScrollPaint, { passive: true });
  addEventListener('resize', scheduleScrollPaint, { passive: true });
  paintScrollChoreography();

  // =========================================================
  // Cleanup case switcher (#cleanup)
  // =========================================================
  const cleanupButtons = [...document.querySelectorAll('[data-cleanup]')];
  const rawEl = document.getElementById('cleanup-raw');
  const outEl = document.getElementById('cleanup-out');
  const rawNoteEl = document.getElementById('cleanup-raw-note');
  const outNoteEl = document.getElementById('cleanup-out-note');
  const badgeEl = document.getElementById('cleanup-badge');

  const CLEANUP_CASES = {
    correction: {
      badge: 'Natural',
      rawParts: [
        'Send the draft ',
        { strike: 'on Friday, no wait,' },
        ' on Thursday.'
      ],
      rawNote: 'A simple date correction in the same dictation',
      out: 'Send the draft on Thursday.',
      outNote: 'Keeps the corrected date with clean punctuation'
    },
    note: {
      badge: 'Natural · Final period',
      rawParts: [
        { strike: 'um' },
        ' pick up coffee filters on the way home'
      ],
      rawNote: 'An everyday note with a filler word',
      out: 'Pick up coffee filters on the way home.',
      outNote: 'Drops the filler and adds a final period'
    },
    dictionary: {
      badge: 'Dictionary · Spoken variant',
      rawParts: [
        'please assign the ticket to ',
        { strike: 'kathryn clark' },
        ' in ',
        { strike: 'verion' },
        ' voice'
      ],
      rawNote: 'Phonetic misrecognition matched against saved local variants',
      out: 'Please assign the ticket to Catherine Clarke in Verrion Voice.',
      outNote: 'Exact capitalisation and spelling applied locally after recognition'
    },
    shortcut: {
      badge: 'Shortcut · Exact phrase',
      rawParts: ['send my meeting link'],
      rawNote: 'Expands only when dictated on its own, never inside longer sentences',
      out: 'https://calendar.example/meet/alex-30m',
      outNote: 'Illustrative shortcut expansion triggered safely on standalone phrase'
    }
  };

  for (const btn of cleanupButtons) {
    btn.addEventListener('click', () => {
      const item = CLEANUP_CASES[btn.dataset.cleanup];
      if (!item || !rawEl || !outEl) return;
      for (const other of cleanupButtons) {
        other.setAttribute('aria-pressed', String(other === btn));
      }
      if (badgeEl) badgeEl.textContent = item.badge;
      rawEl.replaceChildren(
        ...item.rawParts.map((part) => {
          if (typeof part === 'string') return document.createTextNode(part);
          const s = document.createElement('s');
          s.className = 'cleanup-cut';
          s.textContent = part.strike;
          return s;
        })
      );
      if (rawNoteEl) rawNoteEl.textContent = item.rawNote;
      outEl.textContent = item.out;
      if (outNoteEl) outNoteEl.textContent = item.outNote;
      animatePipelineShowcase();
    });
  }

  // =========================================================
  // Interactive Slim Handset Walkthrough (#dictation)
  // =========================================================
  const phone = document.getElementById('actual-phone');
  if (phone) {
    const modeButtons = [...document.querySelectorAll('.mode-picker [data-mode]')];
    const appearanceButtons = [...document.querySelectorAll('[data-appearance-choice]')];
    const stepList = document.getElementById('gesture-steps');
    const bubble = document.getElementById('demo-bubble');
    const bubbleCue = document.getElementById('demo-bubble-cue');
    const confirmBtn = document.getElementById('demo-confirm');
    const discardBtn = document.getElementById('demo-discard');
    const liveWaveWrap = document.getElementById('demo-live-wave');
    const holdCluster = document.getElementById('demo-hold-cluster');
    const resetBtn = document.getElementById('demo-reset');
    const waitingText = document.getElementById('demo-waiting');
    const resultBlock = document.getElementById('demo-result');
    const statusText = document.getElementById('demo-status');
    const demoWaves = [...phone.querySelectorAll('.demo-wave')];

    // Wait for the actual control, especially on phones where it follows the instructions.
    const invitation = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.75) {
        bubble.classList.add('is-inviting');
      } else if (!entry.isIntersecting) {
        bubble.classList.remove('is-inviting');
      }
    }, { threshold: [0, 0.75] }) : null;
    invitation?.observe(bubble);

    const STEP_COPY = {
      tap: [
        ['Tap the bubble', 'Start listening directly from your active text field.'],
        ['Speak naturally', 'The copper waveform responds while you dictate.'],
        ['Confirm or discard', 'Tap the tick to insert at your cursor, or the cross to cancel.']
      ],
      hold: [
        ['Hold the bubble', 'Press and hold the V icon or compact dot while you talk.'],
        ['Speak while holding', 'A thin copper ring marks your touch while the waveform stays clear.'],
        ['Release to insert', 'Lift your finger to insert the cleaned text right away.']
      ]
    };

    let mode = 'tap';
    let appearance = 'v';
    let state = 'idle';
    let activePointer = null;
    let waveFrame = 0;
    let level = 0;
    let startTime = 0;
    let lastTime = 0;

    // Native Android attack/release constants: 24 ms attack, 86 ms release.
    const ENVELOPE = [0, 0.24, 0.58, 0.74, 0.32, 0.5, 0.84, 0.44, 0.18, 0, 0.3, 0.64, 0.5, 0.78, 0.26, 0];

    function tickDemoWave(now) {
      waveFrame = 0;
      if (motionQuery.matches || (state !== 'listening' && state !== 'holding')) return;
      if (!startTime) {
        startTime = now;
        lastTime = now;
      }
      const target = ENVELOPE[Math.floor((now - startTime) / 145) % ENVELOPE.length];
      const dt = now - lastTime;
      const tau = target > level ? 24 : 86;
      level += (target - level) * (1 - Math.exp(-dt / tau));
      lastTime = now;
      for (const svg of demoWaves) setWaveLevel(svg, level);
      waveFrame = requestAnimationFrame(tickDemoWave);
    }

    function syncWave() {
      if (state === 'listening' || state === 'holding') {
        if (motionQuery.matches) {
          for (const svg of demoWaves) setWaveLevel(svg, 0.46);
        } else if (!waveFrame) {
          startTime = 0;
          lastTime = 0;
          level = 0;
          waveFrame = requestAnimationFrame(tickDemoWave);
        }
      } else {
        if (waveFrame) cancelAnimationFrame(waveFrame);
        waveFrame = 0;
        level = 0;
        for (const svg of demoWaves) setWaveLevel(svg, 0.12);
      }
    }

    function highlightStep() {
      const idx = state === 'inserted' ? 2 : state === 'listening' || state === 'holding' ? 1 : 0;
      [...stepList.children].forEach((li, i) => li.setAttribute('data-active', String(i === idx)));
    }

    function renderDemo() {
      const listening = state === 'listening';
      const holding = state === 'holding';
      const inserted = state === 'inserted';
      const previousFocus = document.activeElement;

      phone.dataset.state = state;
      phone.dataset.mode = mode;
      phone.dataset.appearance = appearance;

      waitingText.hidden = inserted;
      resultBlock.hidden = !inserted;
      confirmBtn.hidden = !listening;
      discardBtn.hidden = !listening;
      if (liveWaveWrap) liveWaveWrap.hidden = !listening;
      if (holdCluster) holdCluster.hidden = !holding;
      // A held pointer or key must still have its original button when it is released.
      bubble.hidden = listening || inserted;
      bubbleCue.textContent = mode === 'tap' ? 'Tap to try' : 'Hold to try';
      bubble.setAttribute('aria-label', mode === 'tap'
        ? 'Tap to try the floating dictation bubble'
        : 'Hold to try the floating dictation bubble, then release to insert');

      if (holding) {
        waitingText.textContent = 'Keep holding while you speak...';
        statusText.textContent = 'Release to insert dictated text.';
      } else if (listening) {
        waitingText.textContent = 'Listening... speak, then tap the tick.';
        statusText.textContent = 'Tap the tick to insert, or the cross to discard.';
      } else if (inserted) {
        statusText.textContent = 'Inserted at cursor. Reset to try again.';
      } else if (mode === 'tap') {
        waitingText.textContent = 'Tap the floating bubble below to dictate here.';
        statusText.textContent = 'Tap the floating bubble to start.';
      } else {
        waitingText.textContent = 'Press and hold the floating bubble while speaking.';
        statusText.textContent = 'Press and hold the floating bubble.';
      }

      highlightStep();
      syncWave();

      if (listening && previousFocus === bubble) confirmBtn.focus({ preventScroll: true });
      if (inserted && (previousFocus === bubble || previousFocus === confirmBtn)) resetBtn.focus({ preventScroll: true });
      if (state === 'idle' && (previousFocus === discardBtn || previousFocus === resetBtn)) bubble.focus({ preventScroll: true });
    }

    function resetDemo() {
      state = 'idle';
      if (activePointer !== null && bubble.hasPointerCapture && bubble.hasPointerCapture(activePointer)) {
        bubble.releasePointerCapture(activePointer);
      }
      activePointer = null;
      renderDemo();
    }

    function setMode(next) {
      mode = next;
      for (const btn of modeButtons) btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode));
      stepList.replaceChildren(
        ...STEP_COPY[mode].map(([title, desc]) => {
          const li = document.createElement('li');
          const b = document.createElement('b');
          const s = document.createElement('span');
          b.textContent = title;
          s.textContent = desc;
          li.append(b, s);
          return li;
        })
      );
      resetDemo();
    }

    function startListening() {
      invitation?.disconnect();
      bubble.classList.remove('is-inviting');
      state = mode === 'tap' ? 'listening' : 'holding';
      renderDemo();
    }

    function insertText() {
      if (state === 'listening' || state === 'holding') {
        state = 'inserted';
        renderDemo();
      }
    }

    bubble.addEventListener('click', () => {
      if (mode === 'tap' && state === 'idle') startListening();
    });
    bubble.addEventListener('pointerdown', (e) => {
      if (mode === 'hold' && e.isPrimary && e.button === 0) {
        e.preventDefault();
        activePointer = e.pointerId;
        if (bubble.setPointerCapture) bubble.setPointerCapture(activePointer);
        startListening();
      }
    });
    bubble.addEventListener('pointerup', (e) => {
      if (mode === 'hold' && activePointer === e.pointerId) {
        activePointer = null;
        insertText();
      }
    });
    bubble.addEventListener('pointercancel', () => {
      if (activePointer !== null) resetDemo();
    });
    bubble.addEventListener('lostpointercapture', () => {
      if (state === 'holding' && activePointer !== null) resetDemo();
    });
    bubble.addEventListener('keydown', (e) => {
      if (mode === 'hold' && (e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault();
        startListening();
      }
    });
    bubble.addEventListener('keyup', (e) => {
      if (mode === 'hold' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        insertText();
      }
    });

    confirmBtn.addEventListener('click', insertText);
    discardBtn.addEventListener('click', resetDemo);
    resetBtn.addEventListener('click', resetDemo);
    for (const btn of modeButtons) btn.addEventListener('click', () => setMode(btn.dataset.mode));
    for (const btn of appearanceButtons) {
      btn.addEventListener('click', () => {
        appearance = btn.dataset.appearanceChoice;
        for (const other of appearanceButtons) {
          other.setAttribute('aria-pressed', String(other === btn));
        }
        renderDemo();
      });
    }

    motionQuery.addEventListener('change', () => {
      syncWave();
      scheduleScrollPaint();
    });
    renderDemo();
  }
})();
