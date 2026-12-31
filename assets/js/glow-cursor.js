/**
 * Custom Data Analyst Cyan & Dark-Navy Cursor
 * - Zero-lag center cyan dot (#38BDF8)
 * - Smooth trailing ring & soft dark-blue/cyan outer glow
 * - Hover expansion on buttons, links, cards & clickable elements
 * - Subtle magnetic pull on interactive buttons
 * - Disabled on touch/mobile devices and prefers-reduced-motion
 */
(function() {
  'use strict';

  function initCustomCursor() {
    const isFinePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || reduceMotion) return;

    const container = document.getElementById('glow-cursor-container');
    if (!container) return;

    // Build cursor elements inside #glow-cursor-container
    container.innerHTML = '';
    const glowEl = document.createElement('div');
    glowEl.className = 'custom-cursor-glow';
    const ringEl = document.createElement('div');
    ringEl.className = 'custom-cursor-ring';
    const dotEl = document.createElement('div');
    dotEl.className = 'custom-cursor-dot';

    container.appendChild(glowEl);
    container.appendChild(ringEl);
    container.appendChild(dotEl);

    document.documentElement.classList.add('has-custom-cursor');

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let glowX = -100;
    let glowY = -100;
    let visible = false;
    let raf = 0;

    const INTERACTIVE_SELECTOR = [
      'a',
      'button',
      '[role="button"]',
      '.pixel-card',
      '.folder-float__trigger',
      '.cv-btn',
      '.fold-send',
      '.hold-button',
      '.date-pill'
    ].join(',');

    const MAGNETIC_SELECTOR = [
      '.cv-btn',
      '.fold-send',
      '.bento-icon-btn',
      '#contact a.rounded-2xl',
      '#contact a.rounded-full',
      '#experience .date-pill',
      '#certifications .date-pill'
    ].join(',');

    let activeMagnetic = null;

    function setVisibility(show) {
      visible = show;
      const op = show ? '1' : '0';
      dotEl.style.opacity = op;
      ringEl.style.opacity = op;
      glowEl.style.opacity = op;
    }

    function tick() {
      raf = 0;
      if (!visible || document.hidden) return;

      // Smooth trailing ring & outer glow
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      glowX += (mouseX - glowX) * 0.12;
      glowY += (mouseY - glowY) * 0.12;

      ringEl.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0)`;
      glowEl.style.transform = `translate3d(${glowX.toFixed(2)}px, ${glowY.toFixed(2)}px, 0)`;

      if (Math.abs(mouseX - ringX) > 0.15 || Math.abs(mouseY - ringY) > 0.15 ||
          Math.abs(mouseX - glowX) > 0.15 || Math.abs(mouseY - glowY) > 0.15) {
        raf = requestAnimationFrame(tick);
      }
    }

    function updateMagnetic(target) {
      const magEl = target ? target.closest(MAGNETIC_SELECTOR) : null;
      if (activeMagnetic && activeMagnetic !== magEl) {
        activeMagnetic.style.transform = '';
        activeMagnetic = null;
      }
      if (magEl) {
        activeMagnetic = magEl;
        const rect = magEl.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const dx = Math.max(-6, Math.min(6, (mouseX - cx) * 0.16));
        const dy = Math.max(-6, Math.min(6, (mouseY - cy) * 0.16));
        magEl.style.transition = 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)';
        magEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      }
    }

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      mouseX = e.clientX;
      mouseY = e.clientY;

      // Zero-lag center dot
      dotEl.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;

      if (!visible) {
        ringX = mouseX;
        ringY = mouseY;
        glowX = mouseX;
        glowY = mouseY;
        setVisibility(true);
      }

      const target = e.target instanceof Element ? e.target : null;
      const isInteractive = !!(target && target.closest(INTERACTIVE_SELECTOR));
      container.classList.toggle('is-hover', isInteractive);
      updateMagnetic(target);

      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      container.classList.add('is-down');
    }, { passive: true });

    window.addEventListener('pointerup', () => {
      container.classList.remove('is-down');
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', () => {
      setVisibility(false);
      container.classList.remove('is-hover', 'is-down');
      if (activeMagnetic) {
        activeMagnetic.style.transform = '';
        activeMagnetic = null;
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCustomCursor);
  } else {
    initCustomCursor();
  }
})();
