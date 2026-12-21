import {ease} from './effect-timing.js';

// A single clock drives all three tiles. Scrubbing and playback evaluate the same frame.
export function setupHeroTimeline(stage,t,motionAllowed) {
  const panel = document.querySelector('#hero-timeline');
  const slider = document.querySelector('#timeline-position');
  const time = document.querySelector('#timeline-time');
  const play = document.querySelector('#timeline-play');
  const speed = document.querySelector('#timeline-speed');
  let seek = null;
  let toggle = null;
  let savedProgress = .42;

  slider.addEventListener('input',() => seek?.(slider.valueAsNumber));
  play.addEventListener('click',() => toggle?.());

  return {mount(params) {
    const scene = document.createElement('div');
    scene.className = 'timeline-scene';
    scene.setAttribute('aria-hidden','true');
    const tiles = Array.from({length:3},(_,index) => {
      const cell = document.createElement('div');
      const tile = document.createElement('div');
      tile.className = 'timeline-tile';
      tile.textContent = String(index + 1).padStart(2,'0');
      cell.append(tile);
      scene.append(cell);
      return tile;
    });
    stage.append(scene);
    panel.hidden = false;
    const end = params.duration_ms + 2 * params.delay_ms;
    slider.max = String(end);
    let position = savedProgress * end;
    let frame = null;
    let previous = null;

    function draw(value) {
      position = Math.max(0,Math.min(end,value));
      slider.value = String(Math.round(position));
      time.textContent = Math.round(position)+' / '+end+' ms';
      for (const [index,tile] of tiles.entries()) {
        const progress = Math.max(0,Math.min(1,(position - index * params.delay_ms) / params.duration_ms));
        const eased = ease(progress,params.easing);
        tile.style.opacity = String(eased);
        tile.style.transform = motionAllowed() ? 'translateY('+((1-eased) * params.offset_y_px)+'px)' : 'none';
      }
    }
    function label(playing) {
      play.dataset.i18n = playing ? 'timelinePause' : 'timelinePlay';
      play.textContent = t(play.dataset.i18n);
    }
    function stop() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = previous = null;
      label(false);
    }
    function tick(now) {
      draw(position + (previous === null ? 0 : (now-previous) * Number(speed.value)));
      previous = now;
      if (position >= end || !motionAllowed()) stop();
      else frame = requestAnimationFrame(tick);
    }
    function motionChanged() {
      stop();
      play.disabled = !motionAllowed();
      draw(motionAllowed() ? position : end);
    }
    const controller = new AbortController();
    const options = {signal:controller.signal};
    window.addEventListener('intentkit-motion-change',motionChanged,options);
    document.addEventListener('visibilitychange',() => {if(document.hidden) stop();},options);
    seek = value => {stop();draw(value);};
    toggle = () => {
      if (!motionAllowed()) return;
      if (frame !== null) { stop(); return; }
      if (position >= end) draw(0);
      label(true);
      frame = requestAnimationFrame(tick);
    };
    motionChanged();
    return () => {
      stop();
      savedProgress = position / end;
      controller.abort();
      seek = toggle = null;
      panel.hidden = true;
      scene.remove();
    };
  }};
}
