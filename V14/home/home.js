(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var smallMQ = window.matchMedia && window.matchMedia('(max-width: 860px)');
  var fineMQ = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)');

  if (window.ScrollCraft && typeof window.ScrollCraft.mount === 'function') {
    window.ScrollCraft.mount();
  }

  var heroAct = document.getElementById('top');
  var heroSculpture = document.getElementById('hero-sculpture');
  var morphPoster = document.getElementById('morph-poster');
  var morphVideo = document.getElementById('morph-video');
  var morphStatic = document.getElementById('morph-static');
  var morphButtons = heroSculpture
    ? Array.prototype.slice.call(heroSculpture.querySelectorAll('.morph-btn[data-morph-target]'))
    : [];
  var voiceBtn = heroSculpture
    ? heroSculpture.querySelector('.morph-btn[data-morph-btn="voice"]')
    : null;
  var midT = parseFloat((voiceBtn && voiceBtn.getAttribute('data-morph-target')) || '0.5');
  if (!isFinite(midT) || midT <= 0.1 || midT >= 0.9) midT = 0.5;

  var heroPills = heroAct
    ? Array.prototype.slice.call(heroAct.querySelectorAll('.product-pill[data-pill-product]'))
    : [];

  var approachSection = document.getElementById('approach');
  var approachFill = document.getElementById('approach-rule-fill');
  var productsSection = document.getElementById('products');
  var hardwareStages = productsSection
    ? Array.prototype.slice.call(productsSection.querySelectorAll('.hardware-stage'))
    : [];

  function clamp01(x) {
    return x < 0 ? 0 : x > 1 ? 1 : x;
  }

  function smoothstep(edge0, edge1, x) {
    var t = clamp01((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  function computeActProgress(el, pinned) {
    if (!el) return 0;
    var rect = el.getBoundingClientRect();
    var vh = window.innerHeight || 900;
    if (pinned) {
      var travel = Math.max(rect.height - vh, 1);
      return clamp01(-rect.top / travel);
    }
    return clamp01((vh - rect.top) / (rect.height + vh));
  }

  /* Morph state: driven by scroll on desktop pin, plus stage buttons & pill hover */
  var currentT = 0;
  var targetT = 0;
  var renderedT = -1;
  var manualLock = false;
  var morphTickerId = 0;
  var lastScrollY = window.scrollY || window.pageYOffset || 0;

  var videoReady = false;
  var videoDuration = 0;
  var videoPrimed = false;

  var staticSources = {
    vs: '/home/vs-mark-dark.svg',
    voice: '/voice/mark.svg',
    athlif: '/home/athlif-a.svg'
  };

  function stageForT(t) {
    if (t < midT * 0.62) return 'vs';
    if (t < midT + (1 - midT) * 0.48) return 'voice';
    return 'athlif';
  }

  function renderMorph(t) {
    t = clamp01(t);
    var stage = stageForT(t);

    if (heroSculpture) {
      heroSculpture.setAttribute('data-morph-stage', stage);
    }
    for (var b = 0; b < morphButtons.length; b++) {
      var btn = morphButtons[b];
      var match = btn.getAttribute('data-morph-btn') === stage;
      btn.setAttribute('aria-pressed', match ? 'true' : 'false');
    }
    for (var p = 0; p < heroPills.length; p++) {
      var pill = heroPills[p];
      var pillMatch = pill.getAttribute('data-pill-product') === stage;
      pill.setAttribute('data-morph-match', pillMatch ? 'true' : 'false');
    }

    if (reduce && morphStatic) {
      var nextSrc = staticSources[stage] || staticSources.vs;
      if (morphStatic.getAttribute('src') !== nextSrc) {
        morphStatic.setAttribute('src', nextSrc);
      }
    }
  }

  function syncVideoToT(t) {
    if (reduce || !morphVideo || !videoReady || !videoDuration) return false;
    var desired = clamp01(t) * videoDuration;
    if (Math.abs(desired - morphVideo.currentTime) <= 0.016) return false;
    if (morphVideo.seeking) return true;
    try {
      morphVideo.currentTime = desired;
    } catch (err) {
      return false;
    }
    return true;
  }

  function stepMorph() {
    currentT += (targetT - currentT) * (reduce ? 1 : 0.16);
    if (Math.abs(targetT - currentT) <= 0.002) {
      currentT = targetT;
    }
    if (Math.abs(currentT - renderedT) > 0.0005 || renderedT < 0) {
      renderedT = currentT;
      renderMorph(currentT);
    }
    var keepSeeking = syncVideoToT(currentT);
    if (Math.abs(targetT - currentT) > 0.002 || keepSeeking) {
      morphTickerId = window.requestAnimationFrame(stepMorph);
    } else {
      morphTickerId = 0;
    }
  }

  function animateToMorph(val) {
    targetT = clamp01(val);
    if (reduce) {
      currentT = targetT;
      renderedT = targetT;
      renderMorph(targetT);
      return;
    }
    if (!morphTickerId) {
      morphTickerId = window.requestAnimationFrame(stepMorph);
    }
  }

  function syncScrollUniforms() {
    var scrollNow = window.scrollY || window.pageYOffset || 0;
    var scrollMoved = Math.abs(scrollNow - lastScrollY) > 2;
    lastScrollY = scrollNow;

    if (scrollMoved) {
      manualLock = false;
    }

    if (heroAct && !reduce && !(smallMQ && smallMQ.matches) && !manualLock) {
      var pHero = computeActProgress(heroAct, true);
      animateToMorph(pHero);
    }

    if (approachSection && approachFill && !reduce) {
      var pApproach = computeActProgress(approachSection, false);
      var fill = 0.22 + 0.78 * smoothstep(0.08, 0.62, pApproach);
      approachFill.style.transform = 'scaleX(' + fill.toFixed(4) + ')';
    }

    if (productsSection && hardwareStages.length && !reduce) {
      var pStage = computeActProgress(productsSection, false);
      for (var i = 0; i < hardwareStages.length; i++) {
        hardwareStages[i].style.setProperty('--stage-p', pStage.toFixed(4));
      }
    }
  }

  function markVideoReady() {
    if (videoReady) return;
    if (!morphVideo || morphVideo.readyState < 2) return;
    videoReady = true;
    if (heroSculpture) {
      heroSculpture.classList.add('is-video-ready');
    }
    syncVideoToT(currentT);
  }

  function primeMobileVideo() {
    if (videoPrimed || reduce || !morphVideo || !morphVideo.src) return;
    videoPrimed = true;
    try {
      var playPromise = morphVideo.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then(function () {
          morphVideo.pause();
          markVideoReady();
          syncVideoToT(currentT);
        }).catch(function () {});
      }
    } catch (err) {}
  }

  function initMorphVideo() {
    if (!morphVideo) return;
    if (reduce) {
      if (morphPoster) morphPoster.setAttribute('hidden', '');
      morphVideo.setAttribute('hidden', '');
      if (morphStatic) morphStatic.removeAttribute('hidden');
      return;
    }

    var src = morphVideo.getAttribute('data-morph-src');
    if (!src) return;

    morphVideo.addEventListener('loadedmetadata', function () {
      var rawDur = morphVideo.duration;
      if (isFinite(rawDur) && rawDur > 0.1) {
        videoDuration = Math.max(rawDur - 0.04, 0.01);
        try {
          morphVideo.currentTime = clamp01(currentT) * videoDuration;
        } catch (err) {}
      }
    });

    morphVideo.addEventListener('loadeddata', markVideoReady);
    morphVideo.addEventListener('canplay', markVideoReady);
    morphVideo.addEventListener('seeked', function () {
      markVideoReady();
      if (!morphTickerId && Math.abs(clamp01(targetT) * videoDuration - morphVideo.currentTime) > 0.016) {
        morphTickerId = window.requestAnimationFrame(stepMorph);
      }
    });

    function attachSource(url) {
      morphVideo.preload = 'auto';
      morphVideo.src = url;
      morphVideo.load();
    }

    if (window.fetch) {
      window.fetch(src, { credentials: 'same-origin' })
        .then(function (res) {
          if (!res.ok) throw new Error('Video HTTP ' + res.status);
          return res.blob();
        })
        .then(function (blob) {
          attachSource(URL.createObjectURL(blob));
        })
        .catch(function () {
          attachSource(src);
        });
    } else {
      attachSource(src);
    }

    window.addEventListener('pointerdown', primeMobileVideo, { once: true, passive: true });
    window.addEventListener('touchstart', primeMobileVideo, { once: true, passive: true });
  }

  /* Morph controls (click at any scroll position, plus pill hover preview) */
  for (var m = 0; m < morphButtons.length; m++) {
    (function (btn) {
      btn.addEventListener('click', function () {
        primeMobileVideo();
        var goal = parseFloat(btn.getAttribute('data-morph-target') || '0');
        manualLock = true;
        animateToMorph(goal);
      });
    })(morphButtons[m]);
  }

  if (!reduce && fineMQ && fineMQ.matches) {
    for (var hp = 0; hp < heroPills.length; hp++) {
      (function (pill) {
        pill.addEventListener('pointerenter', function () {
          if (manualLock) return;
          if ((window.scrollY || window.pageYOffset || 0) > 40) return;
          var key = pill.getAttribute('data-pill-product');
          animateToMorph(key === 'voice' ? midT : 1);
        });
        pill.addEventListener('pointerleave', function () {
          if (manualLock) return;
          if ((window.scrollY || window.pageYOffset || 0) > 40) return;
          animateToMorph(0);
        });
      })(heroPills[hp]);
    }
  }

  initMorphVideo();
  renderMorph(0);
  if (!reduce) {
    window.addEventListener('scroll', syncScrollUniforms, { passive: true });
    syncScrollUniforms();
  }

  /* Showcase chamber switcher scoped strictly to #products */
  if (productsSection) {
    var chamber = productsSection.querySelector('.chamber');
    var tabs = Array.prototype.slice.call(
      productsSection.querySelectorAll('.chamber-tabs [role="tab"][data-product]')
    );
    var panels = Array.prototype.slice.call(
      productsSection.querySelectorAll('.chamber-panel[data-product]')
    );

    function activateProduct(key) {
      if (!chamber) return;
      chamber.setAttribute('data-active-product', key);
      for (var i = 0; i < tabs.length; i++) {
        var tab = tabs[i];
        var active = tab.getAttribute('data-product') === key;
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.setAttribute('tabindex', active ? '0' : '-1');
      }
      for (var j = 0; j < panels.length; j++) {
        var panel = panels[j];
        var match = panel.getAttribute('data-product') === key;
        if (match) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', '');
      }
    }

    for (var t = 0; t < tabs.length; t++) {
      (function (idx) {
        var tab = tabs[idx];
        tab.addEventListener('click', function () {
          activateProduct(tab.getAttribute('data-product'));
        });
        tab.addEventListener('keydown', function (e) {
          var next = idx;
          if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
          else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
          else if (e.key === 'Home') next = 0;
          else if (e.key === 'End') next = tabs.length - 1;
          else return;

          e.preventDefault();
          var targetTab = tabs[next];
          activateProduct(targetTab.getAttribute('data-product'));
          targetTab.focus();
        });
      })(t);
    }
  }

  /* Copy corporate contact address button */
  var copyBtn = document.getElementById('copy-email-btn');
  var copyFeedback = document.getElementById('copy-feedback');
  if (copyBtn && copyFeedback) {
    var resetTimer = 0;
    copyBtn.addEventListener('click', function () {
      var address = copyBtn.getAttribute('data-email') || 'hello@verrionsystems.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(address).then(function () {
          copyFeedback.textContent = 'Copied';
        }).catch(function () {
          copyFeedback.textContent = address;
        });
      } else {
        copyFeedback.textContent = address;
      }
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(function () {
        copyFeedback.textContent = '';
      }, 2800);
    });
  }
})();
