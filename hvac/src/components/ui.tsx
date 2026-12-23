import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icons';

export const go = (path: string) => { location.hash = path; };
export const back = (fallback = '/') => { if (history.length > 1) history.back(); else go(fallback); };

/** Close button that asks for a second tap before leaving, so progress is not lost by accident. Works where browser dialogs are blocked. */
export function CloseButton({ onClose }: { onClose: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3000); return () => clearTimeout(t); }, [armed]);
  return armed
    ? <button className="icon-btn leave" onClick={onClose}>Leave?</button>
    : <button className="icon-btn" onClick={() => setArmed(true)} aria-label="Close"><Icon name="x" /></button>;
}

export function Ring({ value, size = 64, stroke = 7, colors = ['#38d6ff', '#4f7cff'], children }: {
  value: number; size?: number; stroke?: number; colors?: string[]; children?: ReactNode;
}) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, id = `rg${colors.join('').replace(/#/g, '')}`;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={colors[0]} /><stop offset="1" stopColor={colors[1]} /></linearGradient></defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0, value)))} transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  );
}

export function TopBar({ title, onBack, right }: { title?: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <div className="topbar">
      <button className="icon-btn" onClick={onBack || (() => back())} aria-label="Back"><Icon name="left" /></button>
      <div className="topbar-title">{title}</div>
      <div className="topbar-right">{right}</div>
    </div>
  );
}

export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n\n+/).map((p, i) => (
        <p key={i}>{p.split(/(\*\*[^*]+\*\*)/).map((s, j) => (s.startsWith('**') ? <strong key={j}>{s.slice(2, -2)}</strong> : s))}</p>
      ))}
    </>
  );
}

/** Canvas confetti burst in the app's hot/cold palette. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext('2d')!;
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; g.scale(dpr, dpr);
    const cols = ['#38d6ff', '#4f7cff', '#ff8a3d', '#ff4d6d', '#ffc857', '#3ddc97'];
    const ps = Array.from({ length: 110 }, () => ({
      x: W / 2, y: H * 0.38, vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 13 - 3, s: 4 + Math.random() * 6,
      r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[Math.floor(Math.random() * cols.length)],
    }));
    let raf = 0, t = 0;
    const tick = () => {
      g.clearRect(0, 0, W, H);
      ps.forEach((p) => {
        p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - t / 150);
        g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore();
      });
      if (t++ < 150) raf = requestAnimationFrame(tick);
    };
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) tick();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="confetti" />;
}
