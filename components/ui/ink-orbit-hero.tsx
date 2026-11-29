"use client";

import React from "react";

export type InkDemoStep = { label: string; detail: string };
export type InkOrbitHeroProps = {
  theme?: "light" | "dark" | "auto";
  titleTop?: string;
  titleAccent?: string[];
  description?: string;
  primaryCta?: string;
  onPrimary?: () => void;
  secondaryCta?: string;
  onSecondary?: () => void;
  demoSteps?: InkDemoStep[];
  proof?: { before: string; value: string; after: string } | null;
  sculptureSeed?: number;
  onReforge?: (seed: number) => void;
  sculptureLabel?: string;
  sculptureHint?: string;
  minHeight?: string;
  className?: string;
  style?: React.CSSProperties;
};

const DEFAULT_ACCENTS = ["Intelligent Automation", "Adaptive Workflows", "Autonomous Agents"];
const DEFAULT_STEPS: InkDemoStep[] = [
  { label: "Ingest", detail: "Pulling data from your connected tools" },
  { label: "Classify", detail: "Tagging requests and routing to the right owners" },
  { label: "Predict", detail: "Finding patterns and forecasting outcomes" },
  { label: "Report", detail: "Preparing a report with charts and highlights" },
  { label: "Notify", detail: "Sharing the summary with your team" },
];

function nextSeed(seed: number) {
  return ((Math.abs(Math.floor(seed)) * 48271 + 11) % 2147483647) % 100000;
}

function InkSculpture({ seed, onReforge, theme, label, hint }: {
  seed: number; onReforge: () => void; theme: "light" | "dark"; label: string; hint: string;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const drag = React.useRef({ active: false, x: 0, y: 0, yaw: 0.5, pitch: 0.2 });
  React.useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frame = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width * dpr));
      height = Math.max(1, Math.round(rect.height * dpr));
      canvas.width = width;
      canvas.height = height;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    let randomState = (seed >>> 0) || 1;
    const random = () => {
      randomState = (randomState * 1664525 + 1013904223) >>> 0;
      return randomState / 4294967296;
    };
    const points = Array.from({ length: 7800 }, () => {
      const z = random() * 2 - 1;
      const a = random() * Math.PI * 2;
      const r = Math.sqrt(1 - z * z);
      const loop = 0.68 + random() * 0.34;
      return { x: r * Math.cos(a) * loop, y: r * Math.sin(a) * loop, z: z * loop, size: 0.5 + random() * 1.4 };
    });
    const ink = theme === "dark" ? "#ededed" : "#171717";
    const paper = theme === "dark" ? "#121212" : "#fbfbfb";
    let last = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 28) return;
      last = now;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const scale = Math.min(width, height) * 0.34;
      const yaw = drag.current.yaw;
      const pitch = drag.current.pitch;
      ctx.strokeStyle = theme === "dark" ? "rgba(255,255,255,.09)" : "rgba(0,0,0,.08)";
      ctx.lineWidth = dpr;
      ctx.beginPath();
      ctx.moveTo(cx, cy - scale * 1.35); ctx.lineTo(cx, cy + scale * 1.35);
      ctx.moveTo(cx - scale * 1.35, cy); ctx.lineTo(cx + scale * 1.35, cy);
      ctx.stroke();
      const projected = points.map((p) => {
        const x = p.x * Math.cos(yaw) + p.z * Math.sin(yaw);
        const z = -p.x * Math.sin(yaw) + p.z * Math.cos(yaw);
        const y = p.y * Math.cos(pitch) - z * Math.sin(pitch);
        const depth = p.y * Math.sin(pitch) + z * Math.cos(pitch);
        const perspective = 3.4 / (3.4 - depth);
        return { x: cx + x * perspective * scale, y: cy + y * perspective * scale, z: depth, size: p.size * perspective * dpr };
      }).sort((a, b) => a.z - b.z);
      for (const p of projected) {
        const alpha = 0.24 + ((p.z + 1) / 2) * 0.76;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = ink;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      const radius = scale * 0.3;
      const glass = ctx.createRadialGradient(cx - radius * 0.35, cy - radius * 0.4, 0, cx, cy, radius);
      glass.addColorStop(0, "rgba(255,255,255,.75)");
      glass.addColorStop(0.55, "rgba(255,255,255,.16)");
      glass.addColorStop(1, theme === "dark" ? "rgba(255,255,255,.12)" : "rgba(0,0,0,.22)");
      ctx.fillStyle = paper;
      ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = glass;
      ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = theme === "dark" ? "rgba(255,255,255,.42)" : "rgba(0,0,0,.3)";
      ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [seed, theme]);

  const pointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    drag.current.active = true; drag.current.x = event.clientX; drag.current.y = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const pointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drag.current.active) return;
    drag.current.yaw += (event.clientX - drag.current.x) * 0.01;
    drag.current.pitch = Math.max(-1, Math.min(1.2, drag.current.pitch + (event.clientY - drag.current.y) * 0.008));
    drag.current.x = event.clientX; drag.current.y = event.clientY;
  };
  const pointerUp = () => { drag.current.active = false; };
  return <div className="io-art" style={{ background: theme === "dark" ? "#121212" : "#fbfbfb" }}>
    <canvas ref={canvasRef} aria-label="Generative ink sculpture. Drag to rotate; press Enter to reforge." role="img" tabIndex={0}
      onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onReforge(); } }}
    />
    <div className="io-hud"><span>N 000°</span><span>{label}</span></div>
    <div className="io-hud io-hud-bottom"><span>{hint}</span><span>SEED {String(seed).padStart(5, "0")}</span></div>
  </div>;
}

