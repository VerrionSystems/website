(() => {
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

  const waveBarsMap = new Map();
  for (const svg of document.querySelectorAll('[data-voice-wave]')) {
    const mode = svg.dataset.voiceWave;
    svg.setAttribute('viewBox', '-208 -24 736 298');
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
      const growth = 118 * taper * taper;
      const width = 2.2 + 3.6 * taper;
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
    const clamped = Math.max(0, Math.min(1, level));
    for (const { rect, rest, growth } of bars) {
      const h = rest + growth * clamped;
      rect.setAttribute('height', h.toFixed(2));
      rect.setAttribute('y', (-h / 2).toFixed(2));
    }
  }

  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const heroWave = document.querySelector('#hero-wave');
  const bridgeWave = document.querySelector('#cleanup-wave');
  const demoWaves = [...document.querySelectorAll('.demo-wave')];

  // Calm scroll-linked amplitude for the hero signature waveform.
  let heroFrame = 0;
  function paintHeroWave() {
    heroFrame = 0;
    if (!heroWave) return;
    if (motionQuery.matches) {
      setWaveLevel(heroWave, 0.24);
      return;
    }
    const hero = heroWave.closest('section');
    const r = hero.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight + r.height)));
    const level = 0.16 + Math.pow(Math.sin(Math.PI * p * 1.4), 2) * 0.42;
    setWaveLevel(heroWave, level);
  }
  function scheduleHeroWave() {
    if (!heroFrame) heroFrame = requestAnimationFrame(paintHeroWave);
  }
  if (heroWave) {
    addEventListener('scroll', scheduleHeroWave, { passive: true });
    addEventListener('resize', scheduleHeroWave, { passive: true });
    paintHeroWave();
  }
  if (bridgeWave) setWaveLevel(bridgeWave, 0.48);

  // Interactive gesture walkthrough (#dictation)
  const phone = document.querySelector('#actual-phone');
  if (phone) {
    const modeButtons = [...document.querySelectorAll('.mode-picker [data-mode]')];
    const appearanceButtons = [...document.querySelectorAll('[data-appearance-choice]')];
    const stepList = document.querySelector('#gesture-steps');
    const bubble = document.querySelector('#demo-bubble');
    const confirmBtn = document.querySelector('#demo-confirm');
    const discardBtn = document.querySelector('#demo-discard');
    const resetBtn = document.querySelector('#demo-reset');
    const captureImg = document.querySelector('#demo-capture');
    const keyboardImg = document.querySelector('#demo-keyboard');
    const waitingText = document.querySelector('#demo-waiting');
    const resultBlock = document.querySelector('#demo-result');
    const statusText = document.querySelector('#demo-status');

    const STEP_COPY = {
      tap: [
        ['Tap the bubble', 'Start listening directly from your active text field.'],
        ['Speak naturally', 'The copper waveform responds while you dictate.'],
        ['Confirm or discard', 'Tap the tick to insert at your cursor, or the cross to cancel.']
      ],
      hold: [
        ['Hold the bubble', 'Press and hold the V icon or compact dot while you talk.'],
        ['Speak while holding', 'A thin copper ring marks your touch while the waveform shifts clear.'],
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
    const ENVELOPE = [0, 0.22, 0.58, 0.74, 0.31, 0.48, 0.84, 0.42, 0.16, 0, 0.28, 0.64, 0.49, 0.78, 0.24, 0];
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
          for (const svg of demoWaves) setWaveLevel(svg, 0.45);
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
        for (const svg of demoWaves) setWaveLevel(svg, 0);
      }
    }

    function highlightStep() {
      const idx = state === 'inserted' ? 2 : state === 'listening' || state === 'holding' ? 1 : 0;
      const items = [...stepList.children];
      items.forEach((li, i) => li.setAttribute('data-active', String(i === idx)));
    }

    function renderDemo() {
      const listening = state === 'listening';
      const holding = state === 'holding';
      const inserted = state === 'inserted';

      phone.dataset.state = state;
      phone.dataset.mode = mode;
      phone.dataset.appearance = appearance;

      const kbSrc = inserted ? 'screens/keyboard-inserted.webp' : 'screens/keyboard-idle.webp';
      if (keyboardImg.getAttribute('src') !== kbSrc) keyboardImg.src = kbSrc;

      const capSrc = listening ? 'screens/listening-controls.png' : 'screens/bubble-transparent.png';
      if (captureImg.getAttribute('src') !== capSrc) captureImg.src = capSrc;
      captureImg.alt = listening
        ? 'Actual Verrion Voice discard cross and confirm tick buttons'
        : 'Actual Verrion Voice floating bubble';

      waitingText.hidden = inserted;
      resultBlock.hidden = !inserted;
      confirmBtn.hidden = discardBtn.hidden = !listening;
      bubble.hidden = listening || inserted;

      bubble.setAttribute(
        'aria-label',
        mode === 'tap' ? 'Tap the floating bubble' : 'Hold and release the floating bubble'
      );

      if (holding) {
        waitingText.textContent = 'Keep holding while you speak…';
        statusText.textContent = 'Release to insert dictated text.';
      } else if (listening) {
        waitingText.textContent = 'Listening… speak, then tap the tick.';
        statusText.textContent = 'Tap the tick to insert, or the cross to discard.';
      } else if (inserted) {
        statusText.textContent = 'Inserted at cursor. Reset to try again.';
      } else if (mode === 'tap') {
        waitingText.textContent = 'Tap the bubble and speak.';
        statusText.textContent = 'Tap the floating bubble to start.';
      } else {
        waitingText.textContent = 'Hold the bubble while speaking.';
        statusText.textContent = 'Press and hold the floating bubble.';
      }

      highlightStep();
      syncWave();
    }

    function resetDemo() {
      state = 'idle';
      if (activePointer !== null && bubble.hasPointerCapture(activePointer)) {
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
        bubble.setPointerCapture(activePointer);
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
      scheduleHeroWave();
    });
    renderDemo();
  }

  // Raw speech -> Cleaned output showcase (#cleanup)
  const cleanupButtons = [...document.querySelectorAll('[data-cleanup]')];
  const rawEl = document.querySelector('#cleanup-raw');
  const outEl = document.querySelector('#cleanup-out');
  const rawNoteEl = document.querySelector('#cleanup-raw-note');
  const outNoteEl = document.querySelector('#cleanup-out-note');
  const badgeEl = document.querySelector('#cleanup-badge');

  const CLEANUP_CASES = {
    email: {
      badge: 'Email · Polished',
      rawParts: [
        'tell sarah ',
        { strike: 'uh wait no' },
        ' hi sarah we checked the report ',
        { strike: 'um' },
        ' can we review the changes tomorrow morning thanks'
      ],
      rawNote: 'Natural phrasing with false start and hesitation',
      out: 'Hi Sarah,\n\nWe checked the report. Can we review the changes tomorrow morning?\n\nThanks,',
      outNote: 'Email category detected automatically; sentence case and punctuation applied locally'
    },
    note: {
      badge: 'Natural · Final period',
      rawParts: [
        'pick up coffee filters on the way home ',
        { strike: 'oh and actually' },
        ' and send the revised schedule before five'
      ],
      rawNote: 'Quick mid-walk thought with self-correction',
      out: 'Pick up coffee filters on the way home, and send the revised schedule before five.',
      outNote: 'Removes false starts while preserving natural phrasing and the closing period'
    },
    dictionary: {
      badge: 'Dictionary · Spoken variant',
      rawParts: [
        'please assign the ticket to ',
        { strike: 'david pisnik' },
        ' in ',
        { strike: 'verion' },
        ' voice'
      ],
      rawNote: 'Phonetic misrecognition matched against saved local variants',
      out: 'Please assign the ticket to Dawid Pysznik in Verrion Voice.',
      outNote: 'Exact capitalisation and spelling applied after on-device recognition'
    },
    shortcut: {
      badge: 'Shortcut · Exact phrase',
      rawParts: ['send my meeting link'],
      rawNote: 'Expands only when dictated on its own, never inside longer sentences',
      out: 'https://calendar.example/meet/dawid-30m',
      outNote: 'Illustrative shortcut expansion triggered safely on standalone phrase'
    }
  };

  for (const btn of cleanupButtons) {
    btn.addEventListener('click', () => {
      const item = CLEANUP_CASES[btn.dataset.cleanup];
      if (!item || !rawEl || !outEl) return;
      for (const other of cleanupButtons) other.setAttribute('aria-pressed', String(other === btn));
      badgeEl.textContent = item.badge;
      rawEl.replaceChildren(
        ...item.rawParts.map((part) => {
          if (typeof part === 'string') return document.createTextNode(part);
          const s = document.createElement('s');
          s.textContent = part.strike;
          return s;
        })
      );
      rawNoteEl.textContent = item.rawNote;
      outEl.textContent = item.out;
      outNoteEl.textContent = item.outNote;
      if (bridgeWave && !motionQuery.matches) {
        setWaveLevel(bridgeWave, 0.78);
        setTimeout(() => setWaveLevel(bridgeWave, 0.48), 220);
      }
    });
  }

  // Inside the app screen switcher (#experience)
  const featureButtons = [...document.querySelectorAll('[data-feature]')];
  const featureImg = document.querySelector('#feature-image');
  const featureCap = document.querySelector('#feature-caption');
  const SCREENS = {
    style: {
      src: 'screens/style.webp',
      w: 608,
      h: 1338,
      alt: 'Actual Verrion Voice Style screen showing the Polished email preset',
      caption: 'Assign Personal, Work, or Email styles per app—or untick any app to fall back to standard Natural cleanup.'
    },
    dictionary: {
      src: 'screens/dictionary.webp',
      w: 810,
      h: 1800,
      alt: 'Actual Verrion Voice dictionary correction dialogue with Write as and Often heard as fields',
      caption: 'Teach local spelling corrections and optional spoken triggers. Corrections stay strictly on your device.'
    },
    models: {
      src: 'screens/models.webp',
      w: 818,
      h: 1800,
      alt: 'Actual Verrion Voice Parakeet speech model list showing 110M, Accurate local v2, and Multilingual v3',
      caption: 'Compare compact, accurate, and 25-language Parakeet models and switch anytime in Settings.'
    }
  };

  for (const btn of featureButtons) {
    btn.addEventListener('click', () => {
      const info = SCREENS[btn.dataset.feature];
      if (!info || !featureImg) return;
      for (const other of featureButtons) other.setAttribute('aria-pressed', String(other === btn));
      featureImg.src = info.src;
      featureImg.width = info.w;
      featureImg.height = info.h;
      featureImg.alt = info.alt;
      featureCap.textContent = info.caption;
    });
  }
})();
