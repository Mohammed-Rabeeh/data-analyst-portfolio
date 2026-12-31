/**
 * React Bits FoldSend Component (Vanilla JS & Web Animations API)
 * Paper-plane wing fold, pill collapse, takeoff flight & status feedback.
 */
(function(root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.FoldSend = factory();
  }
})(typeof self !== 'undefined' ? self : this, function() {
  'use strict';

  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const FOLDS = [
    [
      'M4 12 Q2 11 4 10.4 L26 3.8 Q29 3 28 6 L21 28 Q20.4 30 19.3 28 L14 18 Q13.8 17.5 13.2 17.2 Z',
      'M4 11 Q2 10 4 10 L28 9 Q30 9 28 11 L9 23 Q7 24 8 22 L12 16 Q12.5 15 11 14.5 Z',
      'M4 9 Q2 7 5 7.4 L29 11 Q31 11.4 29 13 L9 27 Q7 28 8 26 L11 16 Q11.2 15.4 10.5 15 Z'
    ],
    ['M14 18 L27.5 4.5', 'M12 15 L28 10', 'M11 15.5 L29 12'],
    ['M14 18 L14 18 L14 18', 'M12 15 L9 22 L15 18', 'M11 15.5 L16 22 L17 14.5']
  ];

  // Parse path strings into template + numeric arrays for smooth morphing
  function parsePath(d) {
    const nums = [];
    const template = d.replace(/-?\d*\.?\d+/g, (m) => {
      nums.push(parseFloat(m));
      return '__N__';
    });
    return { template, nums };
  }

  const PARSED_FOLDS = FOLDS.map((stages) => stages.map(parsePath));

  function interpolatePath(parsedA, parsedB, t) {
    let idx = 0;
    return parsedA.template.replace(/__N__/g, () => {
      const a = parsedA.nums[idx];
      const b = parsedB.nums[idx];
      idx++;
      return (a + (b - a) * t).toFixed(2);
    });
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  class FoldSend {
    constructor(container, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      if (!this.container) return;

      this.options = Object.assign({
        onSend: null,
        onSuccess: null,
        onError: null,
        label: 'Send Message',
        pendingLabel: 'Sending',
        successLabel: 'Sent',
        retryLabel: 'Try again',
        background: '#242426',
        color: '#fafafa',
        successColor: '#8cd8b6',
        errorColor: '#f29b91',
        width: 176,
        height: 50,
        radius: 15,
        foldDuration: 480,
        flightDuration: 570,
        resetDelay: 1700,
        disabled: false,
        className: ''
      }, options);

      this.reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.stage = 'ready';
      this.locked = false;
      this.version = 0;
      this.timer = null;
      this.morphRaf = null;
      this.waitAnim = null;

      this.render();
      this.applyState('ready');
    }

    render() {
      const o = this.options;
      const glyph = Math.round(o.height * 0.46);
      const fontSize = Math.min(18, Math.max(13, o.height * 0.295));
      const baseRadius = Math.min(o.height / 2, o.radius);

      this.btn = document.createElement('button');
      this.btn.type = 'button';
      this.btn.className = `fold-send${o.className ? ` ${o.className}` : ''}`;
      this.btn.disabled = !!o.disabled;
      this.btn.style.color = o.color;
      this.btn.style.width = `${o.width}px`;
      this.btn.style.height = `${o.height}px`;
      this.btn.style.borderRadius = `${baseRadius}px`;
      this.btn.style.fontSize = `${fontSize}px`;
      this.btn.style.opacity = o.disabled ? '0.5' : '1';

      this.surface = document.createElement('span');
      this.surface.className = 'fold-send__surface';
      this.surface.setAttribute('aria-hidden', 'true');
      this.surface.style.background = o.background;
      this.surface.style.width = `${o.width}px`;
      this.surface.style.borderRadius = `${baseRadius}px`;

      this.row = document.createElement('span');
      this.row.className = 'fold-send__row';
      this.row.setAttribute('aria-hidden', 'true');

      this.tile = document.createElement('span');
      this.tile.className = 'fold-send__tile';
      this.tile.style.width = `${glyph}px`;
      this.tile.style.height = `${glyph}px`;

      this.labelWrap = document.createElement('span');
      this.labelWrap.className = 'fold-send__label';

      this.labelText = document.createElement('span');
      this.labelText.className = 'fold-send__text';
      this.labelText.style.width = 'max-content';
      this.labelText.style.maxWidth = `${Math.max(0, o.width - glyph - 24)}px`;
      this.labelText.textContent = o.label;
      this.labelWrap.appendChild(this.labelText);

      this.sr = document.createElement('span');
      this.sr.className = 'fold-send__sr';
      this.sr.setAttribute('role', 'status');

      this.row.appendChild(this.tile);
      this.row.appendChild(this.labelWrap);

      this.btn.appendChild(this.surface);
      this.btn.appendChild(this.row);
      this.btn.appendChild(this.sr);

      this.btn.addEventListener('click', () => this.send());

      this.container.innerHTML = '';
      this.container.appendChild(this.btn);
    }

    buildPlaneTile() {
      this.tile.innerHTML = '';

      const planeWrap = document.createElement('span');
      planeWrap.className = 'fold-send__plane';

      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('class', 'fold-send__paper');
      svg.setAttribute('viewBox', '0 0 32 32');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2.15');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');

      this.planePaths = FOLDS.map((stages, i) => {
        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('d', stages[0]);
        p.setAttribute('fill', 'currentColor');
        p.setAttribute('fill-opacity', i === 2 ? '0.29' : '0');
        p.setAttribute('stroke-width', i === 2 ? '1.45' : '2.15');
        p.style.opacity = i === 2 ? '0' : '1';
        svg.appendChild(p);
        return p;
      });

      planeWrap.appendChild(svg);
      this.tile.appendChild(planeWrap);
      this.planeWrap = planeWrap;
      this.planeSvg = svg;
    }

    buildStatusTile(failed) {
      const o = this.options;
      const fold = this.reduce ? 0 : Math.max(0, o.foldDuration);
      const weight = this.reduce ? 0 : Math.min(fold / 1000, 0.32);

      this.tile.innerHTML = '';
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('class', 'fold-send__paper');
      svg.setAttribute('viewBox', '0 0 32 32');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', failed ? o.errorColor : o.successColor);
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('stroke-width', '2.6');

      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', failed ? 'M5 11 A12 12 0 1 1 5 21 M5 4 V12 H13' : 'M5.5 16 L12.5 23 L26.5 9');
      svg.appendChild(path);
      this.tile.appendChild(svg);

      if (!this.reduce && weight > 0) {
        svg.animate(
          [
            { transform: `scale(0.65) rotate(${failed ? -120 : -10}deg)`, opacity: 0 },
            { transform: 'scale(1) rotate(0deg)', opacity: 1 }
          ],
          { duration: weight * 1000, easing: EASE, fill: 'forwards' }
        );
        if (!failed) {
          const len = 34;
          path.style.strokeDasharray = `${len}`;
          path.animate(
            [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
            { duration: weight * 1000, easing: EASE, fill: 'forwards' }
          );
        }
      }
    }

    animateMorph(durationMs) {
      if (this.morphRaf) cancelAnimationFrame(this.morphRaf);
      if (this.reduce || durationMs <= 0) {
        this.planePaths.forEach((p, i) => {
          p.setAttribute('d', FOLDS[i][2]);
          if (i === 2) p.style.opacity = '0.85';
        });
        return;
      }

      const start = performance.now();
      const tick = (now) => {
        const raw = Math.min(1, (now - start) / durationMs);
        const eased = easeInOut(raw);
        const seg = eased < 0.5 ? 0 : 1;
        const localT = seg === 0 ? eased * 2 : (eased - 0.5) * 2;

        this.planePaths.forEach((p, i) => {
          const d = interpolatePath(PARSED_FOLDS[i][seg], PARSED_FOLDS[i][seg + 1], localT);
          p.setAttribute('d', d);
          if (i === 2) p.style.opacity = String(0.85 * Math.min(1, raw * 1.4));
        });

        if (raw < 1 && this.stage === 'fold') {
          this.morphRaf = requestAnimationFrame(tick);
        }
      };
      this.morphRaf = requestAnimationFrame(tick);
    }

    spawnTrails(flightMs) {
      if (this.reduce || flightMs <= 0) return;
      const trailSvg = document.createElementNS(SVG_NS, 'svg');
      trailSvg.setAttribute('aria-hidden', 'true');
      trailSvg.setAttribute('class', 'fold-send__trail');
      trailSvg.setAttribute('viewBox', '0 0 32 32');
      trailSvg.setAttribute('fill', 'none');
      trailSvg.setAttribute('stroke', 'currentColor');
      trailSvg.setAttribute('stroke-linecap', 'round');

      const ds = ['M-6 17 Q55 14 148 -114', 'M2 23 Q45 22 103 -42'];
      ds.forEach((d, i) => {
        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('d', d);
        p.setAttribute('stroke-width', i ? '1.5' : '2');
        trailSvg.appendChild(p);

        const len = 210;
        p.style.strokeDasharray = `42 ${len}`;
        p.animate(
          [
            { strokeDashoffset: 42, opacity: 0 },
            { strokeDashoffset: -10, opacity: 0.5, offset: 0.4 },
            { strokeDashoffset: -90, opacity: 0.36, offset: 0.7 },
            { strokeDashoffset: -210, opacity: 0 }
          ],
          { duration: flightMs, easing: 'ease-in', fill: 'forwards' }
        );
      });

      this.tile.insertBefore(trailSvg, this.planeWrap);
    }

    applyState(stage) {
      this.stage = stage;
      const o = this.options;
      const pending = stage === 'fold' || stage === 'wait' || stage === 'fly';
      const done = stage === 'done';
      const failed = stage === 'error';
      const flying = stage === 'fly';

      const fold = this.reduce ? 0 : Math.max(0, o.foldDuration);
      const flight = this.reduce ? 0 : Math.max(0, o.flightDuration);
      const weight = this.reduce ? 0 : Math.min(fold / 1000, 0.32);
      const collapseDelay = pending ? weight * 0.22 : 0;

      const text = done ? o.successLabel : failed ? o.retryLabel : pending ? o.pendingLabel : o.label;
      this.btn.setAttribute('data-state', stage);
      this.btn.setAttribute('aria-label', failed ? `Send failed. ${o.retryLabel}` : text);
      this.btn.setAttribute('aria-disabled', String(!!o.disabled || pending || done));
      this.btn.setAttribute('aria-busy', String(pending));
      this.btn.style.cursor = o.disabled ? 'not-allowed' : pending ? 'progress' : done ? 'default' : 'pointer';

      this.sr.textContent = pending ? o.pendingLabel : done ? o.successLabel : failed ? 'Send failed' : '';

      // Surface width & radius
      const targetWidth = pending
        ? o.height + 12
        : done
          ? Math.min(o.width, o.height + 37 + o.successLabel.length * o.height * 0.145)
          : o.width;
      const targetRadius = pending
        ? Math.min(o.height / 2, o.radius + 4)
        : Math.min(o.height / 2, o.radius);

      this.surface.style.transition = weight > 0
        ? `width ${weight}s ${EASE} ${collapseDelay}s, border-radius ${weight}s ${EASE} ${collapseDelay}s`
        : 'none';
      this.surface.style.width = `${targetWidth}px`;
      this.surface.style.borderRadius = `${targetRadius}px`;

      // Label collapse & blur
      if (weight > 0) {
        this.labelWrap.style.transition =
          `width ${weight}s ${EASE} ${collapseDelay}s, opacity ${weight * (pending ? 0.22 : 0.58)}s ${EASE} ${pending ? 0 : weight * 0.35}s, transform ${weight}s ${EASE}, filter ${weight}s ${EASE}`;
      } else {
        this.labelWrap.style.transition = 'none';
      }

      if (pending) {
        this.labelWrap.style.width = '0px';
        this.labelWrap.style.opacity = '0';
        this.labelWrap.style.transform = 'translateX(-6px)';
        this.labelWrap.style.filter = this.reduce ? 'none' : 'blur(3px)';
      } else {
        this.labelWrap.style.width = `${this.labelText.scrollWidth + 2}px`;
        this.labelWrap.style.opacity = '1';
        this.labelWrap.style.transform = 'translateX(0px)';
        this.labelWrap.style.filter = 'blur(0px)';
        if (this.labelText.textContent !== text) {
          this.labelText.textContent = text;
          this.labelWrap.style.width = `${this.labelText.scrollWidth + 2}px`;
          if (!this.reduce && weight > 0) {
            this.labelText.animate(
              [{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }],
              { duration: weight * 800, easing: EASE, fill: 'forwards' }
            );
          }
        }
      }

      if (this.waitAnim) {
        this.waitAnim.cancel();
        this.waitAnim = null;
      }

      if (stage === 'ready') {
        this.buildPlaneTile();
      } else if (stage === 'fold') {
        this.buildPlaneTile();
        this.animateMorph(fold);
        if (!this.reduce && fold > 0) {
          this.planeSvg.animate(
            [
              { transform: 'scale(1) rotate(0deg) rotateX(0deg) rotateY(0deg)' },
              { transform: 'scale(0.86) rotate(-16deg) rotateX(58deg) rotateY(20deg)', offset: 0.45 },
              { transform: 'scale(1) rotate(0deg) rotateX(-10deg) rotateY(0deg)', offset: 0.8 },
              { transform: 'scale(1) rotate(0deg) rotateX(0deg) rotateY(0deg)' }
            ],
            { duration: fold, easing: 'ease-in-out', fill: 'forwards' }
          );
        }
      } else if (stage === 'wait') {
        if (!this.reduce && this.planeWrap) {
          this.waitAnim = this.planeWrap.animate(
            [
              { transform: 'translateY(0px) rotate(0deg)' },
              { transform: 'translateY(-2px) rotate(-4deg)' },
              { transform: 'translateY(0px) rotate(0deg)' }
            ],
            { duration: 1150, easing: 'ease-in-out', iterations: Infinity }
          );
        }
      } else if (flying) {
        const travel = Math.min(o.width * 0.78, o.height * 2.35);
        this.spawnTrails(flight);
        if (!this.reduce && this.planeWrap && flight > 0) {
          this.planeWrap.animate(
            [
              { transform: 'translate(0px, 0px) rotate(0deg) rotateX(0deg) scale(1)', opacity: 1 },
              { transform: 'translate(-6px, 2px) rotate(6deg) rotateX(23deg) scale(0.94)', opacity: 1, offset: 0.18 },
              { transform: `translate(${(travel * 0.15).toFixed(1)}px, ${(-o.height * 0.1).toFixed(1)}px) rotate(-6deg) rotateX(4deg) scale(1.1)`, opacity: 1, offset: 0.46 },
              { transform: `translate(${(travel * 0.57).toFixed(1)}px, ${(-o.height * 0.76).toFixed(1)}px) rotate(-23deg) rotateX(-24deg) scale(0.94)`, opacity: 0.92, offset: 0.74 },
              { transform: `translate(${travel.toFixed(1)}px, ${(-o.height * 2.2).toFixed(1)}px) rotate(-43deg) rotateX(-55deg) scale(0.55)`, opacity: 0 }
            ],
            { duration: flight, easing: 'ease-in', fill: 'forwards' }
          );
        }
      } else if (done || failed) {
        this.buildStatusTile(failed);
      }
    }

    send() {
      const o = this.options;
      if (o.disabled || this.locked) return;
      this.locked = true;

      const token = ++this.version;
      const active = () => token === this.version;
      const later = (ms, fn) => {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => {
          if (active()) fn();
        }, ms);
      };

      const fold = this.reduce ? 0 : Math.max(0, o.foldDuration);
      const flight = this.reduce ? 0 : Math.max(0, o.flightDuration);

      const finish = () => {
        this.applyState('done');
        later(Math.max(0, o.resetDelay), () => {
          this.locked = false;
          this.applyState('ready');
        });
        if (typeof o.onSuccess === 'function') o.onSuccess();
      };

      let folded = false;
      let result = 'pending';
      let errReason;

      const settle = () => {
        if (!active() || !folded) return;
        if (result === 'pending') {
          this.applyState('wait');
          return;
        }
        if (result === 'failed') {
          this.locked = false;
          this.applyState('error');
          if (typeof o.onError === 'function') o.onError(errReason);
          return;
        }
        if (!flight) {
          finish();
          return;
        }
        this.applyState('fly');
        later(flight, finish);
      };

      this.applyState('fold');
      later(fold, () => {
        folded = true;
        settle();
      });

      Promise.resolve()
        .then(() => {
          if (active() && typeof o.onSend === 'function') return o.onSend();
        })
        .then(
          () => {
            result = 'sent';
            settle();
          },
          (reason) => {
            errReason = reason;
            result = 'failed';
            settle();
          }
        );
    }

    destroy() {
      this.version++;
      clearTimeout(this.timer);
      if (this.morphRaf) cancelAnimationFrame(this.morphRaf);
      if (this.container) this.container.innerHTML = '';
    }
  }

  return FoldSend;
});
