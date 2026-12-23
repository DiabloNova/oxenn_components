"use client";

import * as React from "react";

export type RGB = [number, number, number];
export type ViewMode = "2d" | "3d";
export type DayFilter = "all" | "weekdays" | "weekend";
export type PaletteName = "ocean" | "aurora" | "github" | "ember" | "grape" | "matrix" | "mono";
export type PaletteInput = PaletteName | string[] | { light: string[]; dark: string[] };
export type CircadianRingProps = CirculariumRingProps;

export interface CirculariumRingProps {
  /** Seven rows (Monday to Sunday), each containing 24 hourly focus-minute values from 0 to 60. */
  data?: number[][];
  /** Deterministic sample-data seed. */
  seed?: number;
  title?: React.ReactNode;
  hint?: React.ReactNode;
  palette?: PaletteInput;
  view?: ViewMode;
  defaultView?: ViewMode;
  onViewChange?: (view: ViewMode) => void;
  orbit?: boolean;
  showToggle?: boolean;
  showLegend?: boolean;
  legendLabels?: [string, string];
  showFilter?: boolean;
  showMetrics?: boolean;
  className?: string;
}

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export const WAVE = 0.42;
export const YAW_3D = Math.PI / 4;
export const ELEV_3D = (34 * Math.PI) / 180;
export const YAW_RANGE: [number, number] = [(8 * Math.PI) / 180, (82 * Math.PI) / 180];
export const ELEV_RANGE: [number, number] = [(18 * Math.PI) / 180, (62 * Math.PI) / 180];
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeInOutCubic = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const pad2 = (n: number) => String(n).padStart(2, "0");
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const mixRGB = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const luminance = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
const rgbString = (c: RGB) => `rgb(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])})`;
export const riseAt = (t: number, order: number) => easeOutCubic((t - order * 0.36) / (1 - WAVE));
export type Cam = { cs: number; sn: number; se: number; ce: number };
export const camera = (e: number, dYaw = 0, dElev = 0): Cam => {
  const yaw = Math.min(YAW_RANGE[1], Math.max(0, lerp(0, YAW_3D + dYaw, e)));
  const elev = lerp(Math.PI / 2, Math.min(ELEV_RANGE[1], Math.max(ELEV_RANGE[0], ELEV_3D + dElev)), e);
  return { cs: Math.cos(yaw), sn: Math.sin(yaw), se: Math.sin(elev), ce: Math.cos(elev) };
};
export const project = (c: Cam, x: number, y: number, z: number): [number, number] => [
  x * c.cs - y * c.sn,
  (x * c.sn + y * c.cs) * c.se - z * c.ce,
];
export const sector = (r0: number, r1: number, a0: number, a1: number, gap = 0.035) => {
  const p = a0 + gap;
  const q = a1 - gap;
  return [
    Math.cos(p) * r0, Math.sin(p) * r0, Math.cos(p) * r1, Math.sin(p) * r1,
    Math.cos(q) * r1, Math.sin(q) * r1, Math.cos(q) * r0, Math.sin(q) * r0,
  ];
};

export const PALETTES: Record<PaletteName, { light: string[]; dark: string[] }> = {
  ocean: { light: ["#b8e3f5", "#6ec3eb", "#2a8fd1", "#0b4f8a"], dark: ["#0c2d4a", "#12508a", "#2a88d8", "#7cc7ff"] },
  aurora: { light: ["#c5f6d6", "#6fe2a2", "#26bd70", "#08733f"], dark: ["#09331f", "#14633d", "#2cc77a", "#81f5ba"] },
  github: { light: ["#c6e48b", "#7bc96f", "#239a3b", "#196127"], dark: ["#0e4429", "#006d32", "#26a641", "#39d353"] },
  ember: { light: ["#fde2c4", "#fbad6e", "#f06b3a", "#b3261e"], dark: ["#4a1a10", "#8f2f16", "#e0572a", "#ffa46b"] },
  grape: { light: ["#e4d4fb", "#b794f4", "#805ad5", "#44337a"], dark: ["#2d1f4f", "#553c9a", "#8b5cf6", "#c4b5fd"] },
  matrix: { light: ["#b7e4b7", "#4fbf5a", "#0f8a2a", "#03521a"], dark: ["#003b00", "#008f11", "#00ff41", "#c8ffd4"] },
  mono: { light: ["#d4d4d4", "#a3a3a3", "#525252", "#171717"], dark: ["#333333", "#5c5c5c", "#a3a3a3", "#fafafa"] },
};

