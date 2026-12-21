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
    // One timeline follows the native scrollbar and also reverses on the way back.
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
    const plates = root.querySelectorAll(".plate");
    if (plates.length)
      timeline.to(
        plates,
        { y: (i) => (1.5 - i) * 32, stagger: 0.03, duration: 0.85 },
        0,
      );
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
    };
  });
  return () => mm.revert();
}
