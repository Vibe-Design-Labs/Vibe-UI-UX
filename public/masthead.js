import {motionAllowed} from './motion.js';

export function setupMasthead() {
  const hero = document.querySelector('.masthead');
  const wave = hero.querySelector('.glass-wave');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bars = 25;
  for (let index = 0; index < bars; index++) {
    const bar = document.createElement('i');
    const progress = index / (bars - 1);
    const envelope = Math.sin(progress * Math.PI);
    const height = .15 + envelope * (.48 + .36 * Math.sin(progress * Math.PI * 5));
    bar.style.height = (100 * height) + '%';
    bar.style.animationDelay = (-index * .12) + 's';
    wave.append(bar);
  }

  // Only the decorative layers move. Native scrolling owns vertical touch gestures.
  let pulse;
  hero.addEventListener('click', event => {
    if (!motionAllowed() || event.target.closest('a,button')) return;
    pulse?.cancel();
    pulse = wave.animate([{scale:'1'}, {scale:'1.12 1.48',offset:.32}, {scale:'1'}], {
      duration:560, easing:'cubic-bezier(.2,.7,.3,1)'
    });
  });
  let frame = 0;
  let x = 0;
  let y = 0;
  function paint() {
    frame = 0;
    hero.style.setProperty('--shift-x', x * 26 + 'px');
    hero.style.setProperty('--shift-y', y * 20 + 'px');
  }
  function reset() {
    if (!motionAllowed()) pulse?.cancel();
    x = y = 0;
    cancelAnimationFrame(frame);
    paint();
  }
  hero.addEventListener('pointermove',event => {
    if (!motionAllowed() || event.pointerType === 'touch') return;
    const rect = hero.getBoundingClientRect();
    x = (event.clientX - rect.left) / rect.width - .5;
    y = (event.clientY - rect.top) / rect.height - .5;
    if (!frame) frame = requestAnimationFrame(paint);
  });
  hero.addEventListener('pointerleave',reset);
  hero.addEventListener('pointercancel',reset);
  window.addEventListener('intentkit-motion-change',reset);
  reduced.addEventListener('change',reset);

  const observer = new IntersectionObserver(([entry]) => {
    hero.classList.toggle('offscreen',!entry.isIntersecting);
  });
  observer.observe(hero);
}
