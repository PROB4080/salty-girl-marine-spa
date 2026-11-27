import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as RPointerEvent, ReactNode } from 'react';

/* ------------------------------------------------------------------ */
/*  Business facts — edit these when you have the real details.        */
/* ------------------------------------------------------------------ */

const BUSINESS = {
  name: 'Salty Girl',
  sub: 'Marine Spa',
  town: 'Key Largo, Florida',
  coords: '25°05′N · 80°27′W',
  facebook: 'https://www.facebook.com/Saltygirlmarinespa',
  messenger: 'https://m.me/Saltygirlmarinespa',
};

/* Photos: openly licensed, from Wikimedia Commons (credits in footer).
   Swap these for the spa's own photos by dropping files into /public/img. */
const BASE = import.meta.env.BASE_URL;
const IMG = {
  dusk: `${BASE}img/marina-dusk.webp`,
  sunset: `${BASE}img/marina-sunset.webp`,
  stack: `${BASE}img/dry-stack.webp`,
  teak: `${BASE}img/teak-deck.webp`,
  bay: `${BASE}img/bay.webp`,
};

type Treatment = {
  id: string;
  name: string;
  where: 'Outside' | 'Inside' | 'Topside';
  line: string;
  detail: string;
  img: string;
};

const TREATMENTS: Treatment[] = [
  {
    id: 'wash',
    name: 'The Washdown',
    where: 'Outside',
    line: 'Fresh water, soap, squeegee, chamois.',
    detail: 'Top to bottom: decks, rails, glass, cockpit. The salt comes off before it can etch anything. The one to book after a long weekend out.',
    img: IMG.dusk,
  },
  {
    id: 'hull',
    name: 'Hull Facial',
    where: 'Outside',
    line: 'Waterline scum and the yellow bow mustache, gone.',
    detail: 'Tannin stains, rust streaks and the brown line that shows up where the water sits. Lifted off the gelcoat without scouring it.',
    img: IMG.bay,
  },
  {
    id: 'wax',
    name: 'Compound & Wax',
    where: 'Outside',
    line: 'Cut back the chalk, seal the shine.',
    detail: 'Florida sun turns gelcoat chalky. We take the oxidation down, then put a protective coat on so the sun has to work harder next time.',
    img: IMG.sunset,
  },
  {
    id: 'teak',
    name: 'Teak Treatment',
    where: 'Topside',
    line: 'Grey wood back to honey.',
    detail: 'Clean, brighten, then oil or seal. Your call. Silver-grey is a look; so is warm and gold.',
    img: IMG.teak,
  },
  {
    id: 'saloon',
    name: 'The Saloon',
    where: 'Inside',
    line: 'Cabin, galley, head. Even the cooler.',
    detail: 'Vinyl, headliners, carpets, glass, fridge, and the cooler nobody has opened since July. Smells like a boat again, not a bait well.',
    img: IMG.stack,
  },
  {
    id: 'metal',
    name: 'Stainless & Metal',
    where: 'Topside',
    line: 'Rails and cleats you can check your sunburn in.',
    detail: 'Rails, cleats, T-top frames, hinges. Tea staining polished out, then protected.',
    img: IMG.dusk,
  },
  {
    id: 'canvas',
    name: 'Canvas & Cushions',
    where: 'Topside',
    line: 'Mildew out. Vinyl fed.',
    detail: 'Bimini, enclosures, seat cushions. Cleaned, mildew treated, vinyl conditioned so it stops cracking.',
    img: IMG.bay,
  },
];

const BOAT_TYPES = ['Center console', 'Bay boat / skiff', 'Cruiser', 'Sailboat', 'Pontoon', 'Something else'];
const BERTHS = ['Marina slip', 'Dry stack', 'Trailer', 'Home dock'];
const TIMING = ['This week', 'Next couple of weeks', 'Whenever, I’m flexible'];

/* ------------------------------------------------------------------ */
/*  Small hooks                                                        */
/* ------------------------------------------------------------------ */

function useInView<T extends Element>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, seen };
}

function useScrollY() {
  const [y, setY] = useState(0);
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setY(window.scrollY));
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => {
      window.removeEventListener('scroll', on);
      cancelAnimationFrame(raf);
    };
  }, []);
  return y;
}

const finePointer = () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