function DemoDialog({ steps, onClose }: { steps: InkDemoStep[]; onClose: () => void }) {
  const [elapsed, setElapsed] = React.useState(0);
  const [run, setRun] = React.useState(0);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const total = steps.length * 1.6;
  React.useEffect(() => {
    closeRef.current?.focus();
    const previous = document.activeElement as HTMLElement | null;
    const keydown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", keydown);
    return () => { window.removeEventListener("keydown", keydown); previous?.focus(); };
  }, [onClose]);
  React.useEffect(() => {
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const seconds = (now - start) / 1000;
      setElapsed(Math.min(total, seconds));
      if (seconds < total) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, total]);
  const done = elapsed >= total;
  return <div className="io-modal" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="io-dialog" role="dialog" aria-modal="true" aria-label="Product demo">
      <header><span><i className="io-live" />{done ? "RUN COMPLETE" : "WORKFLOW RUNNING"}</span>
        <button ref={closeRef} type="button" aria-label="Close demo" onClick={onClose}>×</button>
      </header>
      <ol>{steps.map((step, index) => {
        const state = elapsed >= (index + 1) * 1.6 ? "done" : elapsed >= index * 1.6 ? "run" : "wait";
        return <li key={step.label} data-state={state}><span>{state === "done" ? "✓" : String(index + 1).padStart(2, "0")}</span>
          <div><b>{step.label}</b><small>{step.detail}</small></div><small>{state === "done" ? "1.6s" : state === "run" ? "…" : ""}</small>
        </li>;
      })}</ol>
      <div className="io-progress"><i style={{ width: total ? (elapsed / total) * 100 + "%" : "100%" }} /></div>
      <footer><span>{done ? "Workflow completed successfully." : "Executing the sample workflow."}</span>
        <button type="button" disabled={!done} onClick={() => { setElapsed(0); setRun((value) => value + 1); }}>Replay</button>
      </footer>
    </section>
  </div>;
}

