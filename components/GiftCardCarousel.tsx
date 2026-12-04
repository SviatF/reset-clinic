"use client";

import { useEffect } from "react";
import "./GiftCardCarousel.css";

export default function GiftCardCarousel() {
  useEffect(() => {
    const cleanups: (() => void)[] = [];
    document.querySelectorAll<HTMLElement>("[data-reset-gift]").forEach((root) => {
      const track = root.querySelector<HTMLElement>("[data-gift-track]");
      const previous = root.querySelector<HTMLButtonElement>("[data-gift-prev]");
      const next = root.querySelector<HTMLButtonElement>("[data-gift-next]");
      const count = root.querySelector<HTMLElement>("[data-gift-count]");
      const cta = root.querySelector<HTMLAnchorElement>("[data-gift-cta]");
      if (!track || !previous || !next || !count) return;
      const slides = Array.from(track.querySelectorAll<HTMLElement>(".reset-gift-slide"));
      if (slides.length < 2) return;
      const step = () => slides[1].offsetLeft - slides[0].offsetLeft;
      const update = () => {
        if (!track.clientWidth || !step()) return;
        const max = Math.max(0, track.scrollWidth - track.clientWidth);
        const index = Math.round(track.scrollLeft / step());
        previous.disabled = track.scrollLeft <= 2;
        next.disabled = track.scrollLeft >= max - 2;
        const visible = Math.max(1, Math.round((track.clientWidth + step() - slides[0].offsetWidth) / step()));
        const first = Math.min(slides.length, index + 1);
        const last = Math.min(slides.length, first + visible - 1);
        const label = (first === last ? String(first) : first + "–" + last) + " / " + slides.length;
        if (count.textContent !== label) count.textContent = label;
      };
      const move = (direction: number) => {
        const distance = step();
        if (!distance) return;
        track.scrollTo({
          left: (Math.round(track.scrollLeft / distance) + direction) * distance,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        });
      };
      const onPrevious = () => move(-1);
      const onNext = () => move(1);
      const onKey = (event: KeyboardEvent) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      };
      const onCta = (event: MouseEvent) => {
        const form = root.closest(".legacy-page")?.querySelector<HTMLElement>('[id="form"]');
        if (!form) return;
        event.preventDefault();
        form.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      };
      previous.addEventListener("click", onPrevious);
      next.addEventListener("click", onNext);
      track.addEventListener("scroll", update, { passive: true });
      track.addEventListener("keydown", onKey);
      cta?.addEventListener("click", onCta);
      const observer = new ResizeObserver(update);
      observer.observe(track);
      update();
      cleanups.push(() => {
        observer.disconnect();
        previous.removeEventListener("click", onPrevious);
        next.removeEventListener("click", onNext);
        track.removeEventListener("scroll", update);
        track.removeEventListener("keydown", onKey);
        cta?.removeEventListener("click", onCta);
      });
    });
    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);
  return null;
}
