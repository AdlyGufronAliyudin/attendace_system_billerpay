"use client";

import { useEffect } from "react";

export function ScrollbarAutoHide() {
  useEffect(() => {
    const states = new WeakMap<
      HTMLElement,
      { waitTimer?: number; rafId?: number; currentStep?: number }
    >();

    const setStepClass = (el: HTMLElement, step: number) => {
      const state = states.get(el);
      if (state?.currentStep === step) return;
      // Pakai atribut, bukan class: React menimpa className saat komponen render ulang
      if (step >= 1) el.dataset.sbFade = String(step);
      else delete el.dataset.sbFade;
      if (state) state.currentStep = step;
    };

    const startFadeOut = (el: HTMLElement) => {
      const state = states.get(el);
      if (!state) return;

      const duration = 450; // durasi memudar halus (ms)
      const startTime = performance.now();

      const animate = (now: number) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const step = Math.round(10 * (1 - progress));

        setStepClass(el, step);

        if (progress < 1) {
          state.rafId = requestAnimationFrame(animate);
        } else {
          setStepClass(el, 0);
          states.delete(el);
        }
      };

      state.rafId = requestAnimationFrame(animate);
    };

    const handleScroll = (e: Event) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;

      let state = states.get(target);
      if (!state) {
        state = {};
        states.set(target, state);
      }

      if (state.waitTimer) window.clearTimeout(state.waitTimer);
      if (state.rafId) cancelAnimationFrame(state.rafId);

      // Tampilkan penuh saat di-scroll
      setStepClass(target, 10);

      // Jeda 1 detik (1000ms) setelah berhenti scroll, lalu pudarkan bertahap
      state.waitTimer = window.setTimeout(() => {
        startFadeOut(target);
      }, 1000);
    };

    window.addEventListener("scroll", handleScroll, {
      capture: true,
      passive: true,
    });
    return () => window.removeEventListener("scroll", handleScroll, true);
  }, []);

  return null;
}
