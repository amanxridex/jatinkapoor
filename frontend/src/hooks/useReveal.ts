import { useEffect } from 'react';

export function useScrollReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.reveal, .reveal-stagger'));
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let observer: IntersectionObserver | null = null;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('visible'));
    } else if (els.length > 0) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              observer?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
      );
      els.forEach((el) => observer?.observe(el));
    }

    // Lightweight GPU-accelerated parallax on [data-parallax] elements
    const parallaxEls = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      if (reducedMotion || window.innerWidth < 768) {
        parallaxEls.forEach((el) => el.style.setProperty('--parallax-y', '0px'));
        return;
      }
      const vh = window.innerHeight || 800;
      parallaxEls.forEach((el) => {
        const speed = Number(el.dataset.parallax || '0.12');
        const rect = el.getBoundingClientRect();
        const centerOffset = rect.top + rect.height / 2 - vh / 2;
        const shift = Math.max(-36, Math.min(36, -centerOffset * speed));
        el.style.setProperty('--parallax-y', `${shift.toFixed(1)}px`);
      });
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    if (parallaxEls.length > 0 && !reducedMotion) {
      updateParallax();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
    }

    return () => {
      observer?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
}
