// Smooth (inertia) scrolling for the site and admin, powered by Lenis (public/vendor).
(function () {
  if (!window.Lenis || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lenis = new Lenis({
    lerp: 0.085,            // lower = smoother / longer glide
    wheelMultiplier: 1,
    smoothWheel: true,
    anchors: { offset: -80 }, // in-page #links glide too (minus sticky header)
    allowNestedScroll: true,  // inner scroll areas (menus, modals, textareas) keep working
  });
  const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  window.lenis = lenis;
})();
