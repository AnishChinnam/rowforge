import Lenis from "lenis";
import { animate, stagger } from "motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);

export function mount(host) {
  const root = host.shadowRoot;
  const title = root.querySelector(".title");
  const frame = root.querySelector(".frame");
  const foot = root.querySelector(".foot");
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    // React Bits Magnet interaction, scoped to the existing shadow DOM.
    const button = foot.querySelector("button");
    function attract(e) {
      if (e.pointerType !== "mouse") return;
      const box = button.getBoundingClientRect();
      gsap.to(button, {x:(e.clientX-box.left-box.width/2)*0.1,
        y:(e.clientY-box.top-box.height/2)*0.16,
        ease:"power3.out",duration:0.24,overwrite:true});
    }
    const release = () => gsap.to(button,{x:0,y:0,ease:"back.out(2)",duration:0.4,overwrite:true});
    button.style.transition = "none";
    button.addEventListener("pointermove", attract);
    button.addEventListener("pointerleave", release);
    const style = document.createElement("style");
    style.textContent = "html.lenis.lenis-smooth{scroll-behavior:auto!important} .lenis.lenis-smooth iframe{pointer-events:none}";
    document.head.append(style);

    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: host,
        start: "top top",
        end: "bottom 8%",
        scrub: 0.35,
      },
    });
    timeline
      .to(
        title,
        {
          yPercent: 84,
          scale: 0.89,
          opacity: 0,
          ease: "power1.in",
          duration: 0.75,
        },
        0,
      )
      .to(foot, { opacity: 0, y: 32, duration: 0.32 }, 0);
    const disposeScene = scene(root, frame);
    // Only the artwork intercepts wheel input. Leave tools, dialogs and grids native.
    const scroll = new Lenis({
      autoRaf: false, lerp: 0.16, syncTouch: false,
      virtualScroll: ({event}) => event.type === "wheel" &&
        !event.ctrlKey && event.composedPath().includes(host),
    });
    const tick = time => scroll.raf(time * 1000);
    gsap.ticker.add(tick);
    scroll.on("scroll", ScrollTrigger.update);
    const interrupt = () => scroll.scrollTo(window.scrollY, {immediate:true, force:true});
    host.addEventListener("click", interrupt, true);
    const lamp = document.createElement("div");
    lamp.setAttribute("aria-hidden", "true");
    Object.assign(lamp.style, {
      position: "absolute",
      width: "56vmax",
      height: "56vmax",
      left: 0,
      top: 0,
      pointerEvents: "none",
      background: "radial-gradient(circle,#fff0c737,transparent 66%)",
      mixBlendMode: "screen",
      opacity: 0,
    });
    frame.append(lamp);
    gsap.set(lamp, { xPercent: -50, yPercent: -50 });
    const x = gsap.quickTo(lamp, "x", { duration: 0.55, ease: "power3.out" });
    const y = gsap.quickTo(lamp, "y", { duration: 0.55, ease: "power3.out" });
    let visible = false;
    function point(e) {
      if (e.pointerType === "touch") return;
      const r = host.getBoundingClientRect();
      x(e.clientX - r.left);
      y(e.clientY - r.top);
      if (!visible) {
        visible = true;
        gsap.to(lamp, { opacity: 1, duration: 0.3, overwrite: "auto" });
      }
    }
    function leave() {
      visible = false;
      gsap.to(lamp, { opacity: 0, duration: 0.4, overwrite: "auto" });
    }
    host.addEventListener("pointermove", point);
    host.addEventListener("pointerleave", leave);
    return () => {
      host.removeEventListener("pointermove", point);
      host.removeEventListener("pointerleave", leave);
      gsap.killTweensOf(lamp);
      lamp.remove();
      style.remove();
      button.removeEventListener("pointermove",attract);
      button.removeEventListener("pointerleave",release);
      gsap.killTweensOf(button);
      button.style.removeProperty("transition");
      button.style.removeProperty("transform");
      host.removeEventListener("click", interrupt, true);
      gsap.ticker.remove(tick);
      scroll.destroy();
      disposeScene();

    };
  });
  return () => mm.revert();
}

function scene(root) {
  const sheets = [...root.querySelectorAll(".plate")];
  if (!sheets.length) return () => {};
  // Independent translate keeps pointer-driven sheet separation intact.
  const drop = animate(sheets, { translate:["0 -95px","0 0px"], opacity:[0,1] },
    {type:"spring", stiffness:128, damping:17, delay:stagger(0.105)});
  return () => { drop.cancel(); };
}
