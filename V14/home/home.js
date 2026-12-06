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
  var morphV = document.getElementById('morph-v');
  var morphRibbon = document.getElementById('morph-s-ribbon');
  var morphBarsHost = document.getElementById('morph-voice-bars');
  var morphBars = morphBarsHost
    ? Array.prototype.slice.call(morphBarsHost.querySelectorAll('rect'))
    : [];
  var morphAthlif = document.getElementById('morph-athlif');
  var morphButtons = heroSculpture
    ? Array.prototype.slice.call(heroSculpture.querySelectorAll('.morph-btn[data-morph-target]'))
    : [];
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

  function stageForT(t) {
    if (t < 0.32) return 'vs';
    if (t < 0.74) return 'voice';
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

    if (reduce) {
      if (morphV) {
        morphV.style.opacity = stage === 'athlif' ? '0' : '1';
        morphV.style.transform = 'none';
      }
      if (morphRibbon) {
        morphRibbon.style.opacity = stage === 'vs' ? '1' : '0';
        morphRibbon.style.transform = 'none';
      }
      var barStatic = stage === 'voice' ? '1' : '0';
      for (var k = 0; k < morphBars.length; k++) {
        morphBars[k].style.opacity = barStatic;
      }
      if (morphAthlif) {
        morphAthlif.style.opacity = stage === 'athlif' ? '1' : '0';
        morphAthlif.style.transform = 'none';
        morphAthlif.style.filter = 'none';
      }
      return;
    }

    /* 1. Shared V paths: pixel-locked through VS & Voice, then rotates 180deg into A handoff */
    var rotPhase = smoothstep(0.64, 0.86, t);
    var vFadeOut = smoothstep(0.75, 0.90, t);
    if (morphV) {
      morphV.style.opacity = (1 - vFadeOut).toFixed(3);
      morphV.style.transform =
        'rotate(' + (rotPhase * 180).toFixed(2) + 'deg) scale(' + (1 - rotPhase * 0.08).toFixed(3) + ')';
    }

    /* 2. VS copper S ribbon dissolves smoothly into acoustic Voice bars */
    var ribbonOut = smoothstep(0.16, 0.42, t);
    if (morphRibbon) {
      morphRibbon.style.opacity = (1 - ribbonOut).toFixed(3);
      morphRibbon.style.transform = 'scale(' + (1 - ribbonOut * 0.04).toFixed(3) + ')';
    }

    /* 3. 52 Voice bars cascade across the S curve and clear before the V flips */
    var totalBars = morphBars.length || 1;
    for (var i = 0; i < morphBars.length; i++) {
      var u = i / Math.max(totalBars - 1, 1);
      var enterBar = smoothstep(0.18 + u * 0.14, 0.34 + u * 0.14, t);
      var exitBar = smoothstep(0.58 + u * 0.12, 0.70 + u * 0.12, t);
      var barOp = clamp01(enterBar * (1 - exitBar));
      morphBars[i].style.opacity = barOp.toFixed(3);
    }

    /* 4. Athlif distressed A rises cleanly out of the inverted V geometry */
    var athlifIn = smoothstep(0.73, 0.91, t);
    if (morphAthlif) {
      var athlifScale = 0.9 + 0.1 * athlifIn;
      var athlifBlur = (1 - athlifIn) * 3.5;
      morphAthlif.style.opacity = athlifIn.toFixed(3);
      morphAthlif.style.transform = 'scale(' + athlifScale.toFixed(3) + ')';
      morphAthlif.style.filter = athlifBlur > 0.05 ? 'blur(' + athlifBlur.toFixed(2) + 'px)' : 'none';
    }
  }

  function stepMorph() {
    currentT += (targetT - currentT) * (reduce ? 1 : 0.15);
    if (Math.abs(targetT - currentT) <= 0.002) {
      currentT = targetT;
    }
    if (Math.abs(currentT - renderedT) > 0.0005 || renderedT < 0) {
      renderedT = currentT;
      renderMorph(currentT);
    }
    if (Math.abs(targetT - currentT) > 0.002) {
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

  /* Morph controls (click at any scroll position, plus pill hover preview) */
  for (var m = 0; m < morphButtons.length; m++) {
    (function (btn) {
      btn.addEventListener('click', function () {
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
          animateToMorph(key === 'voice' ? 0.52 : 1);
        });
        pill.addEventListener('pointerleave', function () {
          if (manualLock) return;
          if ((window.scrollY || window.pageYOffset || 0) > 40) return;
          animateToMorph(0);
        });
      })(heroPills[hp]);
    }
  }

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
