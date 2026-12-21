// Finite compositor animations. Native wheel and touch scrolling stay independent.
export function mount(host) {
  const root = host.shadowRoot;
  const frame = root.querySelector(".frame");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduce.matches || !frame.animate || host.getBoundingClientRect().bottom <= 0) return;
  const animations = [];
  function play(el, frames, duration, delay) {
    animations.push(el.animate(frames, {
      duration, delay, easing:"cubic-bezier(.22,.68,.32,1)", fill:"backwards"
    }));
  }
  root.querySelectorAll(".art .plate").forEach((plate,i) => {
    play(plate, [
      {translate:"0 -65px",opacity:0},
      {translate:"0 5px",opacity:1,offset:0.68},
      {translate:"0 0",opacity:1}
    ],680,i*95);
  });
  function stop() {
    animations.forEach(animation => animation.cancel());
    reduce.removeEventListener("change", stop);
  }
  reduce.addEventListener("change", stop);
  Promise.allSettled(animations.map(a => a.finished)).then(stop);
  return stop;
}