export default function InkOrbitHero({
  theme = "auto", titleTop = "Build Faster With", titleAccent = DEFAULT_ACCENTS,
  description = "NeuraForge AI helps you automate workflows, generate insights, and scale productivity with next-generation machine intelligence.",
  primaryCta = "Start Free Trial", onPrimary, secondaryCta = "Watch Demo", onSecondary,
  demoSteps = DEFAULT_STEPS, proof = { before: "Loved by", value: "12,400+", after: "teams" },
  sculptureSeed = 4211, onReforge, sculptureLabel = "FORGE · 3D", sculptureHint = "Drag to rotate · Click to reforge",
  minHeight = "min(620px, 100svh)", className = "", style,
}: InkOrbitHeroProps) {
  const [dark, setDark] = React.useState(theme === "dark");
  const [wordIndex, setWordIndex] = React.useState(0);
  const [seed, setSeed] = React.useState(sculptureSeed);
  const [demoOpen, setDemoOpen] = React.useState(false);
  const accents = titleAccent.length ? titleAccent : [""];
  React.useEffect(() => {
    if (theme !== "auto") { setDark(theme === "dark"); return; }
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setDark(media.matches);
    update(); media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [theme]);
  React.useEffect(() => {
    if (accents.length < 2) return;
    const timer = window.setInterval(() => setWordIndex((index) => (index + 1) % accents.length), 3600);
    return () => window.clearInterval(timer);
  }, [accents.length]);
  React.useEffect(() => setSeed(sculptureSeed), [sculptureSeed]);
  const reforge = () => { const next = nextSeed(seed); setSeed(next); onReforge?.(next); };
  const closeDemo = React.useCallback(() => setDemoOpen(false), []);
  return <>
    <div className={"io-root " + className} data-theme={dark ? "dark" : "light"} style={{ ...style, minHeight }}>
      <div className="io-shell">
        <section className="io-hero" aria-label="Introduction">
          <div className="io-copy">
            <div className="io-band"><h1><span>{titleTop}</span><em key={wordIndex}>{accents[wordIndex % accents.length]}</em></h1></div>
            <div className="io-body">
              {description && <p>{description}</p>}
              <div className="io-actions">
                {primaryCta && <button className="io-primary" type="button" onClick={onPrimary}>{primaryCta}<span>↗</span></button>}
                {secondaryCta && <button className="io-secondary" type="button" onClick={() => { if (demoSteps.length) setDemoOpen(true); onSecondary?.(); }}>▷ {secondaryCta}</button>}
              </div>
              {proof && <div className="io-proof"><span className="io-faces" aria-hidden="true">◉ ◉ ◉ ◉</span><span>{proof.before} <b>{proof.value}</b> {proof.after}</span></div>}
            </div>
          </div>
          <InkSculpture seed={seed} onReforge={reforge} theme={dark ? "dark" : "light"} label={sculptureLabel} hint={sculptureHint} />
        </section>
      </div>
    </div>
    {demoOpen && <DemoDialog steps={demoSteps} onClose={closeDemo} />}
    <style>{CSS}</style>
  </>;
}

const CSS = `
.io-root{--page:#efefef;--paper:#fbfbfb;--ink:#151515;--soft:#454545;--line:#e2e2e2;position:relative;width:100%;box-sizing:border-box;padding:28px clamp(10px,2.4vw,28px);background-color:var(--page);background-image:repeating-linear-gradient(135deg,rgba(0,0,0,.055) 0 1px,transparent 1px 10px);color:var(--ink);font-family:Manrope,Inter,ui-sans-serif,system-ui,sans-serif}
.io-root[data-theme=dark]{--page:#0b0b0b;--paper:#121212;--ink:#eee;--soft:#c9c9c9;--line:#262626;background-image:repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 1px,transparent 1px 10px)}
.io-shell{max-width:1180px;margin:auto}.io-hero{min-height:inherit;display:grid;grid-template-columns:minmax(0,1fr);background:var(--paper);border:1px solid var(--line)}
.io-copy{display:flex;flex-direction:column;justify-content:center;padding:clamp(36px,6vw,76px) 0}
.io-band{padding:clamp(18px,2.6vw,28px) clamp(16px,3vw,32px);background:linear-gradient(90deg,color-mix(in srgb,var(--ink) 8%,var(--paper)),transparent);border-block:1px solid var(--line)}
.io-band h1{font-size:clamp(34px,5.2vw,58px);line-height:1.04;letter-spacing:-.04em;font-weight:400;margin:0}
.io-band h1 span,.io-band h1 em{display:block}.io-band h1 em{font-family:Georgia,serif;font-weight:400;color:var(--soft);animation:io-in .6s ease both}
.io-body{padding:22px clamp(16px,3vw,32px) 0}.io-body>p{max-width:48ch;color:var(--soft);line-height:1.65;font-size:15px}
.io-actions{display:flex;flex-wrap:wrap;gap:16px;margin-top:26px}.io-actions button{padding:12px 17px;font-size:13px;cursor:pointer;border-radius:2px}
.io-primary{background:var(--ink);color:var(--paper);box-shadow:0 0 0 3px var(--paper),0 0 0 4px var(--line)}.io-primary span{margin-left:12px}
.io-secondary{border:1px solid var(--line);background:var(--paper);color:var(--ink)}
.io-proof{display:flex;align-items:center;gap:12px;margin-top:30px;color:#858585;font-size:12px}.io-proof b{color:var(--ink)}.io-faces{letter-spacing:-4px;font-size:19px;color:var(--ink)}
.io-art{position:relative;min-height:360px;overflow:hidden;border-top:1px solid var(--line)}.io-art canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab;outline-offset:-3px}.io-hud{position:absolute;top:12px;left:14px;right:14px;display:flex;justify-content:space-between;font:10px ui-monospace,monospace;letter-spacing:.05em;pointer-events:none;color:currentColor}.io-hud-bottom{top:auto;bottom:12px}
.io-modal{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.48);backdrop-filter:blur(6px)}
.io-dialog{width:min(560px,100%);max-height:calc(100vh - 32px);overflow:auto;background:var(--paper,#fff);color:var(--ink,#151515);border:1px solid #aaa;box-shadow:0 30px 80px #0005;font-family:Inter,system-ui,sans-serif}
.io-dialog header,.io-dialog footer{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid #ddd;font-size:12px}.io-dialog header span{display:flex;align-items:center;gap:8px}.io-dialog header button{font-size:24px;cursor:pointer}.io-live{width:7px;height:7px;border-radius:50%;background:#22c55e}
.io-dialog ol{list-style:none;padding:16px;margin:0;display:grid;gap:4px}.io-dialog li{display:grid;grid-template-columns:28px 1fr auto;align-items:center;gap:12px;padding:10px;opacity:.45}.io-dialog li[data-state=run],.io-dialog li[data-state=done]{opacity:1}.io-dialog li[data-state=run]{background:#8881}.io-dialog li>span{border:1px solid #aaa;padding:5px;text-align:center;font:11px ui-monospace,monospace}.io-dialog li b,.io-dialog li small{display:block}.io-dialog li small{font-size:11px;color:#888}.io-progress{height:2px;margin:0 16px;background:#ddd}.io-progress i{display:block;height:2px;background:currentColor;transition:width .2s}.io-dialog footer{border:0;color:#888}.io-dialog footer button{padding:8px 12px;border:1px solid #aaa;cursor:pointer}.io-dialog footer button:disabled{opacity:.4;cursor:not-allowed}
@keyframes io-in{from{opacity:0;filter:blur(7px);transform:translateY(8px)}to{opacity:1;filter:blur(0);transform:none}}
@media(min-width:860px){.io-hero{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.io-art{border-top:0;border-left:1px solid var(--line);min-height:0}}
@media(prefers-reduced-motion:reduce){.io-band h1 em{animation:none}}
`;
