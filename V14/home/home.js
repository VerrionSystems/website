(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fineMQ = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)');

  if (window.ScrollCraft && typeof window.ScrollCraft.mount === 'function') {
    window.ScrollCraft.mount();
  }

  var heroAct = document.getElementById('top');
  var heroSculpture = document.getElementById('hero-sculpture');
  var productsSection = document.getElementById('products');
  var hardwareStages = productsSection
    ? Array.prototype.slice.call(productsSection.querySelectorAll('.hardware-stage'))
    : [];

  var pointerTargetX = 0;
  var pointerTargetY = 0;
  var pointerCurrentX = 0;
  var pointerCurrentY = 0;
  var heroTickerId = 0;

  function computeActProgress(el, pinned) {
    if (!el) return 0;
    var rect = el.getBoundingClientRect();
    var vh = window.innerHeight || 900;
    if (pinned) {
      var travel = Math.max(rect.height - vh, 1);
      return Math.max(0, Math.min(1, -rect.top / travel));
    }
    return Math.max(0, Math.min(1, (vh - rect.top) / (rect.height + vh)));
  }

  function syncScrollUniforms() {
    if (heroAct && heroSculpture && !reduce) {
      var pHero = computeActProgress(heroAct, true);
      heroSculpture.style.setProperty('--vs-p', pHero.toFixed(4));
    }
    if (productsSection && hardwareStages.length && !reduce) {
      var pStage = computeActProgress(productsSection, false);
      for (var i = 0; i < hardwareStages.length; i++) {
        hardwareStages[i].style.setProperty('--stage-p', pStage.toFixed(4));
      }
    }
  }

  function pointerTick() {
    pointerCurrentX += (pointerTargetX - pointerCurrentX) * 0.1;
    pointerCurrentY += (pointerTargetY - pointerCurrentY) * 0.1;
    if (heroSculpture) {
      heroSculpture.style.setProperty('--px', pointerCurrentX.toFixed(4));
      heroSculpture.style.setProperty('--py', pointerCurrentY.toFixed(4));
    }
    syncScrollUniforms();
    if (
      Math.abs(pointerTargetX - pointerCurrentX) > 0.002 ||
      Math.abs(pointerTargetY - pointerCurrentY) > 0.002
    ) {
      heroTickerId = window.requestAnimationFrame(pointerTick);
    } else {
      heroTickerId = 0;
    }
  }

  function ensurePointerTick() {
    if (!heroTickerId && !reduce) {
      heroTickerId = window.requestAnimationFrame(pointerTick);
    }
  }

  if (!reduce) {
    window.addEventListener('scroll', syncScrollUniforms, { passive: true });
    syncScrollUniforms();

    if (heroAct && heroSculpture && fineMQ && fineMQ.matches) {
      heroAct.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var rect = heroSculpture.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        var nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
        var ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
        pointerTargetX = nx;
        pointerTargetY = ny;
        ensurePointerTick();
      }, { passive: true });

      heroAct.addEventListener('pointerleave', function () {
        pointerTargetX = 0;
        pointerTargetY = 0;
        ensurePointerTick();
      }, { passive: true });
    }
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