function Rise({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const { ref, seen } = useInView<HTMLDivElement>(0.15);
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: seen ? 1 : 0,
        transform: seen ? 'none' : 'translateY(28px)',
        transition: `opacity .7s cubic-bezier(.2,.8,.2,1) ${delay}ms, transform .7s cubic-bezier(.2,.8,.2,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

/* Letters that hop when you hover them */
function Hoppy({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span className={className} aria-label={text}>
      {text.split('').map((ch, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block transition-transform duration-300 ease-[cubic-bezier(.3,1.6,.5,1)] hover:-translate-y-[0.12em] hover:rotate-[-6deg] hover:text-buoy"
        >
          {ch === ' ' ? ' ' : ch}
        </span>
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Tide-gauge loader                                                  */
/* ------------------------------------------------------------------ */

function TideLoader({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0);
  const [out, setOut] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDone();
      return;
    }
    let v = 0;
    let t1: number | undefined;
    let t2: number | undefined;
    const id = window.setInterval(() => {
      v += 2;
      setN(Math.min(v, 100));
      if (v >= 100) {
        window.clearInterval(id);
        t1 = window.setTimeout(() => setOut(true), 180);
        t2 = window.setTimeout(onDone, 900);
      }
    }, 22);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-[100] bg-ink text-salt overflow-hidden transition-[clip-path] duration-700 ease-[cubic-bezier(.76,0,.24,1)]`}
      style={{ clipPath: out ? 'inset(0 0 100% 0)' : 'inset(0 0 0 0)' }}
      role="status"
      aria-label="Loading"
    >
      <div className="absolute left-0 right-0 bottom-0 bg-reef" style={{ height: `${n}%`, transition: 'height 60ms linear' }}>
        <svg className="absolute -top-[18px] left-0 w-[calc(100%+200px)] h-5 animate-wave" viewBox="0 0 1200 20" preserveAspectRatio="none">
          <path d="M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 T250 10 T300 10 T350 10 T400 10 T450 10 T500 10 T550 10 T600 10 T650 10 T700 10 T750 10 T800 10 T850 10 T900 10 T950 10 T1000 10 T1050 10 T1100 10 T1150 10 T1200 10 V20 H0 Z" fill="#1E5A5B" />
        </svg>
      </div>
      <div className="absolute top-5 left-5 md:top-8 md:left-8 font-log text-xs md:text-sm tracking-wider uppercase">
        Tide gauge · {BUSINESS.town}
      </div>
      <button
        onClick={() => {
          setOut(true);
          window.setTimeout(onDone, 600);
        }}
        className="absolute top-4 right-4 md:top-7 md:right-8 font-log text-xs md:text-sm uppercase underline underline-offset-4 decoration-flag hover:text-flag"
      >
        Skip ↓
      </button>
      <div className="absolute bottom-4 left-5 md:bottom-6 md:left-8 flex items-end gap-3">
        <span className="font-display font-black text-[28vw] md:text-[16rem] leading-[0.8] tabular-nums">{n}</span>
        <span className="font-log text-sm md:text-base pb-3 md:pb-6">% high water</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Nav                                                                */
/* ------------------------------------------------------------------ */

const NAV = [
  { label: 'Scrub', href: '#scrub' },
  { label: 'Menu', href: '#menu' },
  { label: 'Salt meter', href: '#meter' },
  { label: 'Log', href: '#log' },
];

function Logo({ light = false }: { light?: boolean }) {
  return (
    <a href="#top" className={`group flex items-center gap-2.5 ${light ? 'text-salt' : 'text-ink'}`} aria-label="Salty Girl Marine Spa, back to top">
      <svg width="34" height="34" viewBox="0 0 40 40" className="transition-transform duration-500 group-hover:rotate-[200deg]" aria-hidden>
        <circle cx="20" cy="20" r="16" fill="none" stroke="#E4572E" strokeWidth="8" />
        <circle cx="20" cy="20" r="16" fill="none" stroke="#EFE9DD" strokeWidth="8" strokeDasharray="12.57 12.57" strokeDashoffset="6.3" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-display font-black uppercase text-2xl tracking-tight">Salty Girl</span>
        <span className="font-log text-[10px] uppercase tracking-[0.2em] -mt-0.5">marine spa</span>
      </span>
    </a>
  );
}

function Navbar({ count }: { count: number }) {
  const y = useScrollY();
  const [open, setOpen] = useState(false);
  const solid = y > 40 || open;

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-colors duration-300 ${solid ? 'bg-salt/90 backdrop-blur-md border-b border-ink/10' : 'bg-transparent'}`}
      >
        <nav className="flex items-center justify-between px-4 md:px-8 py-3">
          <Logo light={!solid} />
          <ul className={`hidden md:flex items-center gap-7 font-log text-sm uppercase ${solid ? 'text-ink' : 'text-salt'}`}>
            {NAV.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="relative after:absolute after:left-0 after:-bottom-1 after:h-0.5 after:w-0 after:bg-buoy after:transition-all hover:after:w-full">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <a
              href="#order"
              className="hidden sm:inline-flex items-center gap-2 bg-buoy text-salt font-display font-bold uppercase tracking-wide text-lg px-5 py-2 rounded-full hover:bg-ink transition-colors"
            >
              Work order
              {count > 0 && (
                <span className="bg-flag text-ink font-log text-xs rounded-full w-6 h-6 grid place-items-center">{count}</span>
              )}
            </a>
            <button
              className={`md:hidden relative w-11 h-11 grid place-items-center ${solid ? 'text-ink' : 'text-salt'}`}
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
            >
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="absolute h-0.5 w-6 bg-current rounded-full transition-all duration-300"
                  style={{
                    transform: open
                      ? i === 0
                        ? 'rotate(45deg)'
                        : i === 2
                          ? 'rotate(-45deg)'
                          : 'scaleX(0)'
                      : `translateY(${(i - 1) * 7}px)`,
                    opacity: open && i === 1 ? 0 : 1,
                  }}
                />
              ))}
            </button>
          </div>
        </nav>
      </header>

      <div className={`md:hidden fixed inset-0 z-40 ${open ? '' : 'pointer-events-none'}`}>
        <div
          className={`absolute inset-0 bg-reef transition-[clip-path] duration-700 ease-[cubic-bezier(.76,0,.24,1)]`}
          style={{ clipPath: open ? 'circle(150% at 100% 0)' : 'circle(0% at 100% 0)' }}
        >
          <div className="flex flex-col justify-center h-full px-7 gap-1">
            {[...NAV, { label: 'Work order', href: '#order' }].map((n, i) => (
              <a
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="font-display font-black uppercase text-6xl text-salt leading-[0.95] hover:text-flag transition-all duration-500"
                style={{
                  opacity: open ? 1 : 0,
                  transform: open ? 'none' : 'translateX(40px)',
                  transitionDelay: open ? `${150 + i * 60}ms` : '0ms',
                }}
              >
                {n.label}
              </a>
            ))}
            <a
              href={BUSINESS.facebook}
              target="_blank"
              rel="noreferrer"
              className="mt-10 font-log text-sm text-salt/80 underline underline-offset-4"
              style={{ opacity: open ? 1 : 0, transition: 'opacity .5s 500ms' }}
            >
              Find us on Facebook ↗
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Hero                                                               */
/* ------------------------------------------------------------------ */

function LifeRing() {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState(false);
  const start = useRef({ x: 0, y: 0, px: 0, py: 0 });

  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y };
    setDrag(true);
  };
  const move = (e: RPointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    setPos({ x: start.current.px + e.clientX - start.current.x, y: start.current.py + e.clientY - start.current.y });
  };
  const up = () => {
    setDrag(false);
    setPos({ x: 0, y: 0 });
  };

  return (
    <button
      aria-label="Life ring. Drag me, I'll come back."
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      className="touch-none select-none cursor-grab active:cursor-grabbing"
      style={{
        transform: `translate(${pos.x}px, ${pos.y}px) rotate(${pos.x * 0.3}deg)`,
        transition: drag ? 'none' : 'transform .9s cubic-bezier(.3,1.7,.4,1)',
      }}
    >
      <div className={drag ? '' : 'animate-bob'}>
        <svg viewBox="0 0 200 200" className="w-20 h-20 md:w-44 md:h-44 drop-shadow-[0_12px_18px_rgba(0,0,0,.35)]" aria-hidden>
          <defs>
            <path id="ringtext" d="M100 100 m-58 0 a58 58 0 1 1 116 0 a58 58 0 1 1 -116 0" />
          </defs>
          <circle cx="100" cy="100" r="70" fill="none" stroke="#E4572E" strokeWidth="44" />
          <circle cx="100" cy="100" r="70" fill="none" stroke="#EFE9DD" strokeWidth="44" strokeDasharray="36.65 73.3" strokeDashoffset="18" />
          <circle cx="100" cy="100" r="92" fill="none" stroke="#16201D" strokeWidth="2" strokeDasharray="4 6" />
          <text className="font-log" fontSize="13" fontWeight="700" fill="#16201D" letterSpacing="3">
            <textPath href="#ringtext">SALTY GIRL · KEY LARGO · SALTY GIRL · KEY LARGO ·</textPath>
          </text>
        </svg>
      </div>
    </button>
  );
}

function Hero() {
  const y = useScrollY();
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setTilt({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 });
  };

  return (
    <section id="top" className="relative h-[100svh] min-h-[600px] overflow-hidden bg-ink text-salt" onPointerMove={onMove}>
      <img
        src={IMG.dusk}
        alt="A Key Largo marina at dusk, boats tied up along a calm channel"
        className="absolute inset-0 w-full h-full object-cover opacity-80"
        style={{
          transform: `scale(${1.12 + y * 0.0003}) translate(${tilt.x * -18}px, ${tilt.y * -12 + y * 0.15}px)`,
          transition: 'transform .25s ease-out',
        }}
      />
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(22,32,29,.92)_8%,rgba(22,32,29,.25)_55%,rgba(22,32,29,.45))]" />
      <div className="absolute inset-0 grain mix-blend-overlay opacity-40 pointer-events-none" />

      <div className="relative h-full flex flex-col justify-end px-4 md:px-8 pb-24 md:pb-20">
        <p className="font-log text-xs md:text-sm uppercase tracking-wider text-flag mb-4 md:mb-6">
          {BUSINESS.coords} &nbsp;/&nbsp; boat washing, waxing &amp; detailing
        </p>
        <h1 className="font-display font-black uppercase leading-[0.82] tracking-[-0.01em] text-[19vw] md:text-[11.5vw]">
          <Hoppy text="Salt wins" />
          <br />
          <span className="text-transparent [-webkit-text-stroke:2px_#EFE9DD] md:[-webkit-text-stroke:3px_#EFE9DD]">
            <Hoppy text="if you let it." />
          </span>
        </h1>
        <div className="mt-6 md:mt-8 flex flex-col md:flex-row md:items-end gap-6 md:gap-10">
          <p className="max-w-md text-base md:text-lg text-salt/85">
            You run the boat hard. We give her the spa day: washdowns, hull stains, wax, teak, and a proper clean of the
            saloon. All of it right here in Key Largo.
          </p>
          <div className="flex gap-3">
            <a href="#order" className="bg-flag text-ink font-display font-bold uppercase text-xl px-6 py-3 rounded-full hover:bg-buoy hover:text-salt transition-colors">
              Book a spa day
            </a>
            <a href="#scrub" className="border-2 border-salt/70 font-display font-bold uppercase text-xl px-6 py-3 rounded-full hover:bg-salt hover:text-ink transition-colors">
              Try scrubbing
            </a>
          </div>
        </div>
      </div>

      <div className="absolute right-3 top-[72px] md:right-10 md:top-28 z-10">
        <LifeRing />
        <p className="hidden md:block font-log text-xs text-center text-salt/70 mt-1">(drag me)</p>
      </div>
    </section>
  );
}

function Ticker() {
  const words = ['Washdown', 'Hull facial', 'Compound & wax', 'Teak', 'The saloon', 'Stainless', 'Canvas', 'Bow mustache removal'];
  const row = (
    <div className="flex shrink-0 items-center">
      {words.map((w) => (
        <span key={w} className="flex items-center font-display font-black uppercase text-3xl md:text-5xl px-5 md:px-8">
          {w}
          <svg width="22" height="22" viewBox="0 0 22 22" className="ml-10 md:ml-14" aria-hidden>
            <path d="M11 0 L13 9 L22 11 L13 13 L11 22 L9 13 L0 11 L9 9 Z" fill="currentColor" />
          </svg>
        </span>
      ))}
    </div>
  );
  return (
    <div className="bg-buoy text-salt py-3 md:py-4 overflow-hidden -rotate-1 -mt-5 relative z-10 border-y-4 border-ink" aria-hidden>
      <div className="flex w-max animate-drift">
        {row}
        {row}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Scrub-the-salt canvas                                              */
/* ------------------------------------------------------------------ */

const GRID_W = 36;
const GRID_H = 24;

function ScrubDeck() {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const sponge = useRef<HTMLDivElement>(null);
  const grid = useRef<Uint8Array>(new Uint8Array(GRID_W * GRID_H));
  const last = useRef<{ x: number; y: number } | null>(null);
  const width = useRef(0);
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);
  const [round, setRound] = useState(0);

  const paint = useCallback(() => {
    const c = cv.current;
    const w = wrap.current;
    if (!c || !w) return;
    const r = w.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = r.width * dpr;
    c.height = r.height * dpr;
    const ctx = c.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#CFC8B8';
    ctx.fillRect(0, 0, r.width, r.height);
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * r.width;
      const y = Math.random() * r.height;
      const rad = 40 + Math.random() * 140;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, Math.random() < 0.6 ? 'rgba(250,247,238,.75)' : 'rgba(150,128,92,.35)');
      g.addColorStop(1, 'rgba(250,247,238,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    const dots = (r.width * r.height) / 45;
    for (let i = 0; i < dots; i++) {
      const s = Math.random() * 2.6 + 0.4;
      ctx.fillStyle = Math.random() < 0.65 ? `rgba(255,255,255,${Math.random() * 0.8})` : `rgba(90,80,60,${Math.random() * 0.35})`;
      ctx.fillRect(Math.random() * r.width, Math.random() * r.height, s, s);
    }
    ctx.fillStyle = 'rgba(22,32,29,.6)';
    ctx.font = '700 13px "Courier Prime", monospace';
    ctx.fillText('↯ SALT CRUST, 9 DAYS OLD', 18, 30);
    ctx.fillText('DRAG TO SCRUB', 18, 48);
    grid.current = new Uint8Array(GRID_W * GRID_H);
    width.current = r.width;
    setPct(0);
    setDone(false);
  }, []);

  useEffect(() => {
    const w = wrap.current;
    if (!w) return;
    paint();
    const ro = new ResizeObserver(() => {
      const nw = w.getBoundingClientRect().width;
      if (Math.abs(nw - width.current) > 2) paint();
    });
    ro.observe(w);
    return () => ro.disconnect();
  }, [paint, round]);

  const scrubAt = (x: number, y: number) => {
    const c = cv.current;
    const w = wrap.current;
    if (!c || !w) return;
    const ctx = c.getContext('2d')!;
    const r = w.getBoundingClientRect();
    const brush = Math.max(34, r.width / 16);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brush;
    ctx.beginPath();
    const from = last.current ?? { x, y };
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    last.current = { x, y };

    // mark the coarse grid instead of reading pixels back
    const cw = r.width / GRID_W;
    const ch = r.height / GRID_H;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / (brush / 3)));
    const g = grid.current;
    for (let s = 0; s <= steps; s++) {
      const px = from.x + ((x - from.x) * s) / steps;
      const py = from.y + ((y - from.y) * s) / steps;
      const rad = brush / 2;
      for (let gx = Math.floor((px - rad) / cw); gx <= Math.floor((px + rad) / cw); gx++) {
        for (let gy = Math.floor((py - rad) / ch); gy <= Math.floor((py + rad) / ch); gy++) {
          if (gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) continue;
          const cx = (gx + 0.5) * cw;
          const cy = (gy + 0.5) * ch;
          if (Math.hypot(cx - px, cy - py) <= rad) g[gy * GRID_W + gx] = 1;
        }
      }
    }
    let n = 0;
    for (let i = 0; i < g.length; i++) n += g[i];
    const p = Math.round((n / g.length) * 100);
    setPct(p);
    if (p >= 78) setDone(true);
  };

  const local = (e: React.PointerEvent) => {
    const r = wrap.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const moveSponge = (e: React.PointerEvent) => {
    const s = sponge.current;
    if (!s) return;
    const { x, y } = local(e);
    s.style.transform = `translate(${x}px, ${y}px) translate(-50%,-50%) rotate(${x * 0.2}deg)`;
  };

  return (
    <section id="scrub" className="relative px-4 md:px-8 pt-24 md:pt-32 pb-16 md:pb-24">
      <div className="grid md:grid-cols-12 gap-8 md:gap-10 items-end">
        <Rise className="md:col-span-5">
          <p className="font-log text-sm uppercase text-buoy mb-3">Hands-on demo</p>
          <h2 className="font-display font-black uppercase text-6xl md:text-8xl leading-[0.85]">
            Go on.
            <br />
            Scrub it.
          </h2>
          <p className="mt-5 max-w-sm text-lg text-ink/80">
            That's a teak deck under a week-plus of dried spray. Drag across it with your mouse or finger. Feels good, right? Now
            picture doing the whole boat. Or don't, and let us.
          </p>
          <div className="mt-8 font-log">
            <div className="flex justify-between text-sm uppercase mb-2">
              <span>Salt removed</span>
              <span className="tabular-nums">{pct}%</span>
            </div>
            <div className="h-4 rounded-full border-2 border-ink overflow-hidden bg-brine">
              <div className="h-full bg-reef transition-[width] duration-200" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </Rise>

        <Rise delay={120} className="md:col-span-7">
          <div
            ref={wrap}
            className="relative aspect-[4/3] md:aspect-[16/11] rounded-[28px] overflow-hidden border-4 border-ink shadow-[10px_10px_0_#16201D] md:cursor-none"
            onPointerEnter={(e) => {
              moveSponge(e);
              if (sponge.current) sponge.current.style.opacity = '1';
            }}
            onPointerMove={(e) => {
              moveSponge(e);
              if (e.buttons === 1 || e.pointerType !== 'mouse') {
                const p = local(e);
                if (!done) scrubAt(p.x, p.y);
              }
            }}
            onPointerDown={(e) => {
              last.current = null;
              const p = local(e);
              if (!done) scrubAt(p.x, p.y);
            }}
            onPointerUp={() => (last.current = null)}
            onPointerLeave={() => {
              last.current = null;
              if (sponge.current) sponge.current.style.opacity = '0';
            }}
          >
            <img src={IMG.teak} alt="Clean teak deck with a binnacle compass" className="absolute inset-0 w-full h-full object-cover" draggable={false} />
            <canvas
              ref={cv}
              className="absolute inset-0 w-full h-full touch-none transition-opacity duration-700"
              style={{ opacity: done ? 0 : 1 }}
            />
            {finePointer() && (
              <div
                ref={sponge}
                className="pointer-events-none absolute top-0 left-0 w-16 h-11 rounded-[14px] bg-flag border-2 border-ink shadow-md hidden md:block transition-opacity"
                style={{ opacity: 0, backgroundImage: 'radial-gradient(circle at 30% 40%, rgba(22,32,29,.25) 2px, transparent 3px), radial-gradient(circle at 70% 60%, rgba(22,32,29,.25) 2px, transparent 3px)', backgroundSize: '12px 10px' }}
                aria-hidden
              />
            )}
            <div
              className="absolute inset-x-4 bottom-4 md:inset-x-6 md:bottom-6 flex flex-wrap items-center justify-between gap-3 bg-salt border-2 border-ink rounded-2xl p-4 transition-all duration-500"
              style={{ opacity: done ? 1 : 0, transform: done ? 'none' : 'translateY(20px)', pointerEvents: done ? 'auto' : 'none' }}
            >
              <p className="font-display font-black uppercase text-2xl md:text-3xl leading-none">That's the feeling.</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setRound((r) => r + 1)}
                  className="font-log text-sm uppercase px-4 py-2 rounded-full border-2 border-ink hover:bg-ink hover:text-salt transition-colors"
                >
                  Salt it again
                </button>
                <a href="#order" className="font-log text-sm uppercase px-4 py-2 rounded-full bg-buoy text-salt border-2 border-ink hover:bg-ink transition-colors">
                  Book the real thing
                </a>
              </div>
            </div>
          </div>
        </Rise>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Treatment menu                                                     */
/* ------------------------------------------------------------------ */

function TreatmentMenu({ picked, toggle }: { picked: Set<string>; toggle: (id: string) => void }) {
  const [open, setOpen] = useState<string | null>('wash');
  const [hover, setHover] = useState<Treatment | null>(null);
  const peek = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<'All' | Treatment['where']>('All');

  const list = TREATMENTS.filter((t) => filter === 'All' || t.where === filter);

  const follow = (e: React.PointerEvent) => {
    if (!peek.current) return;
    peek.current.style.transform = `translate(${e.clientX + 24}px, ${e.clientY - 110}px) rotate(${(e.clientX % 9) - 4}deg)`;
  };

  return (
    <section id="menu" className="relative bg-kelp text-salt rounded-t-[40px] md:rounded-t-[64px] px-4 md:px-8 pt-16 md:pt-24 pb-20 md:pb-28">
      <div className="absolute inset-0 grain opacity-20 pointer-events-none rounded-t-[inherit]" />
      <div className="relative flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10 md:mb-14">
        <Rise>
          <p className="font-log text-sm uppercase text-flag mb-3">The treatment menu</p>
          <h2 className="font-display font-black uppercase text-6xl md:text-[8.5rem] leading-[0.82]">
            Pick your
            <br />
            pampering.
          </h2>
        </Rise>
        <Rise delay={100}>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter treatments">
            {(['All', 'Outside', 'Topside', 'Inside'] as const).map((f) => (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={`font-log text-sm uppercase px-4 py-2 rounded-full border-2 transition-colors ${filter === f ? 'bg-flag text-ink border-flag' : 'border-salt/40 hover:border-salt'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </Rise>
      </div>

      <ul className="relative border-t-2 border-salt/25" onPointerMove={follow} onPointerLeave={() => setHover(null)}>
        {list.map((t, i) => {
          const isOpen = open === t.id;
          const isPicked = picked.has(t.id);
          return (
            <li key={t.id} className="border-b-2 border-salt/25" onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(t)}>
              <div className="flex items-center gap-3 md:gap-6 py-5 md:py-6">
                <span className="font-log text-xs md:text-sm text-salt/50 w-8 shrink-0">{String(i + 1).padStart(2, '0')}</span>
                <button
                  onClick={() => setOpen(isOpen ? null : t.id)}
                  aria-expanded={isOpen}
                  className="group flex-1 min-w-0 text-left flex items-baseline gap-4"
                >
                  <span className="font-display font-black uppercase text-4xl md:text-7xl leading-none group-hover:text-flag group-hover:translate-x-2 transition-all duration-300">
                    {t.name}
                  </span>
                  <span className="hidden lg:block flex-1 border-b-2 border-dotted border-salt/30 translate-y-[-0.4em]" />
                  <span className="hidden md:block font-log text-xs uppercase text-salt/60 shrink-0">{t.where}</span>
                </button>
                <button
                  onClick={() => toggle(t.id)}
                  aria-pressed={isPicked}
                  aria-label={isPicked ? `Remove ${t.name} from work order` : `Add ${t.name} to work order`}
                  className={`shrink-0 w-11 h-11 md:w-14 md:h-14 rounded-full border-2 grid place-items-center text-2xl font-display transition-all duration-300 ${isPicked ? 'bg-buoy border-buoy rotate-[135deg]' : 'border-salt/50 hover:border-flag hover:text-flag'}`}
                >
                  +
                </button>
              </div>
              <div className="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(.76,0,.24,1)]" style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}>
                <div className="overflow-hidden">
                  <div className="pl-11 md:pl-14 pb-7 grid md:grid-cols-2 gap-4 md:gap-10 max-w-5xl">
                    <p className="font-display font-bold uppercase text-2xl md:text-3xl text-flag leading-tight">{t.line}</p>
                    <p className="text-salt/80 text-base md:text-lg">{t.detail}</p>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div
        ref={peek}
        className="hidden md:block fixed top-0 left-0 z-30 pointer-events-none w-64 h-44 rounded-2xl overflow-hidden border-4 border-salt shadow-2xl transition-opacity duration-200"
        style={{ opacity: hover ? 1 : 0 }}
        aria-hidden
      >
        {hover && <img src={hover.img} alt="" className="w-full h-full object-cover" />}
      </div>

      <p className="relative mt-8 font-log text-sm text-salt/60">
        Tap <span className="text-flag">+</span> on anything you want and it drops into your work order below.
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Salt meter                                                         */
/* ------------------------------------------------------------------ */

function verdict(d: number) {
  if (d <= 2) return { title: 'Fresh as a mint.', note: 'Rinse after every trip and she stays like this.', rec: [] as string[] };
  if (d <= 7) return { title: 'Salt’s setting in.', note: 'White film on the rails, crunchy windshield. A washdown sorts it.', rec: ['wash'] };
  if (d <= 20) return { title: 'Officially crusty.', note: 'The spray has dried and baked on. Wash, plus a look at the metal.', rec: ['wash', 'metal'] };
  if (d <= 40) return { title: 'Bow mustache season.', note: 'Waterline stains and chalky gelcoat. Time for the hull facial and wax.', rec: ['wash', 'hull', 'wax'] };
  return { title: 'Call us. Seriously.', note: 'Mildew in the cushions, grey teak, a cooler with its own ecosystem.', rec: ['wash', 'hull', 'wax', 'teak', 'saloon', 'canvas'] };
}

function SaltMeter({ addMany }: { addMany: (ids: string[]) => void }) {
  const [days, setDays] = useState(9);
  const v = verdict(days);
  const t = Math.min(days / 60, 1);
  const lerp = (a: number, b: number) => Math.round(a + (b - a) * t);
  const hull = `rgb(${lerp(250, 214)}, ${lerp(248, 204)}, ${lerp(242, 178)})`;
  const barnacles = useMemo(
    () => Array.from({ length: 34 }, (_, i) => ({ x: 70 + ((i * 137) % 440), y: 150 + ((i * 53) % 20), r: 2 + (i % 4), at: 18 + ((i * 7) % 40) })),
    [],
  );
  const speckles = useMemo(
    () => Array.from({ length: 70 }, (_, i) => {
        const r = (k: number) => {
          const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
          return v - Math.floor(v);
        };
        const x = 90 + r(1) * 420;
        return { x, y: 124 + r(2) * 40, at: Math.floor(r(3) * 30) };
      }),
    [],
  );
  const [added, setAdded] = useState(false);

  return (
    <section id="meter" className="px-4 md:px-8 py-20 md:py-28 bg-brine">
      <div className="grid lg:grid-cols-12 gap-10 items-center">
        <Rise className="lg:col-span-5">
          <p className="font-log text-sm uppercase text-buoy mb-3">The salt meter</p>
          <h2 className="font-display font-black uppercase text-6xl md:text-8xl leading-[0.85]">
            When did she
            <br />
            last get rinsed?
          </h2>
          <label htmlFor="days" className="block mt-8 font-log text-sm uppercase">
            Days since last freshwater rinse
          </label>
          <div className="flex items-center gap-5 mt-3">
            <input
              id="days"
              type="range"
              min={0}
              max={60}
              value={days}
              onChange={(e) => {
                setDays(+e.target.value);
                setAdded(false);
              }}
              className="flex-1 h-3 appearance-none rounded-full bg-ink/15 accent-buoy cursor-pointer"
            />
            <span className="font-display font-black text-6xl md:text-7xl tabular-nums w-24 text-right leading-none">
              {days}
              {days === 60 && '+'}
            </span>
          </div>
        </Rise>

        <Rise delay={120} className="lg:col-span-7">
          <div className="bg-salt border-4 border-ink rounded-[28px] p-4 md:p-7 shadow-[10px_10px_0_#16201D]">
            <svg viewBox="0 0 600 230" className="w-full h-auto" role="img" aria-label={`Illustrated boat after ${days} days without a rinse: ${v.title}`}>
              <rect width="600" height="230" fill="#EFE9DD" />
              {/* sun */}
              <circle cx="520" cy="44" r={22 + t * 10} fill="#F2B134" opacity={0.6 + t * 0.4} />
              {/* T-top */}
              <path d="M250 40 L370 40 M262 40 L280 118 M358 40 L340 118" stroke="#16201D" strokeWidth="6" strokeLinecap="round" />
              <rect x="244" y="30" width="132" height="14" rx="4" fill={`rgb(${lerp(30, 120)},${lerp(90, 120)},${lerp(91, 100)})`} />
              {/* console */}
              <path d="M290 118 L300 84 L340 84 L346 118 Z" fill={hull} stroke="#16201D" strokeWidth="5" strokeLinejoin="round" />
              <path d="M302 84 L308 66 L336 66 L340 84" fill="#a9c8c6" opacity={1 - t * 0.6} stroke="#16201D" strokeWidth="4" />
              {/* hull */}
              <path d="M40 118 L560 118 L522 172 Q300 190 92 172 Z" fill={hull} stroke="#16201D" strokeWidth="6" strokeLinejoin="round" />
              <path d="M58 132 L548 132" stroke="#E4572E" strokeWidth="5" opacity={1 - t * 0.55} />
              {/* rails */}
              <path d="M70 118 L70 100 L230 100 M410 100 L530 100 L530 118" fill="none" stroke={`rgb(${lerp(140, 150)},${lerp(150, 120)},${lerp(155, 90)})`} strokeWidth="4" />
              {/* bow mustache */}
              <ellipse cx="505" cy="160" rx="42" ry="9" fill="#8a6a2a" opacity={Math.max(0, (days - 14) / 40) * 0.8} />
              {/* scum line */}
              <path d="M96 168 Q300 182 520 166" stroke="#6b7a3a" strokeWidth="7" fill="none" opacity={Math.max(0, (days - 10) / 50)} />
              {/* salt crust */}
              {speckles.map((s, i) => (
                <circle key={i} cx={s.x} cy={s.y} r="2.4" fill="#ffffff" stroke="#bfb7a4" strokeWidth=".6" opacity={days > s.at ? 0.95 : 0} />
              ))}
              {barnacles.map((b, i) => (
                <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#cfc6ad" stroke="#16201D" strokeWidth="1.2" opacity={days > b.at ? 1 : 0} />
              ))}
              {/* water */}
              <g className="animate-wave">
                <path
                  d="M0 178 Q25 170 50 178 T100 178 T150 178 T200 178 T250 178 T300 178 T350 178 T400 178 T450 178 T500 178 T550 178 T600 178 T650 178 T700 178 T750 178 T800 178 V230 H0 Z"
                  fill="#1E5A5B"
                />
              </g>
              <text x="24" y="214" fill="#EFE9DD" fontSize="13" fontFamily="Courier Prime, monospace">
                DAY {days} · {v.title.toUpperCase()}
              </text>
            </svg>

            <div className="mt-5 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div>
                <p className="font-display font-black uppercase text-4xl leading-none">{v.title}</p>
                <p className="mt-2 text-ink/75 max-w-md">{v.note}</p>
              </div>
              {v.rec.length > 0 && (
                <button
                  onClick={() => {
                    addMany(v.rec);
                    setAdded(true);
                  }}
                  className={`shrink-0 font-log text-sm uppercase px-5 py-3 rounded-full border-2 border-ink transition-colors ${added ? 'bg-reef text-salt' : 'bg-flag hover:bg-buoy hover:text-salt'}`}
                >
                  {added ? '✓ Added to order' : `Add the fix (${v.rec.length})`}
                </button>
              )}
            </div>
          </div>
        </Rise>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Log strip (drag-to-scroll photos)                                  */
/* ------------------------------------------------------------------ */

const LOG = [
  { img: IMG.sunset, time: '19:42', text: 'Sun goes down over the harbor. The spray from today’s run is already drying into crystals.' },
  { img: IMG.stack, time: '07:10', text: 'Dry stack, Key Largo Harbor. Boats come down the rack, go out, come back salty.' },
  { img: IMG.bay, time: '11:25', text: 'Wind against tide on the bay side. Everyone gets wet. So does the boat.' },
  { img: IMG.teak, time: '15:05', text: 'Teak deck, compass, a coil of line. The little things that go grey first.' },
  { img: IMG.dusk, time: '20:30', text: 'Marina lights on. Rinse her now, thank yourself on Saturday.' },
];

function LogStrip() {
  const el = useRef<HTMLDivElement>(null);
  const drag = useRef({ on: false, x: 0, left: 0, moved: false });
  const [prog, setProg] = useState(0);

  const onScroll = () => {
    const s = el.current;
    if (!s) return;
    setProg(s.scrollLeft / Math.max(1, s.scrollWidth - s.clientWidth));
  };

  return (
    <section id="log" className="py-20 md:py-28 overflow-hidden">
      <div className="px-4 md:px-8 flex items-end justify-between gap-6 mb-8 md:mb-12">
        <Rise>
          <p className="font-log text-sm uppercase text-buoy mb-3">Ship’s log, Key Largo</p>
          <h2 className="font-display font-black uppercase text-6xl md:text-8xl leading-[0.85]">
            Hard water.
            <br />
            Harder on boats.
          </h2>
        </Rise>
        <div className="hidden md:flex gap-2">
          {[-1, 1].map((d) => (
            <button
              key={d}
              onClick={() => el.current?.scrollBy({ left: d * el.current.clientWidth * 0.6, behavior: 'smooth' })}
              className="w-14 h-14 rounded-full border-2 border-ink grid place-items-center hover:bg-ink hover:text-salt transition-colors"
              aria-label={d < 0 ? 'Previous' : 'Next'}
            >
              <svg width="18" height="18" viewBox="0 0 14 14" style={{ transform: d < 0 ? 'scaleX(-1)' : undefined }} aria-hidden>
                <path d="M1 7h12m0 0L8 2m5 5L8 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <div
        ref={el}
        onScroll={onScroll}
        className="flex gap-4 md:gap-6 overflow-x-auto snap-x snap-mandatory px-4 md:px-8 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:cursor-grab active:cursor-grabbing select-none"
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse' || !el.current) return;
          drag.current = { on: true, x: e.clientX, left: el.current.scrollLeft, moved: false };
          el.current.style.scrollSnapType = 'none';
        }}
        onPointerMove={(e) => {
          if (!drag.current.on || !el.current) return;
          const dx = e.clientX - drag.current.x;
          if (Math.abs(dx) > 3) drag.current.moved = true;
          el.current.scrollLeft = drag.current.left - dx;
        }}
        onPointerUp={() => {
          drag.current.on = false;
          if (el.current) el.current.style.scrollSnapType = '';
        }}
        onPointerLeave={() => {
          drag.current.on = false;
          if (el.current) el.current.style.scrollSnapType = '';
        }}
      >
        {LOG.map((l, i) => (
          <figure
            key={i}
            className="group snap-start shrink-0 w-[82vw] sm:w-[60vw] md:w-[38vw] lg:w-[30vw]"
            style={{ transform: `rotate(${i % 2 ? 1.2 : -1.2}deg)` }}
          >
            <div className="aspect-[4/5] rounded-[24px] overflow-hidden border-4 border-ink bg-ink">
              <img src={l.img} alt="" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" draggable={false} />
            </div>
            <figcaption className="mt-3 font-log text-sm leading-snug">
              <span className="bg-ink text-flag px-2 py-0.5 mr-2">{l.time}</span>
              {l.text}
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="mx-4 md:mx-8 mt-6 h-1.5 bg-ink/10 rounded-full overflow-hidden">
        <div className="h-full bg-buoy rounded-full" style={{ width: `${18 + prog * 82}%`, transition: 'width .15s' }} />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Work order builder                                                 */
/* ------------------------------------------------------------------ */

function Chips({ options, value, onChange, label }: { options: string[]; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <fieldset>
      <legend className="font-log text-sm uppercase mb-3">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            type="button"
            key={o}
            onClick={() => onChange(o)}
            aria-pressed={value === o}
            className={`px-4 py-2 rounded-full border-2 text-sm font-medium transition-all ${value === o ? 'bg-ink text-salt border-ink -translate-y-0.5 shadow-[3px_3px_0_#E4572E]' : 'border-ink/30 hover:border-ink'}`}
          >
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function WorkOrder({ picked, toggle }: { picked: Set<string>; toggle: (id: string) => void }) {
  const [boat, setBoat] = useState('');
  const [len, setLen] = useState(24);
  const [type, setType] = useState(BOAT_TYPES[0]);
  const [berth, setBerth] = useState(BERTHS[0]);
  const [when, setWhen] = useState(TIMING[1]);
  const [notes, setNotes] = useState('');
  const [toast, setToast] = useState('');
  const orderNo = useMemo(() => String(Math.floor(1000 + Math.random() * 9000)), []);

  const chosen = TREATMENTS.filter((t) => picked.has(t.id));

  const message = [
    `Hi Salty Girl! I'd like to book a spa day for my boat.`,
    ``,
    `Boat: ${boat.trim() || '(no name yet)'} · ${len} ft ${type.toLowerCase()}`,
    `Kept at: ${berth}`,
    `Treatments: ${chosen.length ? chosen.map((c) => c.name).join(', ') : 'Not sure yet, please advise'}`,
    `Timing: ${when}`,
    notes.trim() ? `Notes: ${notes.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = message;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    }
  };

  const flash = (t: string) => {
    setToast(t);
    window.setTimeout(() => setToast(''), 3200);
  };

  return (
    <section id="order" className="bg-ink text-salt px-4 md:px-8 py-20 md:py-28 rounded-t-[40px] md:rounded-t-[64px]">
      <Rise>
        <p className="font-log text-sm uppercase text-flag mb-3">Work order</p>
        <h2 className="font-display font-black uppercase text-6xl md:text-[8.5rem] leading-[0.82] mb-12 md:mb-16">
          Tell us about
          <br />
          <span className="text-buoy">her.</span>
        </h2>
      </Rise>

      <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-7 bg-salt text-ink rounded-[28px] p-5 md:p-9 flex flex-col gap-8">
          <div>
            <label htmlFor="boatname" className="font-log text-sm uppercase">
              Boat name (she has one, right?)
            </label>
            <input
              id="boatname"
              value={boat}
              onChange={(e) => setBoat(e.target.value)}
              placeholder="Reel Therapy"
              maxLength={40}
              className="mt-2 w-full bg-transparent border-b-4 border-ink font-display font-black uppercase text-4xl md:text-5xl py-1 placeholder:text-ink/20 focus:outline-none focus:border-buoy"
            />
          </div>

          <div>
            <div className="flex justify-between font-log text-sm uppercase">
              <label htmlFor="len">Length</label>
              <span className="tabular-nums">{len} ft</span>
            </div>
            <input id="len" type="range" min={12} max={80} value={len} onChange={(e) => setLen(+e.target.value)} className="mt-3 w-full accent-buoy cursor-pointer" />
            <div className="mt-2 h-8 relative" aria-hidden>
              <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="absolute left-0 h-full transition-all duration-300" style={{ width: `${20 + ((len - 12) / 68) * 80}%` }}>
                <path d="M2 6 L98 6 L90 16 Q50 19 10 16 Z" fill="#16201D" />
              </svg>
            </div>
          </div>

          <Chips label="What kind of boat" options={BOAT_TYPES} value={type} onChange={setType} />
          <Chips label="Where she lives" options={BERTHS} value={berth} onChange={setBerth} />

          <fieldset>
            <legend className="font-log text-sm uppercase mb-3">Treatments</legend>
            <div className="flex flex-wrap gap-2">
              {TREATMENTS.map((t) => {
                const on = picked.has(t.id);
                return (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => toggle(t.id)}
                    aria-pressed={on}
                    className={`px-4 py-2 rounded-full border-2 text-sm font-medium transition-all ${on ? 'bg-buoy text-salt border-buoy' : 'border-ink/30 hover:border-ink'}`}
                  >
                    {on ? '✓ ' : '+ '}
                    {t.name}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <Chips label="When" options={TIMING} value={when} onChange={setWhen} />

          <div>
            <label htmlFor="notes" className="font-log text-sm uppercase">
              Anything we should know
            </label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Slip number, gate code, the stain that won't quit…"
              className="mt-2 w-full bg-brine rounded-2xl p-4 border-2 border-transparent focus:border-ink focus:outline-none resize-none"
            />
          </div>
        </div>

        {/* the ticket */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="relative bg-[#FBF8F1] text-ink rounded-2xl p-6 md:p-8 font-log shadow-[0_30px_60px_-20px_rgba(0,0,0,.6)] rotate-[1.2deg]">
            <div className="absolute -left-3 top-1/2 w-6 h-6 rounded-full bg-ink" />
            <div className="absolute -right-3 top-1/2 w-6 h-6 rounded-full bg-ink" />
            <div className="flex justify-between items-start border-b-2 border-dashed border-ink/40 pb-4">
              <div>
                <p className="text-xs uppercase">Salty Girl Marine Spa</p>
                <p className="text-xs uppercase text-ink/60">{BUSINESS.town}</p>
              </div>
              <p className="text-xs uppercase text-right">
                Order
                <br />
                <span className="text-lg font-bold">#{orderNo}</span>
              </p>
            </div>
            <dl className="py-4 space-y-2 text-sm">
              {[
                ['Vessel', boat.trim() || '—'],
                ['Size', `${len} ft`],
                ['Type', type],
                ['Berth', berth],
                ['Timing', when],
              ].map(([k, v]) => (
                <div key={k} className="flex gap-3">
                  <dt className="w-20 shrink-0 uppercase text-ink/55">{k}</dt>
                  <dd className="font-bold break-words min-w-0">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t-2 border-dashed border-ink/40 pt-4 min-h-[120px]">
              <p className="text-xs uppercase text-ink/55 mb-2">Treatments</p>
              {chosen.length === 0 ? (
                <p className="text-sm text-ink/50">Nothing yet. Pick from the menu, or leave it to us.</p>
              ) : (
                <ul className="text-sm space-y-1">
                  {chosen.map((c) => (
                    <li key={c.id} className="flex justify-between gap-3">
                      <span>☐ {c.name}</span>
                      <span className="text-ink/50">{c.where.toLowerCase()}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {chosen.length > 0 && (
              <div className="absolute right-5 top-[42%] -rotate-12 border-4 border-buoy text-buoy rounded-lg px-3 py-1 font-display font-black uppercase text-2xl opacity-80 pointer-events-none">
                Spa day
              </div>
            )}
            <div className="mt-6 flex flex-col gap-2">
              <button
                onClick={async () => {
                  const ok = await copy();
                  flash(ok ? 'Copied. Paste it into the Messenger chat that just opened.' : 'Opening Messenger. Copy didn’t work, so type it in.');
                  window.open(BUSINESS.messenger, '_blank', 'noopener');
                }}
                className="w-full bg-buoy text-salt font-display font-bold uppercase text-2xl py-4 rounded-full hover:bg-ink transition-colors"
              >
                Send via Messenger
              </button>
              <button
                onClick={async () => flash((await copy()) ? 'Work order copied to your clipboard.' : 'Couldn’t copy. Select the text and copy it manually.')}
                className="w-full border-2 border-ink font-display font-bold uppercase text-xl py-3 rounded-full hover:bg-ink hover:text-salt transition-colors"
              >
                Just copy it
              </button>
            </div>
          </div>
          <p className="mt-6 text-salt/60 text-sm font-log">
            Messenger can't pre-fill text, so we copy the order for you. Just paste it in.
          </p>
        </div>
      </div>

      <div
        className="fixed left-1/2 bottom-6 z-[60] -translate-x-1/2 bg-flag text-ink font-log text-sm px-5 py-3 rounded-full border-2 border-ink shadow-lg transition-all duration-300 max-w-[90vw] text-center"
        style={{ opacity: toast ? 1 : 0, transform: `translate(-50%, ${toast ? 0 : 20}px)`, pointerEvents: 'none' }}
        role="status"
        aria-live="polite"
      >
        {toast}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Footer                                                             */
/* ------------------------------------------------------------------ */

function Footer() {
  const y = useScrollY();
  const stamp: CSSProperties = { transform: `rotate(${y * 0.15}deg)` };
  return (
    <footer className="bg-ink text-salt px-4 md:px-8 pt-10 pb-8 overflow-hidden">
      <div className="flex flex-col md:flex-row justify-between gap-10 border-t-2 border-salt/15 pt-10">
        <div className="max-w-sm">
          <p className="font-display font-black uppercase text-3xl leading-none">Your boat works hard.</p>
          <p className="mt-3 text-salt/70">Give her a day off. Message us on Facebook and we'll sort out a time.</p>
          <a
            href={BUSINESS.facebook}
            target="_blank"
            rel="noreferrer"
            className="inline-flex mt-5 items-center gap-2 font-log text-sm uppercase border-2 border-salt/50 rounded-full px-5 py-2.5 hover:bg-salt hover:text-ink transition-colors"
          >
            Facebook ↗
          </a>
        </div>
        <svg viewBox="0 0 200 200" className="w-32 h-32 md:w-40 md:h-40 self-end md:self-auto" style={stamp} aria-hidden>
          <defs>
            <path id="stamp" d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" />
          </defs>
          <circle cx="100" cy="100" r="92" fill="none" stroke="#F2B134" strokeWidth="2" />
          <text className="font-log" fontSize="15" fontWeight="700" fill="#F2B134" letterSpacing="4">
            <textPath href="#stamp">KEY LARGO · FLA · MARINE SPA · RINSE OFTEN ·</textPath>
          </text>
          <path d="M100 66 L106 94 L134 100 L106 106 L100 134 L94 106 L66 100 L94 94 Z" fill="#E4572E" />
        </svg>
      </div>

      <p className="font-display font-black uppercase leading-[0.78] text-[24vw] md:text-[23.5vw] mt-10 -mb-[0.06em] whitespace-nowrap">
        <Hoppy text="Salty Girl" />
      </p>

      <div className="mt-8 flex flex-col md:flex-row justify-between gap-4 font-log text-xs text-salt/50">
        <p>
          © {new Date().getFullYear()} Salty Girl Marine Spa · {BUSINESS.town}
        </p>
        <p className="max-w-2xl md:text-right">
          Photos via Wikimedia Commons: Key Largo marina, dry stack &amp; sunset by Baron Maddock (
          <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
            CC BY 4.0
          </a>
          ); bay by Yinan Chen and teak deck by Stefan Götte (public domain).
        </p>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/*  App                                                                */
/* ------------------------------------------------------------------ */

export default function App() {
  const [loading, setLoading] = useState(true);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const done = useCallback(() => setLoading(false), []);

  const toggle = useCallback((id: string) => {
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }, []);
  const addMany = useCallback((ids: string[]) => setPicked((p) => new Set([...p, ...ids])), []);

  return (
    <div className="bg-salt">
      {loading && <TideLoader onDone={done} />}
      <Navbar count={picked.size} />
      <main>
        <Hero />
        <Ticker />
        <ScrubDeck />
        <TreatmentMenu picked={picked} toggle={toggle} />
        <SaltMeter addMany={addMany} />
        <LogStrip />
        <WorkOrder picked={picked} toggle={toggle} />
      </main>
      <Footer />
    </div>
  );
}
