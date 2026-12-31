/**
 * Data Analytics & Business Intelligence Animated Background
 * - Subtle animated bar & trend-line chart patterns
 * - Floating data points with thin relationship-connecting lines
 * - Soft mouse-following cyan/blue glow
 * Optimized for smooth performance and respects prefers-reduced-motion.
 */
(function() {
  'use strict';

  function initTechBg() {
    const canvas = document.getElementById('tech-particles-canvas');
    const glowEl = document.getElementById('tech-mouse-glow');
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        let width = window.innerWidth;
        let height = window.innerHeight;
        let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        let nodes = [];
        let bars = [];
        let raf = 0;

        function targetNodeCount() {
          if (width < 640) return 22;
          if (width < 1024) return 34;
          return 46;
        }

        function makeNode() {
          const isCyan = Math.random() > 0.4;
          return {
            x: Math.random() * width,
            y: Math.random() * height,
            r: 1.0 + Math.random() * 1.4,
            vx: (Math.random() - 0.5) * 0.2,
            vy: (Math.random() - 0.5) * 0.16 - 0.04,
            alpha: 0.12 + Math.random() * 0.22,
            phase: Math.random() * Math.PI * 2,
            pulseSpeed: 0.45 + Math.random() * 0.8,
            color: isCyan ? '56, 189, 248' : '96, 165, 250'
          };
        }

        function buildBars() {
          const count = width < 640 ? 12 : width < 1024 ? 18 : 26;
          bars = [];
          for (let i = 0; i < count; i++) {
            bars.push({
              baseRatio: 0.07 + Math.random() * 0.16,
              phase: i * 0.45 + Math.random() * 0.8,
              speed: 0.35 + Math.random() * 0.25
            });
          }
        }

        function resize() {
          width = Math.max(1, window.innerWidth);
          height = Math.max(1, window.innerHeight);
          dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          canvas.width = Math.round(width * dpr);
          canvas.height = Math.round(height * dpr);

          const count = targetNodeCount();
          while (nodes.length < count) nodes.push(makeNode());
          if (nodes.length > count) nodes.length = count;
          buildBars();
        }

        function drawAnalyticsCharts(t, isLight) {
          const baseAlpha = isLight ? 0.035 : 0.03;

          // 1. Subtle animated bar chart silhouettes along bottom
          const barCount = bars.length;
          if (barCount > 0) {
            const step = width / barCount;
            const barW = Math.max(8, step * 0.42);
            for (let i = 0; i < barCount; i++) {
              const b = bars[i];
              const wave = reduceMotion ? 0 : Math.sin(t * b.speed + b.phase) * 0.03;
              const h = Math.max(16, height * (b.baseRatio + wave));
              const x = i * step + (step - barW) * 0.5;
              const y = height - h;

              const grad = ctx.createLinearGradient(0, y, 0, height);
              grad.addColorStop(0, `rgba(56, 189, 248, ${(baseAlpha * 1.1).toFixed(3)})`);
              grad.addColorStop(1, 'rgba(37, 99, 235, 0)');
              ctx.fillStyle = grad;
              ctx.fillRect(x, y, barW, h);
            }
          }

          // 2. Subtle animated trend line curves
          const lineCount = 2;
          for (let l = 0; l < lineCount; l++) {
            const points = 8;
            const pts = [];
            const baseY = height * (l === 0 ? 0.68 : 0.78);
            const amp = height * (l === 0 ? 0.075 : 0.055);
            const strokeColor = l === 0
              ? `rgba(34, 211, 238, ${(isLight ? 0.06 : 0.055).toFixed(3)})`
              : `rgba(96, 165, 250, ${(isLight ? 0.045 : 0.04).toFixed(3)})`;

            for (let i = 0; i <= points; i++) {
              const px = (width / points) * i;
              const phase = i * 0.85 + l * 1.8;
              const drift = reduceMotion ? 0 : t * (l === 0 ? 0.28 : 0.22);
              const py = baseY - Math.sin(phase + drift) * amp - (i / points) * height * 0.08;
              pts.push({ x: px, y: py });
            }

            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 0; i < pts.length - 1; i++) {
              const xc = (pts[i].x + pts[i + 1].x) * 0.5;
              const yc = (pts[i].y + pts[i + 1].y) * 0.5;
              ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
            }
            ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 1.25;
            ctx.stroke();

            // Subtle data-point dots along primary trend line
            if (l === 0) {
              ctx.fillStyle = `rgba(56, 189, 248, ${(isLight ? 0.12 : 0.14).toFixed(3)})`;
              for (let i = 1; i < pts.length - 1; i++) {
                ctx.beginPath();
                ctx.arc(pts[i].x, pts[i].y, 2.2, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }

        function drawDataNetwork(t, isLight) {
          const maxDist = width < 640 ? 115 : 155;
          const alphaScale = isLight ? 0.55 : 1;

          // Update & draw floating data points
          for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            if (!reduceMotion) {
              n.x += n.vx;
              n.y += n.vy;
              if (n.x < -20) n.x = width + 20;
              if (n.x > width + 20) n.x = -20;
              if (n.y < -20) n.y = height + 20;
              if (n.y > height + 20) n.y = -20;
            }
          }

          // Thin connecting lines representing data relationships
          ctx.lineWidth = 0.6;
          for (let i = 0; i < nodes.length; i++) {
            const a = nodes[i];
            for (let j = i + 1; j < nodes.length; j++) {
              const b = nodes[j];
              const dx = a.x - b.x;
              const dy = a.y - b.y;
              const distSq = dx * dx + dy * dy;
              if (distSq < maxDist * maxDist) {
                const dist = Math.sqrt(distSq);
                const lineAlpha = (1 - dist / maxDist) * 0.065 * alphaScale;
                ctx.strokeStyle = `rgba(56, 189, 248, ${lineAlpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
              }
            }
          }

          // Glowing data point nodes
          for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            const twinkle = reduceMotion ? 1 : 0.7 + 0.3 * Math.sin(t * n.pulseSpeed + n.phase);
            const a = n.alpha * twinkle * alphaScale;

            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r * 2.2, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${n.color}, ${(a * 0.12).toFixed(3)})`;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${n.color}, ${a.toFixed(3)})`;
            ctx.fill();
          }
        }

        function drawFrame(now) {
          raf = 0;
          if (document.hidden) return;

          const t = now * 0.001;
          const isLight = document.documentElement.classList.contains('light');

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, width, height);

          drawAnalyticsCharts(t, isLight);
          drawDataNetwork(t, isLight);

          if (!reduceMotion) {
            raf = requestAnimationFrame(drawFrame);
          }
        }

        function start() {
          if (!raf && !document.hidden) {
            raf = requestAnimationFrame(drawFrame);
          }
        }

        resize();
        start();

        window.addEventListener('resize', resize, { passive: true });
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) start();
        });
      }
    }

    // Soft mouse-following blue/cyan glow
    if (glowEl && !reduceMotion && !isCoarsePointer) {
      let targetX = -9999;
      let targetY = -9999;
      let curX = -9999;
      let curY = -9999;
      let active = false;
      let glowRaf = 0;

      function tickGlow() {
        glowRaf = 0;
        if (!active || document.hidden) return;
        curX += (targetX - curX) * 0.12;
        curY += (targetY - curY) * 0.12;
        glowEl.style.transform = `translate3d(${(curX - 260).toFixed(1)}px, ${(curY - 260).toFixed(1)}px, 0)`;

        if (Math.abs(targetX - curX) > 0.3 || Math.abs(targetY - curY) > 0.3) {
          glowRaf = requestAnimationFrame(tickGlow);
        }
      }

      window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        targetX = e.clientX;
        targetY = e.clientY;
        if (!active) {
          curX = targetX;
          curY = targetY;
          active = true;
          glowEl.style.opacity = '1';
        }
        if (!glowRaf) glowRaf = requestAnimationFrame(tickGlow);
      }, { passive: true });

      document.documentElement.addEventListener('pointerleave', () => {
        active = false;
        glowEl.style.opacity = '0';
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTechBg);
  } else {
    initTechBg();
  }
})();
