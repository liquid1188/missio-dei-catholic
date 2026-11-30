// Menu on phones
const btn = document.querySelector("[data-menu]"), nav = document.getElementById("nav");
if (btn && nav) btn.addEventListener("click", () => { const o = btn.getAttribute("aria-expanded") === "true"; btn.setAttribute("aria-expanded", String(!o)); nav.classList.toggle("open", !o); });
// View desktop version (phones)
const vp = document.querySelector("[data-vp]"), dt = document.querySelector("[data-desktop]");
const setDesk = (on) => { vp.setAttribute("content", on ? "width=1200" : "width=device-width, initial-scale=1"); if (dt) dt.textContent = on ? "View mobile version" : "View desktop version"; };
try { if (localStorage.getItem("md-desktop") === "1") setDesk(true); } catch (e) {}
if (dt) dt.addEventListener("click", () => { const on = vp.getAttribute("content").startsWith("width=device"); setDesk(on); try { localStorage.setItem("md-desktop", on ? "1" : "0"); } catch (e) {} });
// Reveal in order as sections enter
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll("[data-reveal]").forEach((el) => { el.classList.add("pre"); io.observe(el); });
}
// Reading filter
document.querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll("[data-filter]").forEach((x) => x.classList.toggle("on", x === b));
  const k = b.dataset.filter;
  document.querySelectorAll(".postlist li").forEach((li) => { li.hidden = !!k && li.dataset.kind !== k; });
}));
// One audio player at a time
document.addEventListener("play", (e) => { document.querySelectorAll("audio").forEach((a) => { if (a !== e.target) a.pause(); }); }, true);
