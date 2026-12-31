'use client';

import { useEffect, useRef } from 'react';

/**
 * S E A O F B L U E as individual shapes, so each letter can move on its own.
 * Outlines come from Rustic Printed (app/fonts), the logo's typeface, spaced to
 * match nav-logo.png. x0 and x1 are the left and right edges of each letter.
 */
const LETTERS = [
  { x0: 1.0, x1: 114.8, d: 'M40.5 55.9Q40.5 62.1 46 68.9Q51.6 75.6 59.8 82.7Q67.9 89.9 77.6 97.6Q87.3 105.3 95.5 113.4Q103.6 121.6 109.2 130.6Q114.8 139.6 114.8 149V157.9Q114.8 168.7 110.8 178.1Q106.8 187.6 99.6 194.6Q92.5 201.6 83 205.7Q73.6 209.9 63 209.9H52.8Q41.9 209.9 32.6 205.7Q23.3 201.6 16.2 194.6Q9 187.6 5 178.1Q1 168.7 1 157.9V133.3H38.2V160.1Q38.2 167 43 172Q47.9 177 54.8 177H61Q67.9 177 72.8 172Q77.6 167 77.6 160.1V157.3Q77.6 156.1 77.8 155.1Q77.9 154.1 77.9 153.6Q77.9 147.3 72.3 140.7Q66.8 134.1 58.5 127.1Q50.2 120.1 40.5 112.6Q30.8 105 22.6 96.6Q14.5 88.1 8.9 79Q3.3 69.9 3.3 59.6V52.1Q3.3 41.6 7.3 32Q11.3 22.4 18.5 15.4Q25.6 8.4 34.9 4.3Q44.2 0.1 55 0.1H59.3Q69.9 0.1 79.3 4.3Q88.8 8.4 95.9 15.4Q103 22.4 107 32Q111 41.6 111 52.1V76.7H73.9V49.9Q73.9 43 69 38Q64.2 33 57.3 33Q50.2 33 45.3 38Q40.5 43 40.5 49.9Z' },
  { x0: 163.8, x1: 257.2, d: 'M199.5 120.7V173.6H257.2V205H163.8V5H253V36.4H199.5V89.3H231V120.7Z' },
  { x0: 294.7, x1: 415.8, d: 'M335.8 5H374.4L415.8 205H380.1L372.7 165.9H337.8L330.4 205H294.7ZM343.5 134.4H366.7L356.4 79.6H353.8Z' },
  { x0: 552.4, x1: 668.7, d: 'M616.7 0.1Q627.2 0.1 636.8 4.3Q646.4 8.4 653.4 15.4Q660.4 22.4 664.5 32Q668.7 41.6 668.7 52.1V157.9Q668.7 168.7 664.5 178.1Q660.4 187.6 653.4 194.6Q646.4 201.6 636.8 205.7Q627.2 209.9 616.7 209.9H604.4Q593.5 209.9 584.1 205.7Q574.7 201.6 567.7 194.6Q560.7 187.6 556.5 178.1Q552.4 168.7 552.4 157.9V52.1Q552.4 41.6 556.5 32Q560.7 22.4 567.7 15.4Q574.7 8.4 584.1 4.3Q593.5 0.1 604.4 0.1ZM631.5 160.1V49.9Q631.5 43 626.7 38Q621.8 33 614.7 33H606.4Q599.5 33 594.7 38Q589.8 43 589.8 49.9V160.1Q589.8 167 594.7 172Q599.5 177 606.4 177H614.7Q621.8 177 626.7 172Q631.5 167 631.5 160.1Z' },
  { x0: 722.6, x1: 814.3, d: 'M722.6 5H814.3V36.4H758.3V96.1H794V127.6H758.3V205H722.6Z' },
  { x0: 957.4, x1: 1068.9, d: 'M1048.9 95.3Q1053.2 97 1056.7 100.7Q1060.3 104.4 1063 109.6Q1065.7 114.7 1067.3 120.9Q1068.9 127 1068.9 133.3V153Q1068.9 163.9 1064.7 173.3Q1060.6 182.7 1053.6 189.7Q1046.6 196.7 1037 200.9Q1027.4 205 1016.9 205H957.4V5H1010.9Q1021.4 5 1031 9.1Q1040.6 13.3 1047.6 20.3Q1054.6 27.3 1058.7 36.9Q1062.9 46.4 1062.9 57V61Q1062.9 71.6 1058.9 80.6Q1054.9 89.6 1048.9 92.7ZM1031.7 156.7V129.6Q1031.7 122.7 1026.7 117.9Q1021.7 113 1014.9 113H993.2V173.6H1014.9Q1021.7 173.6 1026.7 168.6Q1031.7 163.6 1031.7 156.7ZM1008.9 36.4H993.2V81.6H1008.9Q1015.7 81.6 1020.7 76.6Q1025.7 71.6 1025.7 64.7V53.3Q1025.7 46.4 1020.7 41.4Q1015.7 36.4 1008.9 36.4Z' },
  { x0: 1117.8, x1: 1213.8, d: 'M1153.5 5V173.6H1213.8V205H1117.8V5Z' },
  { x0: 1253.1, x1: 1368.0, d: 'M1330.8 160.1V5H1368V157.9Q1368 168.7 1363.8 178.1Q1359.7 187.6 1352.7 194.6Q1345.7 201.6 1336.1 205.7Q1326.5 209.9 1316 209.9H1305.1Q1294.2 209.9 1284.8 205.7Q1275.4 201.6 1268.4 194.6Q1261.4 187.6 1257.2 178.1Q1253.1 168.7 1253.1 157.9V5H1290.2V160.1Q1290.2 167 1295.2 172Q1300.2 177 1307.1 177H1314Q1321.1 177 1326 172Q1330.8 167 1330.8 160.1Z' },
  { x0: 1424.3, x1: 1517.8, d: 'M1460.1 120.7V173.6H1517.8V205H1424.3V5H1513.5V36.4H1460.1V89.3H1491.5V120.7Z' },
];

