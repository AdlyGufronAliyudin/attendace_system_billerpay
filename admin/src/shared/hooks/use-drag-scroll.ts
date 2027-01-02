"use client";

import { useCallback, useEffect, useRef } from "react";
import type { MouseEvent } from "react";

// Penanda kursor palsu: kursor asli disembunyikan browser selama pointer dikunci
function createGhostCursor(x: number, y: number) {
  const node = document.createElement("div");
  node.textContent = "\u2194";
  node.setAttribute("aria-hidden", "true");
  node.style.cssText =
    `position:fixed;left:${x}px;top:${y}px;transform:translate(-50%,-50%);z-index:9999;` +
    "width:28px;height:28px;border-radius:999px;background:#1e293b;color:#fff;" +
    "font:16px/28px sans-serif;text-align:center;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,.3)";
  document.body.appendChild(node);
  return node;
}

// Kunci pointer agar kursor diam di tempat selama menggeser
function lockPointer(el: HTMLElement) {
  try {
    const request = el.requestPointerLock() as unknown as Promise<void> | undefined;
    request?.catch(() => {}); // ditolak browser: drag biasa tetap jalan
  } catch {}
}

export function useDragScroll<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);

  const state = useRef({
    isDown: false,
    button: 0,
    suppressMenu: false,
    hasMoved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    scrollLeft: 0,
  });
  const ghost = useRef<HTMLDivElement | null>(null);

  const onMouseDown = useCallback((e: MouseEvent<T>) => {
    // 0 = klik kiri, 2 = klik kanan
    state.current.suppressMenu = false;
    if (e.button !== 0 && e.button !== 2) return;

    const el = ref.current;
    if (!el) return;

    const target = e.target as HTMLElement;
    if (target.closest("input, textarea, select")) return;

    // Klik kanan hanya diambil alih kalau tabel memang bisa digeser ke samping,
    // supaya menu klik kanan tetap normal di tabel yang tidak perlu di-scroll
    if (e.button === 2 && el.scrollWidth <= el.clientWidth) return;

    // Cegah drag bawaan browser (seperti menyeret gambar avatar atau seleksi teks)
    e.preventDefault();

    // Klik kanan dikunci sejak ditekan, supaya sudah siap saat mouse digeser.
    // Klik kiri baru dikunci setelah bergeser, supaya klik biasa tetap berfungsi.
    if (e.button === 2) lockPointer(el);

    state.current = {
      isDown: true,
      button: e.button,
      suppressMenu: false,
      hasMoved: false,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      scrollLeft: el.scrollLeft,
    };
  }, []);

  useEffect(() => {
    const endDrag = () => {
      const el = ref.current;
      if (el) el.style.scrollBehavior = "";
      state.current.isDown = false;
      // Atribut DOM, bukan state React: tabel tidak perlu dirender ulang
      if (el) delete el.dataset.dragging;
      ghost.current?.remove();
      ghost.current = null;
      if (el && document.pointerLockElement === el) document.exitPointerLock();
    };

    const handleLockChange = () => {
      const el = ref.current;
      if (el && document.pointerLockElement === el) {
        // Tombol bisa saja sudah dilepas sebelum penguncian selesai
        if (!state.current.isDown) document.exitPointerLock();
        else ghost.current ??= createGhostCursor(state.current.startX, state.current.startY);
      } else if (ghost.current) {
        endDrag(); // kunci dilepas paksa (Esc atau pindah jendela)
      }
    };

    const handleMouseMove = (e: globalThis.MouseEvent) => {
      if (!state.current.isDown) return;
      const el = ref.current;
      if (!el) return;

      // Tombol sudah dilepas tanpa event mouseup (misalnya pindah jendela)
      const mask = state.current.button === 2 ? 2 : 1;
      if ((e.buttons & mask) === 0) {
        endDrag();
        return;
      }

      if (!state.current.hasMoved) {
        const threshold = state.current.button === 2 ? 1 : 4;
        if (Math.abs(e.clientX - state.current.startX) <= threshold && Math.abs(e.movementX) <= threshold) return;
        state.current.hasMoved = true;
        el.dataset.dragging = "true";
        if (document.pointerLockElement !== el) lockPointer(el);
      }

      // Saat pointer terkunci clientX tidak berubah, jadi pakai movementX
      const moved = e.clientX - state.current.lastX;
      const delta = document.pointerLockElement === el ? e.movementX || moved : moved;
      state.current.lastX = e.clientX;

      // Matikan smooth scroll sementara agar tidak melawan pergerakan mouse
      el.style.scrollBehavior = "auto";
      const max = el.scrollWidth - el.clientWidth;
      state.current.scrollLeft = Math.min(Math.max(state.current.scrollLeft - delta, 0), max);
      el.scrollLeft = state.current.scrollLeft;
    };

    const handleMouseUp = (e: globalThis.MouseEvent) => {
      if (!state.current.isDown || e.button !== state.current.button) return;
      endDrag();

      if (!state.current.hasMoved) return;

      if (state.current.button === 2) {
        // Windows memunculkan menu SETELAH tombol dilepas
        state.current.suppressMenu = true;
        window.setTimeout(() => {
          state.current.suppressMenu = false;
        }, 100);
      } else {
        const blockClick = (clickEvent: globalThis.MouseEvent) => {
          clickEvent.stopPropagation();
          clickEvent.preventDefault();
        };
        window.addEventListener("click", blockClick, {
          capture: true,
          once: true,
        });
        window.setTimeout(() => {
          window.removeEventListener("click", blockClick, { capture: true });
        }, 0);
      }
    };

    // Dipasang di window karena mouse bisa dilepas di luar tabel
    const handleContextMenu = (e: globalThis.MouseEvent) => {
      // macOS/Linux memunculkan menu saat tombol kanan baru DITEKAN
      const held = state.current.isDown && state.current.button === 2;
      if (held || state.current.suppressMenu) e.preventDefault();
      state.current.suppressMenu = false;
    };

    document.addEventListener("pointerlockchange", handleLockChange);
    window.addEventListener("contextmenu", handleContextMenu, true);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      ghost.current?.remove();
      ghost.current = null;
      if (document.pointerLockElement && document.pointerLockElement === ref.current) document.exitPointerLock();
      document.removeEventListener("pointerlockchange", handleLockChange);
      window.removeEventListener("contextmenu", handleContextMenu, true);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  return {
    ref,
    dragProps: {
      ref,
      onMouseDown,
      onDragStart: (e: React.DragEvent) => e.preventDefault(),
    },
  };
}