export const resolvePalette = (palette: PaletteInput = "ocean", dark = false) => {
  const fallback = PALETTES.ocean[dark ? "dark" : "light"];
  const selected = Array.isArray(palette)
    ? palette
    : typeof palette === "object"
      ? palette[dark ? "dark" : "light"]
      : PALETTES[palette]?.[dark ? "dark" : "light"] ?? fallback;
  return [0, 1, 2, 3].map((i) => selected[i] ?? selected[selected.length - 1] ?? fallback[i]);
};

const toRGB = (value: string, fallback: RGB): RGB => {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return fallback;
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return d[3] < 8 ? fallback : [d[0], d[1], d[2]];
};

type Cell = { points: number[]; height: number; level: number; day: number; hour: number; minutes: number };
const validData = (input?: number[][], seed = 3) => {
  const random = rng(seed);
  return DAYS.map((_, day) => Array.from({ length: 24 }, (_, hour) => {
    const supplied = input?.[day]?.[hour];
    if (typeof supplied === "number" && Number.isFinite(supplied)) return Math.max(0, Math.min(60, supplied));
    const weekday = day < 5;
    const bell = Math.exp(-((hour - 10.5) ** 2) / 5) + 0.8 * Math.exp(-((hour - 15.5) ** 2) / 6) + (weekday ? 0 : 0.5 * Math.exp(-((hour - 21) ** 2) / 6));
    return Math.max(0, Math.min(60, (weekday ? 50 : 26) * bell + random() * 9 - 3));
  }));
};

function GridIcon() {
  return <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1" fill="currentColor"/><rect x="9" y="1.5" width="5.5" height="5.5" rx="1" fill="currentColor"/><rect x="1.5" y="9" width="5.5" height="5.5" rx="1" fill="currentColor"/><rect x="9" y="9" width="5.5" height="5.5" rx="1" fill="currentColor"/></svg>;
}
function CubeIcon() {
  return <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="M8 1.2 14.2 4.6v6.8L8 14.8 1.8 11.4V4.6Z"/><path d="M1.8 4.6 8 8l6.2-3.4M8 8v6.8"/></svg>;
}

