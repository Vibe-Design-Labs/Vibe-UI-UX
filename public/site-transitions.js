import {motionAllowed} from './motion.js';

const easing = 'cubic-bezier(.22,1,.36,1)';

export function createTransitionGroup() {
  const active = new Set();

  function clear() {
    for (const animation of active) animation.cancel();
    active.clear();
  }

  function animate(element,frames,duration) {
    if (!motionAllowed() || !element.animate) return;
    const animation = element.animate(frames,{duration,easing});
    active.add(animation);
    animation.finished.then(
      () => active.delete(animation),
      () => active.delete(animation)
    );
  }

  addEventListener('intentkit-motion-change',clear);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',clear);
  return {clear,animate};
}

export function transitionCards(cards,update,group) {
  if (!motionAllowed()) {
    group.clear();
    update();
    return;
  }
  // Capture current visual positions so a new filter can interrupt an active transition.
  const before = new Map(cards.filter(card => !card.hidden).map(card => [card,card.getBoundingClientRect()]));
  group.clear();
  update();
  // Read the new layout before starting any animations.
  const after = new Map(cards.filter(card => !card.hidden).map(card => [card,card.getBoundingClientRect()]));
  for (const [card,next] of after) {
    const previous = before.get(card);
    if (!previous) {
      group.animate(card,[{opacity:.72,transform:'translateY(6px)'},{opacity:1,transform:'none'}],180);
      continue;
    }
    const dx = previous.left-next.left;
    const dy = previous.top-next.top;
    if (Math.abs(dx)+Math.abs(dy)<1) continue;
    // Large changes get a short entrance instead of crossing the whole gallery.
    const start = Math.hypot(dx,dy)<120
      ? {transform:'translate('+dx+'px,'+dy+'px)'}
      : {opacity:.78,transform:'translateY(8px)'};
    group.animate(card,[start,{opacity:1,transform:'none'}],220);
  }
}