const VIEW_W = 1518;
const VIEW_H = 210;

/** The wave from the logo. */
const WAVE = 'M0 100 V59.1C24 63.8 47 71.0 71 73.0C95 75.1 119 74.9 142 71.5C166 68.0 190 60.0 214 52.5C237 45.1 261 31.0 285 26.6C308 22.1 332 23.5 356 25.7C380 28.0 403 36.7 427 40.1C451 43.6 474 49.1 498 46.7C523 44.1 548 30.9 573 23.6C597 16.6 620 5.5 644 3.6C668 1.7 692 7.8 715 12.2C739 16.6 763 25.1 786 30.2C810 35.2 834 40.9 858 42.5C881 44.2 905 46.7 929 39.9C953 33.2 976 14.6 1000 2.0V100Z';

/** How far from the cursor a letter still reacts, and how far it moves, in viewBox units. */
const REACH = 230;
const MAX_TILT = 13;
const MAX_PUSH = 16;
const MAX_LIFT = 14;

export function FooterWordmark({ label }: { label: string }) {
  const svgRef = useRef<SVGSVGElement>(null);

  // Mouse: letters near the cursor lean and slide away from it.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const letters = Array.from(svg.querySelectorAll<SVGPathElement>('.fw-letter'));
    let frame = 0;

    const reset = () => {
      cancelAnimationFrame(frame);
      letters.forEach((el) => {
        el.style.transform = '';
      });
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !hover.matches || reduced.matches) return;
      const { clientX } = e;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = svg.getBoundingClientRect();
        const x = ((clientX - box.left) / box.width) * VIEW_W;
        letters.forEach((el, i) => {
          const offset = (LETTERS[i].x0 + LETTERS[i].x1) / 2 - x;
          const pull = Math.max(0, 1 - Math.abs(offset) / REACH) ** 2;
          if (pull === 0) {
            el.style.transform = '';
            return;
          }
          // Eases through zero, so a letter does not snap as the cursor crosses its centre.
          const side = Math.max(-1, Math.min(1, offset / 40));
          el.style.transform =
            `translate(${(side * pull * MAX_PUSH).toFixed(1)}px, ${(-pull * MAX_LIFT).toFixed(1)}px) ` +
            `rotate(${(side * pull * MAX_TILT).toFixed(1)}deg)`;
        });
      });
    };

    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerleave', reset);
    reduced.addEventListener('change', reset);
    return () => {
      reset();
      svg.removeEventListener('pointermove', onMove);
      svg.removeEventListener('pointerleave', reset);
      reduced.removeEventListener('change', reset);
    };
  }, []);

  // Touch: letters rise once when the footer scrolls into view. The hidden state
  // is only added here, so the wordmark stays visible without JavaScript.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (!window.matchMedia('(hover: none) and (prefers-reduced-motion: no-preference)').matches) return;
    if (svg.getBoundingClientRect().top < window.innerHeight) return;

    svg.classList.add('fw-wait');
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        svg.classList.add('fw-rise');
        svg.classList.remove('fw-wait');
        io.disconnect();
      },
      { threshold: 0.2 }
    );
    io.observe(svg);
    return () => {
      io.disconnect();
      svg.classList.remove('fw-wait', 'fw-rise');
    };
  }, []);

  return (
    <div className="fw" role="img" aria-label={label}>
      <svg className="fw-wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={WAVE} />
      </svg>
      <svg ref={svgRef} className="fw-word" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} aria-hidden="true">
        {/* Gives the gaps between letters a surface, so hovering does not flicker. */}
        <rect width={VIEW_W} height={VIEW_H} fill="none" pointerEvents="all" />
        {LETTERS.map((l, i) => (
          <g key={i} className="fw-slot" style={{ transitionDelay: `${i * 45}ms` }}>
            <path className="fw-letter" d={l.d} />
          </g>
        ))}
      </svg>
    </div>
  );
}