export function CirculariumRing({
  data, seed = 3, title = "Circadian focus ring",
  hint = "Rings are weekdays (Monday innermost) · sectors are hours, midnight at the top",
  palette = "ocean", view: controlledView, defaultView = "3d", onViewChange,
  orbit = true, showToggle = true, showLegend = true, legendLabels = ["Idle", "Deep focus"],
  showFilter = true, showMetrics = true, className = "",
}: CirculariumRingProps) {
  const [internalView, setInternalView] = React.useState<ViewMode>(defaultView);
  const view = controlledView ?? internalView;
  const setView = (next: ViewMode) => {
    if (controlledView === undefined) setInternalView(next);
    onViewChange?.(next);
  };
  const [filter, setFilter] = React.useState<DayFilter>("all");
  const [legendLevel, setLegendLevel] = React.useState(-1);
  const [announce, setAnnounce] = React.useState("");
  const [swatches, setSwatches] = React.useState<string[]>([]);
  const rootRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const engineRef = React.useRef<{ draw: () => void; setView: (next: ViewMode) => void } | null>(null);
  const legendRef = React.useRef(legendLevel);
  legendRef.current = legendLevel;
  const dataGrid = React.useMemo(() => validData(data, seed), [data, seed]);
  const totals = React.useMemo(() => {
    const days = dataGrid.map((row) => row.reduce((sum, value) => sum + Math.round(value), 0));
    const hours = Array.from({ length: 24 }, (_, hour) => dataGrid.reduce((sum, row) => sum + Math.round(row[hour]), 0));
    const total = days.reduce((sum, value) => sum + value, 0);
    const peak = hours.indexOf(Math.max(...hours));
    const best = days.indexOf(Math.max(...days));
    return { weeklyHours: (total / 60).toFixed(1), peakWindow: `${pad2(peak)}:00–${pad2((peak + 1) % 24)}:00`, bestDay: DAYS[best] };
  }, [dataGrid]);

  React.useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!root || !stage || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const darkMode = window.matchMedia("(prefers-color-scheme: dark)");
    let reduced = reduceMotion.matches;
    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let morph = 0;
    let targetMorph = 0;
    let yaw = 0;
    let elevation = 0;
    let yawTarget = 0;
    let elevationTarget = 0;
    let active = -1;
    let pinned = -1;
    let pointer: { id: number; x: number; y: number; yaw: number; elevation: number; moved: boolean } | null = null;
    let cells: Cell[] = [];
    let darkNow = darkMode.matches || document.documentElement.classList.contains("dark") || document.documentElement.getAttribute("data-theme") === "dark";
    const colorSet = () => {
      const styles = getComputedStyle(root);
      const bgColor = toRGB(styles.backgroundColor, darkNow ? [20, 20, 23] : [255, 255, 255]);
      const fgColor = toRGB(styles.color, darkNow ? [240, 240, 240] : [23, 23, 23]);
      const colors = [mixRGB(bgColor, fgColor, darkNow ? 0.12 : 0.08), ...resolvePalette(palette, darkNow).map((c) => toRGB(c, darkNow ? [120, 200, 255] : [40, 140, 220]))];
      setSwatches(colors.map(rgbString));
      return { bgColor, fgColor, colors };
    };
    let colors = colorSet();
    const makeCells = () => {
      cells = [];
      for (let day = 0; day < 7; day++) {
        const include = filter === "all" || (filter === "weekdays" && day < 5) || (filter === "weekend" && day >= 5);
        for (let hour = 0; hour < 24; hour++) {
          const minutes = Math.round(dataGrid[day][hour]);
          const start = -Math.PI / 2 + (hour / 24) * Math.PI * 2;
          cells.push({
            points: sector(3.2 + day * 1.05, 4.15 + day * 1.05, start, start + Math.PI / 12),
            height: include ? 0.25 + (minutes / 60) * 6 : 0.08,
            level: include ? (minutes / 60) * 4 : 0.15,
            day, hour, minutes,
          });
        }
      }
    };
    const projectPoint = (x: number, y: number, z: number, cam: Cam, scale: number, ox: number, oy: number): [number, number] => {
      const p = project(cam, x, y, z);
      return [ox + p[0] * scale, oy + p[1] * scale];
    };
    const render = () => {
      if (!width || !height) return;
      const cam = camera(morph, yaw, elevation);
      const pad = 18;
      const scale = Math.min((width - pad * 2) / 25, (height - pad * 2) / 22);
      const ox = width / 2;
      const oy = height / 2 + (morph > 0.5 ? 8 : 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const sorted = cells.map((cell, index) => ({ cell, index })).sort((a, b) => {
        const da = (a.cell.points[0] + a.cell.points[2] + a.cell.points[4] + a.cell.points[6]) * cam.sn + (a.cell.points[1] + a.cell.points[3] + a.cell.points[5] + a.cell.points[7]) * cam.cs;
        const db = (b.cell.points[0] + b.cell.points[2] + b.cell.points[4] + b.cell.points[6]) * cam.sn + (b.cell.points[1] + b.cell.points[3] + b.cell.points[5] + b.cell.points[7]) * cam.cs;
        return da - db;
      });
      const polygons = new Map<number, Array<[number, number]>>();
      for (const { cell, index } of sorted) {
        const z = cell.height * morph;
        const points = [0, 1, 2, 3].map((k) => projectPoint(cell.points[k * 2], cell.points[k * 2 + 1], z, cam, scale, ox, oy));
        polygons.set(index, points);
        const colorIndex = Math.max(0, Math.min(4, Math.round(cell.level)));
        let color = colors.colors[colorIndex];
        if (legendRef.current >= 0 && Math.round(cell.level) !== legendRef.current) color = mixRGB(color, colors.bgColor, 0.72);
        const shade = (v: number) => Math.max(0, Math.min(255, v));
        const path = (pts: Array<[number, number]>) => {
          ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.closePath();
        };
        if (morph > 0.05 && z > 0.3) {
          const base = [0, 1, 2, 3].map((k) => projectPoint(cell.points[k * 2], cell.points[k * 2 + 1], 0, cam, scale, ox, oy));
          for (let side = 0; side < 4; side++) {
            const next = (side + 1) % 4;
            const face = [base[side], base[next], points[next], points[side]];
            path(face);
            const factor = 0.68 + side * 0.035;
            ctx.fillStyle = rgbString([shade(color[0] * factor), shade(color[1] * factor), shade(color[2] * factor)]);
            ctx.fill();
          }
        }
        path(points);
        ctx.fillStyle = rgbString(color);
        ctx.fill();
        ctx.strokeStyle = active === index || pinned === index ? "rgba(255,255,255,.9)" : morph < 0.2 ? "rgba(127,127,127,.14)" : "rgba(127,127,127,.08)";
        ctx.lineWidth = active === index || pinned === index ? 1.7 : 0.6;
        ctx.stroke();
      }
      ctx.font = "500 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = rgbString(mixRGB(colors.bgColor, colors.fgColor, 0.58));
      [0, 6, 12, 18].forEach((hour) => {
        const angle = -Math.PI / 2 + ((hour + 0.5) / 24) * Math.PI * 2;
        const p = projectPoint(Math.cos(angle) * 12.4, Math.sin(angle) * 12.4, 0, cam, scale, ox, oy);
        ctx.fillText(`${pad2(hour)}:00`, p[0], p[1]);
      });
      return polygons;
    };
    const resize = () => {
      width = Math.round(stage.clientWidth);
      if (!width) return;
      const viewportLimit = Math.min(Math.round(window.innerHeight * 0.5), 380);
      height = Math.max(260, Math.min(Math.round(width * 0.62), viewportLimit));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      stage.style.height = `${height}px`;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      render();
    };
    const hitTest = (x: number, y: number) => {
      const cam = camera(morph, yaw, elevation);
      const pad = 18;
      const scale = Math.min((width - pad * 2) / 25, (height - pad * 2) / 22);
      const ox = width / 2;
      const oy = height / 2 + (morph > 0.5 ? 8 : 0);
      let best = -1;
      let distance = Infinity;
      cells.forEach((cell, index) => {
        const centerX = (cell.points[0] + cell.points[2] + cell.points[4] + cell.points[6]) / 4;
        const centerY = (cell.points[1] + cell.points[3] + cell.points[5] + cell.points[7]) / 4;
        const p = projectPoint(centerX, centerY, cell.height * morph, cam, scale, ox, oy);
        const d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
        if (d < distance) { distance = d; best = index; }
      });
      return distance < (scale * 1.2) ** 2 ? best : -1;
    };
    const tick = () => {
      raf = 0;
      const easing = reduced ? 1 : 0.16;
      morph += (targetMorph - morph) * easing;
      yaw += (yawTarget - yaw) * easing;
      elevation += (elevationTarget - elevation) * easing;
      if (Math.abs(targetMorph - morph) < 0.001) morph = targetMorph;
      if (Math.abs(yawTarget - yaw) < 0.001) yaw = yawTarget;
      if (Math.abs(elevationTarget - elevation) < 0.001) elevation = elevationTarget;
      render();
      if (morph !== targetMorph || yaw !== yawTarget || elevation !== elevationTarget) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const localPoint = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: yawTarget, elevation: elevationTarget, moved: false };
      if (orbit && targetMorph === 1) canvas.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (pointer && pointer.id === event.pointerId && orbit && targetMorph === 1) {
        const dx = event.clientX - pointer.x;
        const dy = event.clientY - pointer.y;
        if (pointer.moved || Math.hypot(dx, dy) > 4) {
          pointer.moved = true;
          yawTarget = Math.max(YAW_RANGE[0] - YAW_3D, Math.min(YAW_RANGE[1] - YAW_3D, pointer.yaw + dx * 0.006));
          if (event.pointerType === "mouse") elevationTarget = Math.max(ELEV_RANGE[0] - ELEV_3D, Math.min(ELEV_RANGE[1] - ELEV_3D, pointer.elevation + dy * 0.004));
          kick();
          return;
        }
      }
      if (event.pointerType === "mouse") {
        const point = localPoint(event);
        active = hitTest(point.x, point.y);
        render();
      }
    };
    const onUp = (event: PointerEvent) => {
      if (!pointer || pointer.id !== event.pointerId) return;
      const moved = pointer.moved;
      pointer = null;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      if (!moved) {
        const point = localPoint(event);
        const index = hitTest(point.x, point.y);
        pinned = index === pinned ? -1 : index;
        active = index;
        if (index >= 0) setAnnounce(`${DAYS[cells[index].day]} ${pad2(cells[index].hour)}:00, ${cells[index].minutes} minutes focused`);
        render();
      }
    };
    const onLeave = () => { if (!pointer) { active = -1; render(); } };
    const onDoubleClick = () => { yawTarget = 0; elevationTarget = 0; kick(); };
    const onKey = (event: KeyboardEvent) => {
      const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "Escape", "Enter", " "];
      if (!keys.includes(event.key)) return;
      event.preventDefault();
      if (event.key === "Escape") { pinned = -1; active = -1; render(); return; }
      let index = pinned >= 0 ? pinned : active >= 0 ? active : 0;
      if (event.key === "ArrowLeft") index--;
      if (event.key === "ArrowRight") index++;
      if (event.key === "ArrowUp") index -= 24;
      if (event.key === "ArrowDown") index += 24;
      if (event.key === "Home") index = 0;
      if (event.key === "End") index = cells.length - 1;
      index = Math.max(0, Math.min(cells.length - 1, index));
      pinned = index; active = index;
      const cell = cells[index];
      setAnnounce(`${DAYS[cell.day]} ${pad2(cell.hour)}:00, ${cell.minutes} minutes focused`);
      render();
    };
    const onTheme = () => {
      darkNow = darkMode.matches || document.documentElement.classList.contains("dark") || document.documentElement.getAttribute("data-theme") === "dark";
      colors = colorSet(); render();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
    const mutationObserver = new MutationObserver(onTheme);
    mutationObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    const onReduceMotion = () => { reduced = reduceMotion.matches; };
    reduceMotion.addEventListener("change", onReduceMotion);
    darkMode.addEventListener("change", onTheme);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("dblclick", onDoubleClick);
    canvas.addEventListener("keydown", onKey);
    makeCells();
    resize();
    engineRef.current = {
      draw: () => { makeCells(); onTheme(); render(); },
      setView: (next) => { targetMorph = next === "3d" ? 1 : 0; kick(); },
    };
    return () => {
      if (raf) cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      darkMode.removeEventListener("change", onTheme);
      reduceMotion.removeEventListener("change", onReduceMotion);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("dblclick", onDoubleClick);
      canvas.removeEventListener("keydown", onKey);
      engineRef.current = null;
    };
  }, [dataGrid, filter, palette, orbit]);

  React.useEffect(() => {
    const engine = engineRef.current;
    if (engine) engine.draw();
  }, [view, legendLevel, filter, palette]);
  React.useEffect(() => {
    engineRef.current?.setView(view);
  }, [view]);

  const is3d = view === "3d";
  const levels = ["Idle", "Light focus", "Moderate focus", "Deep focus", "Peak focus"];
  const filterOptions: Array<{ value: DayFilter; label: string }> = [
    { value: "all", label: "All" }, { value: "weekdays", label: "Mon–Fri" }, { value: "weekend", label: "Sat–Sun" },
  ];

  return (
    <section
      ref={rootRef}
      className={`circularium-ring group relative flex w-full flex-col rounded-2xl border p-4 font-sans shadow-sm transition-colors duration-200 sm:p-6 ${className}`}
      style={{
        background: "var(--color-card, var(--color-background, #fff))",
        color: "var(--color-card-foreground, var(--color-foreground, #171717))",
        borderColor: "var(--color-border, #e5e5e5)",
      }}
    >
      <header className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="space-y-1">
          <h3 className="m-0 text-base font-semibold tracking-tight sm:text-lg">{title}</h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">24-hour radial telemetry · 7 weekday rings</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showFilter && (
            <div role="group" aria-label="Filter days" className="inline-flex rounded-lg border border-neutral-200 bg-neutral-100/60 p-0.5 text-xs dark:border-neutral-800 dark:bg-neutral-900/60">
              {filterOptions.map((option) => (
                <button key={option.value} type="button" aria-pressed={filter === option.value} onClick={() => setFilter(option.value)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-200 ${filter === option.value ? "bg-white text-neutral-950 shadow-xs dark:bg-neutral-800 dark:text-neutral-100" : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200"}`}>
                  {option.label}
                </button>
              ))}
            </div>
          )}
          {showToggle && (
            <div role="group" aria-label="Chart perspective view" className="relative inline-flex rounded-lg border border-neutral-200 bg-neutral-100/60 p-0.5 dark:border-neutral-800 dark:bg-neutral-900/60">
              <span aria-hidden="true" className="absolute bottom-0.5 left-0.5 top-0.5 w-8 rounded-md bg-white shadow-xs transition-transform duration-300 dark:bg-neutral-800"
                style={{ transform: is3d ? "translateX(100%)" : "translateX(0)", transitionTimingFunction: "cubic-bezier(0.65, 0, 0.35, 1)" }} />
              {(["2d", "3d"] as const).map((mode) => (
                <button key={mode} type="button" aria-pressed={view === mode} aria-label={mode === "2d" ? "Flat radial heatmap" : "3D isometric ring"}
                  title={mode === "2d" ? "Flat radial heatmap" : "3D isometric ring"} onClick={() => setView(mode)}
                  className={`relative z-10 grid h-7 w-8 cursor-pointer place-items-center rounded-md border-0 bg-transparent p-0 transition-colors ${view === mode ? "text-neutral-950 dark:text-neutral-100" : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"}`}>
                  {mode === "2d" ? <GridIcon /> : <CubeIcon />}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {showMetrics && (
        <div className="mb-4 grid grid-cols-3 gap-2 sm:gap-3">
          <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-3 py-2.5 dark:border-neutral-800 dark:bg-neutral-900/50">
            <span className="block text-[10px] font-medium uppercase tracking-wide text-neutral-500">Weekly focus</span>
            <strong className="mt-1 block text-lg font-semibold tabular-nums">{totals.weeklyHours}<span className="ml-1 text-xs font-normal text-neutral-500">hrs</span></strong>
          </div>
          <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-3 py-2.5 dark:border-neutral-800 dark:bg-neutral-900/50">
            <span className="block text-[10px] font-medium uppercase tracking-wide text-neutral-500">Peak hour</span>
            <strong className="mt-1 block text-lg font-semibold tabular-nums">{totals.peakWindow}</strong>
          </div>
          <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-3 py-2.5 dark:border-neutral-800 dark:bg-neutral-900/50">
            <span className="block text-[10px] font-medium uppercase tracking-wide text-neutral-500">Best day</span>
            <strong className="mt-1 block text-lg font-semibold">{totals.bestDay}</strong>
          </div>
        </div>
      )}

      <div className="relative overflow-hidden rounded-xl border border-neutral-200/90 bg-neutral-50/40 dark:border-neutral-800/90 dark:bg-neutral-900/20">
        <div className="relative px-2 pt-2 sm:px-4 sm:pt-4">
          <div ref={stageRef} className="relative w-full overflow-hidden rounded-lg outline-offset-4 has-[:focus-visible]:outline-2"
            style={{ height: 290, outlineColor: "var(--color-ring, currentColor)" }}>
            <canvas ref={canvasRef} tabIndex={0} role="img"
              aria-label={`Circadian focus ring. Shown as a ${is3d ? "3D isometric scene" : "flat radial heatmap"}. Use arrow keys to explore hourly blocks.`}
              className="absolute left-0 top-0 block outline-none"
              style={{ maxWidth: "none", touchAction: is3d && orbit ? "pan-y" : "auto", cursor: is3d && orbit ? "grab" : "crosshair" }} />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-3 py-3 text-xs text-neutral-500 dark:text-neutral-400">
          <span className="min-w-0 truncate">{hint}</span>
          {showLegend && (
            <div className="flex items-center gap-1.5" onMouseLeave={() => setLegendLevel(-1)}>
              <span className="text-[11px]">{legendLabels[0]}</span>
              {swatches.map((color, index) => (
                <button key={index} type="button" aria-label={`Highlight ${levels[index].toLowerCase()}`} aria-pressed={legendLevel === index}
                  title={levels[index]} onMouseEnter={() => setLegendLevel(index)} onFocus={() => setLegendLevel(index)}
                  onBlur={() => setLegendLevel(-1)} onClick={() => setLegendLevel((current) => current === index ? -1 : index)}
                  className="h-3 w-3 cursor-pointer rounded-xs border-0 p-0 transition-transform hover:scale-125 focus-visible:outline-2 focus-visible:outline-offset-1"
                  style={{ background: color, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.15)" }} />
              ))}
              <span className="text-[11px]">{legendLabels[1]}</span>
            </div>
          )}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">{announce}</p>
    </section>
  );
}

export const CircadianRing = CirculariumRing;
export default CirculariumRing;
