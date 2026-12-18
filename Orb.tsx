"use client";
import { useEffect, useRef } from "react";
export default function Orb() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext("2d")!;
    function render() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight,
        r = h * 0.346,
        d = Math.min(devicePixelRatio + 0.5, 2.5);
      canvas.width = w * d;
      canvas.height = h * d;
      c.scale(d, d);
      c.translate(w / 2, h / 2);
      let seed = 198;
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      function glow(
        x: number,
        y: number,
        size: number,
        rgb: string,
        opacity: number,
      ) {
        const g = c.createRadialGradient(x, y, 0, x, y, size);
        g.addColorStop(0, `rgba(${rgb},${opacity})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        c.fillStyle = g;
        c.fillRect(x - size, y - size, size * 2, size * 2);
      }
      glow(0, 0, r * 2.35, "0,95,255", 0.24);
      c.globalCompositeOperation = "lighter";
      for (let i = 0; i < w * 0.32; i++) {
        c.fillStyle = `rgba(65,164,255,${rand() ** 3 * 0.7})`;
        c.beginPath();
        c.arc(
          (rand() - 0.5) * w,
          (rand() - 0.5) * h * 0.86,
          rand() * 1.1,
          0,
          7,
        );
        c.fill();
      }
      for (let k = 0; k < 3; k++)
        for (let j = 0; j < 56; j++) {
          const t = j / 55;
          c.beginPath();
          for (let x = -w / 2; x <= w / 2 + 3; x += 3) {
            const u = x / r;
            const y =
              r *
              (0.12 +
                (0.22 + 0.16 * t) * Math.sin(u * 1.62 + k * 2.8 + t * 1.8) +
                0.23 * Math.cos(u * 0.94 + k * 2) +
                0.12 * t * Math.cos(u * 3 + k));
            c.lineTo(x, y);
          }
          c.lineWidth = 0.55;
          c.strokeStyle = [
            "rgba(14,113,255,.18)",
            "rgba(8,112,255,.09)",
            "rgba(12,182,255,.065)",
          ][k];
          c.stroke();
        }
      c.scale(r / 100, r / 100);
      c.globalCompositeOperation = "source-over";
      const base = c.createRadialGradient(0, 0, 8, 0, 0, 100);
      base.addColorStop(0, "#04153a");
      base.addColorStop(0.72, "#042562");
      base.addColorStop(1, "#0863c0");
      c.fillStyle = base;
      c.beginPath();
      c.arc(0, 0, 99, 0, 7);
      c.fill();
      c.globalCompositeOperation = "lighter";
      glow(-51, -65, 71, "0,171,255", 0.6);
      glow(64, 55, 76, "0,131,255", 0.64);
      glow(-57, 68, 71, "65,26,255", 0.64);
      const grad = c.createLinearGradient(-45, -90, 45, 90);
      grad.addColorStop(0, "#24eaff");
      grad.addColorStop(0.39, "#087eff");
      grad.addColorStop(0.67, "#344bff");
      grad.addColorStop(1, "#09dfff");
      c.strokeStyle = grad;
      for (let k = 0; k < 3; k++)
        for (let j = 0; j < 100; j++) {
          const t = j / 100;
          c.beginPath();
          for (let i = 0; i <= 400; i++) {
            const a = (i * Math.PI) / 200;
            const radius =
              99 +
              3 * Math.sin(4 * a + 5 * t + k * 2) +
              2 * Math.cos(3 * a - k + t * 6) -
              t * (13 + 11 * Math.sin(a * 3 + t * 3 + k * 2) + k * 6);
            c.lineTo(radius * Math.cos(a), radius * Math.sin(a));
          }
          c.globalAlpha = 0.12;
          c.lineWidth = 0.36;
          c.stroke();
        }
      c.save();
      c.beginPath();
      c.arc(0, 0, 98, 0, 7);
      c.clip();
      for (let j = 0; j < 125; j++) {
        const t = j / 124;
        c.beginPath();
        for (let x = -101; x < 102; x++) {
          const y =
            39 * Math.sin(x * 0.036 + 1.4 * t - 1.2) +
            21 * Math.sin(x * 0.021 + 3 * t + 1) +
            82 * (t - 0.5);
          c.lineTo(x, y);
        }
        c.lineWidth = 0.43;
        c.globalAlpha = 0.16;
        c.stroke();
      }
      c.restore();
      c.fillStyle = grad;
      for (let i = 0; i < 9500; i++) {
        const a = rand() * 6.283,
          b = 105 * Math.sqrt(1 - rand() ** 2) * (1 + rand() * 0.08);
        c.globalAlpha = rand() ** 3 * 0.95;
        const s = rand() * 0.98;
        c.fillRect(Math.cos(a) * b, Math.sin(a) * b, s, s);
      }
    }
    render();
    window.addEventListener("resize", render);
    return () => window.removeEventListener("resize", render);
  }, []);
  return <canvas aria-hidden ref={ref} />;
}
