"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

/*
 * Data Confluence Hero
 * Many thin streams grow across a ground plane in true perspective and merge
 * tangentially into one trunk. The camera flies slowly forward and comes to
 * rest, workflow ID tags rise on the streams, then the headline arrives in
 * the sky. Close streams sit on a blurred layer and far ones fade, so three
 * flat canvases read as depth. Light pulses keep drifting toward the vanishing
 * point after the intro, so the hero never freezes.
 */

export interface ConfluenceTag {
  id: string;
  label: string;
  color?: string;
}

export interface DataConfluenceHeroProps {
  eyebrow?: string;
  titleLines?: [string, string];
  description?: string;
  primaryAction?: { label: string; href: string };
  secondaryAction?: { label: string; href: string };
  tags?: ConfluenceTag[];
  /** Streams that merge into the trunk. Clamped to 4–16. */
  tributaries?: number;
  /** Multiplier for how fast light pulses travel along the streams. */
  flowSpeed?: number;
  /** Blur in px applied to the streams closest to the camera. */
  depthBlur?: number;
  /** Glowing points scattered on the ground beside the streams. */
  groundPoints?: number;
  /** Strength of the soft glow around each stream, 0–2. */
  glow?: number;
  /** How far the camera flies forward during the intro, in world units. */
  cameraTravel?: number;
  showTags?: boolean;
  /** Colour of the trunk, pulses and vanishing point light. */
  accentColor?: string;
  className?: string;
}

// Scene constants, defined in a 1920 × 1080 reference frame.
const FRAME_W = 1920;
const FRAME_H = 1080;
const FOCAL = 1100;
const CAM_H = 220;
const HORIZON = FRAME_H * 0.39;
const NEAR_Z = 1000;
const FAR_Z = 2600;
const CLIP_Z = 140;
const STEP = 18;
const INTRO = 180;
const TITLE_AT = 104;
const POLE_H = 46;

// Tags are just text on the streams: workflows here, but they work as well
// for routes on a map, services in a stack or chapters in a story.
const DEFAULT_TAGS: ConfluenceTag[] = [
  { id: "WF-01", label: "sync leads" },
  { id: "WF-02", label: "parse invoices" },
  { id: "WF-03", label: "route tickets" },
  { id: "WF-04", label: "nightly backup" },
  { id: "WF-05", label: "enrich CRM" },
  { id: "WF-06", label: "send digest" },
];

// Faint dashed contour lines across the ground, like a survey map.
const CONTOURS = [1500, 2100, 2800, 3700, 4900, 6500, 8600, 11500];

// Dust specks floating above the ground: x, height, z.
const DUST = (() => {
  const r = rng(77);
  return Array.from({ length: 90 }, () => [(r() - 0.4) * 9000, r() * 900 - 60, 500 + r() * 9000]);
})();

// The trunk, in world units (x across, z away from the camera). Its last
// stretch keeps a fixed heading so the vanishing point sits in the right third.
const TRUNK: Pt[] = [
  { x: -520, z: -200 },
  { x: -420, z: 300 },
  { x: -180, z: 1100 },
  { x: 120, z: 2100 },
  { x: 420, z: 3300 },
  { x: 760, z: 4600 },
  { x: 1320, z: 5900 },
  { x: 1180, z: 7300 },
  { x: 1500, z: 8600 },
  { x: 1900, z: 9200 },
  { x: 2350, z: 10800 },
  { x: 2800, z: 12400 },
  { x: 3250, z: 14000 },
  { x: 3700, z: 15600 },
];

type Pt = { x: number; z: number };

type Stream = {
  xs: Float32Array;
  zs: Float32Array;
  cum: Float32Array;
  len: number;
  width: number;
  trunk: boolean;
  start: number;
  dur: number;
  spacing: number;
  phase: number;
  speed: number;
};

type Anchor = { x: number; z: number; appear: number; tag: ConfluenceTag };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const outCubic = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const mod = (a: number, n: number) => ((a % n) + n) % n;

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// cubic-bezier(x1, y1, x2, y2) easing, solved for x by Newton steps.
function bezierEase(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= (sx(t) - x) / d;
    }
    t = clamp(t, 0, 1);
    return ((ay * t + by) * t + cy) * t;
  };
}
const cameraEase = bezierEase(0.3, 0.3, 0.55, 1);

function catmull(points: Pt[], per = 30): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), z: f(p0.z, p1.z, p2.z, p3.z) });
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

function bezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 160): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    out.push({ x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, z: a * p0.z + b * p1.z + c * p2.z + d * p3.z });
  }
  return out;
}

// Equal arc-length samples, so every segment covers the same world distance.
function resample(dense: Pt[], step: number) {
  const pts: Pt[] = [dense[0]];
  let acc = 0;
  for (let i = 1; i < dense.length; i++) {
    let a = dense[i - 1];
    const b = dense[i];
    let seg = Math.hypot(b.x - a.x, b.z - a.z);
    while (acc + seg >= step) {
      const t = (step - acc) / seg;
      const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
      pts.push(p);
      a = p;
      seg = Math.hypot(b.x - a.x, b.z - a.z);
      acc = 0;
    }
    acc += seg;
  }
  const last = dense[dense.length - 1];
  if (Math.hypot(last.x - pts[pts.length - 1].x, last.z - pts[pts.length - 1].z) > step * 0.25) pts.push(last);
  const xs = new Float32Array(pts.length);
  const zs = new Float32Array(pts.length);
  const cum = new Float32Array(pts.length);
  pts.forEach((p, i) => {
    xs[i] = p.x;
    zs[i] = p.z;
    if (i > 0) cum[i] = cum[i - 1] + Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
  });
  return { xs, zs, cum, len: cum[cum.length - 1] };
}

function indexAtZ(s: Stream, z: number) {
  let lo = 0, hi = s.zs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (s.zs[mid] < z) lo = mid + 1;
    else hi = mid;
  }
  return clamp(lo, 1, s.zs.length - 2);
}

// Contour lines bend toward the trunk on both sides and run into it,
// arriving along its heading, so the ground reads as draining into one path.
function buildContours(trunk: Stream): Pt[][][] {
  const TILT = 0.06;
  const trunkAt = (z: number) => {
    const i = indexAtZ(trunk, z);
    const dx = trunk.xs[i + 1] - trunk.xs[i - 1];
    const dz = trunk.zs[i + 1] - trunk.zs[i - 1];
    const l = Math.hypot(dx, dz) || 1;
    return { x: trunk.xs[i], z: trunk.zs[i], dx: dx / l, dz: dz / l };
  };
  return CONTOURS.map((cz) => {
    // Where the straight contour would cross the trunk.
    let tx = trunkAt(cz).x;
    for (let k = 0; k < 3; k++) tx = trunkAt(cz + tx * TILT).x;
    const w = 100 + 0.12 * Math.max(cz - 950, 0);
    const rise = w * 1.1;
    const end = trunkAt(cz + tx * TILT + rise);
    const pieces: Pt[][] = [];
    for (const side of [-1, 1]) {
      const pts: Pt[] = [];
      const x0 = tx + side * w;
      const outer = side < 0 ? -7000 : 9000;
      for (let x = outer; side < 0 ? x < x0 : x > x0; x -= side * 250) pts.push({ x, z: cz + x * TILT });
      const p0 = { x: x0, z: cz + x0 * TILT };
      const c1 = { x: x0 - side * w * 0.55, z: p0.z - side * w * 0.55 * TILT };
      const c2 = { x: end.x - end.dx * rise * 0.8, z: end.z - end.dz * rise * 0.8 };
      for (let k = 0; k <= 16; k++) {
        const t = k / 16;
        const u = 1 - t;
        const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
        pts.push({ x: a * p0.x + b * c1.x + c * c2.x + d * end.x, z: a * p0.z + b * c1.z + c * c2.z + d * end.z });
      }
      pieces.push(pts);
    }
    return pieces;
  });
}

function buildStreams(count: number): Stream[] {
  const r = rng(20261201);
  const trunk: Stream = {
    ...resample(catmull(TRUNK), STEP),
    width: 9,
    trunk: true,
    start: 0,
    dur: 36,
    spacing: 1100,
    phase: 0,
    speed: 34,
  };
  const streams = [trunk];
  let t0 = 5;
  for (let i = 0; i < count; i++) {
    const close = i === 0;
    const u = clamp((i - 0.5 + (r() - 0.5) * 0.6) / Math.max(1, count - 1), 0, 1);
    const joinZ = close ? 1700 : 1500 + 8200 * Math.pow(u, 1.25);
    const side = close ? 1 : (i % 2 === 0 ? 1 : -1) * (r() < 0.18 ? -1 : 1);
    const L = close ? 1900 : 1100 + r() * 1500 + joinZ * 0.18;
    const ji = indexAtZ(trunk, joinZ);
    const J = { x: trunk.xs[ji], z: trunk.zs[ji] };
    let tx = trunk.xs[ji + 1] - trunk.xs[ji - 1];
    let tz = trunk.zs[ji + 1] - trunk.zs[ji - 1];
    const tl = Math.hypot(tx, tz);
    tx /= tl;
    tz /= tl;
    const sz = joinZ - L * (0.7 + r() * 0.25);
    const si = indexAtZ(trunk, sz);
    const sx = trunk.xs[si] + side * (close ? 640 : L * (0.55 + r() * 0.6));
    const p0 = { x: sx, z: sz };
    const p1 = { x: sx + side * L * 0.1 * (r() - 0.3), z: sz + L * 0.38 };
    const p2 = { x: J.x - tx * L * 0.42, z: J.z - tz * L * 0.42 };
    t0 += 3 + r() * 3;
    const spacing = 520 + r() * 700;
    streams.push({
      ...resample(bezier(p0, p1, p2, J), STEP),
      width: close ? 3.2 : 2.4 + r(),
      trunk: false,
      start: t0,
      dur: 26 + r() * 8,
      spacing,
      phase: r() * spacing,
      speed: 22 + r() * 14,
    });
  }
  return streams;
}

// Glowing nodes out on the contour lines, kept clear of the streams, plus a
// fine scatter of specks across the ground.
function buildGroundPoints(streams: Stream[], nodeCount: number) {
  const r = rng(4242);
  const clearOf = (x: number, z: number, gap: number) => {
    for (const st of streams) {
      for (let i = 0; i < st.xs.length; i += 3) {
        if (Math.abs(st.zs[i] - z) < gap && Math.abs(st.xs[i] - x) < gap) return false;
      }
    }
    return true;
  };
  const nodes: { x: number; z: number; appear: number; phase: number; size: number }[] = [];
  let guard = 0;
  while (nodes.length < nodeCount && guard++ < 2000) {
    const cz = CONTOURS[Math.floor(r() * (CONTOURS.length - 1))];
    // Spread across what the camera sees at its resting point.
    const x = 110 + (r() * 2 - 1) * Math.max(cz - 950, 400) * 0.95;
    const z = cz + x * 0.06;
    if (!clearOf(x, z, 220)) continue;
    if (nodes.some((n) => Math.abs(n.z - z) < 200 && Math.abs(n.x - x) < Math.max(cz - 950, 400) * 0.22)) continue;
    nodes.push({ x, z, appear: 16 + nodes.length * 2.5 + r() * 6, phase: r() * Math.PI * 2, size: 0.8 + r() * 0.5 });
  }
  const specks = Array.from({ length: 320 }, () => {
    const z = 700 + Math.pow(r(), 0.8) * 11000;
    return { x: 110 + (r() * 2 - 1) * Math.max(z - 950, 300) * 1.1, z, a: 0.3 + r() * 0.7 };
  });
  return { nodes, specks };
}

// Frame at which a stream's growing tip reaches arc length `at`.
function reachFrame(s: Stream, at: number) {
  const frac = clamp(at / s.len, 0, 1);
  return s.start + (1 - Math.cbrt(1 - frac)) * s.dur;
}

type Box = { x0: number; y0: number; x1: number; y1: number };
const hit = (a: Box, b: Box, m = 14) => a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m;

// Areas the headline and the bottom copy occupy, in the reference frame.
const NO_GO: Box[] = [
  { x0: 0, y0: 0, x1: 980, y1: HORIZON - 6 },
  { x0: 0, y0: FRAME_H - 300, x1: 820, y1: FRAME_H },
];

function tagBox(x: number, z: number, camX: number, camZ: number): Box | null {
  const zp = z - camZ;
  if (zp < 420) return null;
  const sc = clamp(1500 / zp, 1, 1.7);
  const gx = FRAME_W / 2 + (FOCAL * (x - camX)) / zp;
  const gy = HORIZON + (FOCAL * CAM_H) / zp;
  const top = gy - (POLE_H * FOCAL) / zp - 26 * sc - 34 * sc;
  return { x0: gx - 14 * sc, y0: top, x1: gx - 14 * sc + 250 * sc, y1: gy + 6 };
}

function placeTags(streams: Stream[], tags: ConfluenceTag[], camZ: number): Anchor[] {
  const appear = [44, 52, 61, 67, 79, 90, 96, 100];
  const targets = [1050, 1600, 2200, 2900, 3600, 4300, 5000, 5600];
  const camX = 110;
  const candidates: { s: Stream; i: number; zp: number; box: Box }[] = [];
  streams.forEach((st, si) => {
    if (si === 1) return; // the close-up stream mostly leaves the frame
    for (let i = 4; i < st.xs.length - 4; i += 4) {
      const box = tagBox(st.xs[i], st.zs[i], camX, camZ);
      if (!box) continue;
      if (box.x0 < 60 || box.x1 > FRAME_W - 40) continue;
      if (reachFrame(st, st.cum[i]) > 92) continue;
      if (NO_GO.some((b) => hit(b, box, 0))) continue;
      candidates.push({ s: st, i, zp: st.zs[i] - camZ, box });
    }
  });
  const chosen: typeof candidates = [];
  for (let k = 0; k < Math.min(tags.length, targets.length); k++) {
    let best: (typeof candidates)[number] | null = null;
    let bestScore = Infinity;
    for (const c of candidates) {
      if (chosen.some((o) => o.s === c.s && Math.abs(o.i - c.i) < 60)) continue;
      if (chosen.some((o) => hit(o.box, c.box))) continue;
      const score = Math.abs(c.zp - targets[k]);
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    if (!best || bestScore > 900) continue;
    chosen.push(best);
  }
  return chosen.map(({ s: st, i }, k) => ({
    x: st.xs[i],
    z: st.zs[i],
    appear: Math.max(appear[k], reachFrame(st, st.cum[i]) + 2),
    tag: tags[k],
  }));
}

// Resolve any CSS colour (oklch, var(), named) to RGB through a 1px canvas.
function toRgb(color: string, probe: CanvasRenderingContext2D): [number, number, number] {
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = (c: number[]) => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
const clearOf = (c: number[]) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, 0)`;

// `clear` is the trunk colour at zero alpha. Gradients fade to it rather than
// to transparent black, which would leave grey smudges on a light background.
type Palette = { bg: string; fg: string; line: string; trunk: string; pulse: string; glow: string; clear: string; dark: boolean };

export default function DataConfluenceHero({
  eyebrow = "AutomateFlows · workflow engine",
  titleLines = ["Every workflow", "flows into one."],
  description = "Hundreds of small automations, from lead syncs to nightly backups, routed through a single engine you can actually see.",
  primaryAction = { label: "Start building", href: "#start" },
  secondaryAction = { label: "See how it works", href: "#how" },
  tags = DEFAULT_TAGS,
  tributaries = 11,
  flowSpeed = 1,
  groundPoints = 28,
  depthBlur = 11,
  glow = 1,
  cameraTravel = 950,
  showTags = true,
  accentColor = "#c4f03a",
  className = "",
}: DataConfluenceHeroProps) {
  const rootRef = useRef<HTMLElement>(null);
  const farRef = useRef<HTMLCanvasElement>(null);
  const midRef = useRef<HTMLCanvasElement>(null);
  const nearRef = useRef<HTMLCanvasElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [blurScale, setBlurScale] = useState(1);

  const count = Math.round(clamp(tributaries, 4, 16));
  const streams = useMemo(() => buildStreams(count), [count]);
  const nodeCount = Math.round(clamp(groundPoints, 0, 40));
  const contours = useMemo(() => buildContours(streams[0]), [streams]);
  const ground = useMemo(() => buildGroundPoints(streams, nodeCount), [streams, nodeCount]);
  const anchors = useMemo(() => placeTags(streams, tags, cameraTravel), [streams, tags, cameraTravel]);

  // Live values the render loop reads without restarting.
  const live = useRef({ flowSpeed, glow, cameraTravel, showTags, accentColor });
  live.current = { flowSpeed, glow, cameraTravel, showTags, accentColor };

  useEffect(() => {
    const root = rootRef.current;
    const canvases = [farRef.current, midRef.current, nearRef.current];
    if (!root || canvases.some((c) => !c)) return;
    const [far, mid, near] = canvases.map((c) => c!.getContext("2d")!);
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const maxN = Math.max(...streams.map((st) => st.xs.length)) + 2;
    const bufX = new Float32Array(maxN);
    const bufY = new Float32Array(maxN);
    const bufZ = new Float32Array(maxN);
    const bufS = new Float32Array(maxN);
    const bufW = new Float32Array(maxN);
    const bufNX = new Float32Array(maxN);
    const bufNY = new Float32Array(maxN);

    let W = 0, H = 0, dpr = 1, scale = 1, offX = 0, offY = 0;
    let palette: Palette;
    let paletteKey = "";
    let capsuleW = 0;
    const monoFont = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
    let sansFont = "system-ui, sans-serif";

    const readPalette = () => {
      const cs = getComputedStyle(root);
      const key = `${cs.backgroundColor}|${cs.color}|${live.current.accentColor}`;
      if (key === paletteKey) return;
      paletteKey = key;
      sansFont = cs.fontFamily || sansFont;
      const bg = toRgb(cs.backgroundColor, probe);
      const fg = toRgb(cs.color, probe);
      const accentResolver = document.createElement("span");
      accentResolver.style.color = live.current.accentColor;
      accentResolver.style.position = "absolute";
      accentResolver.style.visibility = "hidden";
      accentResolver.style.pointerEvents = "none";
      root.appendChild(accentResolver);
      const resolvedAccent = getComputedStyle(accentResolver).color;
      accentResolver.remove();
      const accent = toRgb(resolvedAccent, probe);
      const dark = (0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2]) / 255 < 0.5;
      palette = {
        bg: css(bg),
        fg: css(fg),
        dark,
        line: css(dark ? mix(fg, accent, 0.25) : mix(fg, accent, 0.18)),
        trunk: css(dark ? accent : mix(accent, fg, 0.45)),
        pulse: css(dark ? mix(accent, [255, 255, 255], 0.35) : mix(accent, fg, 0.3)),
        glow: css(accent),
        clear: clearOf(dark ? accent : mix(accent, fg, 0.45)),
      };
    };

    const measure = () => {
      mid.font = `600 19px ${monoFont}`;
      const idW = Math.max(...anchors.map((a) => mid.measureText(a.tag.id).width), 0);
      mid.font = `500 19px ${sansFont}`;
      const labelW = Math.max(...anchors.map((a) => mid.measureText(a.tag.label).width), 0);
      capsuleW = 18 + 10 + 10 + idW + 12 + labelW + 16;
    };

    const resize = () => {
      const rect = root.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      scale = Math.max(W / FRAME_W, H / FRAME_H);
      // On narrow screens, shift the crop right so the trunk and the
      // vanishing point both stay in view.
      const aspect = W / Math.max(1, H);
      const focusX = FRAME_W / 2 + 120 * clamp((1.5 - aspect) / 1, 0, 1);
      offX = W / 2 - focusX * scale;
      offY = H * 0.39 - HORIZON * scale;
      for (const c of canvases) {
        c!.width = Math.round(W * dpr);
        c!.height = Math.round(H * dpr);
      }
      setBlurScale(scale);
    };

    const draw = (f: number) => {
      readPalette();
      const L = live.current;
      const camT = cameraEase(clamp(f / INTRO, 0, 1));
      const camZ = L.cameraTravel * camT;
      const camX = -140 + 250 * camT;
      const glowK = L.glow * (palette.dark ? 1 : 0.6);
      const flowF = Math.max(0, f) * L.flowSpeed;
      const FCH = FOCAL * CAM_H;

      for (const ctx of [far, mid, near]) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offX, dpr * offY);
        ctx.lineCap = "butt";
        ctx.globalCompositeOperation = palette.dark ? "lighter" : "source-over";
      }

      // Horizon haze and the light at the vanishing point.
      const vpx = FRAME_W / 2 + FOCAL * (450 / 1600);
      const haze = far.createLinearGradient(0, HORIZON - 70, 0, HORIZON + 120);
      haze.addColorStop(0, palette.clear);
      haze.addColorStop(0.4, palette.trunk);
      haze.addColorStop(1, palette.clear);
      far.globalAlpha = palette.dark ? 0.07 : 0.05;
      far.fillStyle = haze;
      far.fillRect(-FRAME_W, HORIZON - 70, FRAME_W * 3, 190);
      // Sky glow above the vanishing point, present from the start and
      // brightening through the intro.
      const sky = 0.55 + 0.45 * smooth(0, INTRO, f);
      far.save();
      far.translate(vpx, HORIZON);
      far.scale(2.1, 1);
      const halo = far.createRadialGradient(0, 0, 0, 0, 0, 420);
      halo.addColorStop(0, palette.trunk);
      halo.addColorStop(0.45, palette.trunk);
      halo.addColorStop(1, palette.clear);
      far.globalAlpha = (palette.dark ? 0.16 : 0.1) * sky * clamp(L.glow, 0, 2);
      far.fillStyle = halo;
      far.fillRect(-420, -420, 840, 420);
      far.restore();

      // Horizon line.
      const hz = far.createLinearGradient(-200, 0, FRAME_W + 200, 0);
      hz.addColorStop(0, palette.clear);
      hz.addColorStop(clamp(vpx / FRAME_W, 0.2, 0.8), palette.trunk);
      hz.addColorStop(1, palette.clear);
      far.globalAlpha = (palette.dark ? 0.35 : 0.3) * sky;
      far.fillStyle = hz;
      far.fillRect(-200, HORIZON - 0.75, FRAME_W + 400, 1.5);

      // Contour dashes. Each is a gently tilted line of constant depth.
      const contourA = smooth(4, 50, f);
      if (contourA > 0) {
        CONTOURS.forEach((cz, ci) => {
          const ctx = cz - camZ < FAR_Z ? mid : far;
          ctx.strokeStyle = palette.fg;
          ctx.beginPath();
          for (const piece of contours[ci]) {
            let started = false;
            for (const pt of piece) {
              const zp = pt.z - camZ;
              if (zp < CLIP_Z) {
                started = false;
                continue;
              }
              const sx = FRAME_W / 2 + (FOCAL * (pt.x - camX)) / zp;
              const sy = HORIZON + FCH / zp;
              if (started) ctx.lineTo(sx, sy);
              else ctx.moveTo(sx, sy);
              started = true;
            }
          }
          const zc = cz - camZ;
          ctx.globalAlpha = contourA * (palette.dark ? 0.16 : 0.14) * clamp(1 - (zc - 3000) / 9000, 0.25, 1);
          ctx.lineWidth = clamp(1.4 * (1500 / Math.max(zc, 300)), 0.5, 1.6);
          ctx.setLineDash([10, 9]);
          ctx.stroke();
          ctx.setLineDash([]);
        });
      }

      // Dust.
      far.fillStyle = palette.fg;
      for (const [dx, dy, dz] of DUST) {
        const zp = dz - camZ;
        if (zp < 300) continue;
        const sx = FRAME_W / 2 + (FOCAL * (dx - camX)) / zp;
        const sy = HORIZON + (FOCAL * (CAM_H - dy)) / zp;
        const twinkle = 0.6 + 0.4 * Math.sin(f / 22 + dx);
        far.globalAlpha = (palette.dark ? 0.35 : 0.25) * twinkle * clamp(2200 / zp, 0.2, 1);
        const r = clamp(1800 / zp, 0.8, 2.2);
        far.fillRect(sx - r / 2, sy - r / 2, r, r);
      }

      // Ground specks.
      const speckA = smooth(0, 40, f);
      for (const sp of ground.specks) {
        const zp = sp.z - camZ;
        if (zp < 260) continue;
        const ctx = zp < FAR_Z ? mid : far;
        const sx = FRAME_W / 2 + (FOCAL * (sp.x - camX)) / zp;
        const sy = HORIZON + FCH / zp;
        const r = clamp(1400 / zp, 0.7, 2);
        ctx.globalAlpha = speckA * sp.a * (palette.dark ? 0.45 : 0.3) * clamp(1 - (zp - 4000) / 9000, 0.3, 1);
        ctx.fillStyle = palette.fg;
        ctx.fillRect(sx - r / 2, sy - r / 2, r, r);
      }

      // Glowing nodes beside the streams.
      for (const nd of ground.nodes) {
        const zp = nd.z - camZ;
        if (zp < 300) continue;
        const on = smooth(nd.appear, nd.appear + 16, f);
        if (on <= 0) continue;
        const ctx = zp < NEAR_Z ? near : zp < FAR_Z ? mid : far;
        const sx = FRAME_W / 2 + (FOCAL * (nd.x - camX)) / zp;
        const sy = HORIZON + FCH / zp;
        const core = clamp((nd.size * 7000) / zp, 2.4, 8);
        const breathe = 0.75 + 0.25 * Math.sin(f / 26 + nd.phase);
        const halo = core * 5;
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, halo);
        g.addColorStop(0, palette.glow);
        g.addColorStop(0.3, palette.glow);
        g.addColorStop(1, palette.clear);
        const depthA = clamp(1 - (zp - 5000) / 8000, 0.35, 1);
        ctx.globalAlpha = on * breathe * depthA * (palette.dark ? 0.8 : 0.55) * clamp(L.glow, 0.3, 2);
        ctx.fillStyle = g;
        ctx.fillRect(sx - halo, sy - halo, halo * 2, halo * 2);
        ctx.globalAlpha = on * depthA * (palette.dark ? 0.95 : 0.85);
        ctx.fillStyle = palette.dark ? palette.pulse : palette.trunk;
        ctx.beginPath();
        ctx.arc(sx, sy, core / 2, 0, Math.PI * 2);
        ctx.fill();
      }

      const vpA = smooth(TITLE_AT, TITLE_AT + 40, f) * clamp(L.glow, 0, 2);
      if (vpA > 0) {
        const breathe = 0.9 + 0.1 * Math.sin(f / 30);
        const g = far.createRadialGradient(vpx, HORIZON, 0, vpx, HORIZON, 340);
        g.addColorStop(0, palette.pulse);
        g.addColorStop(0.12, palette.trunk);
        g.addColorStop(1, palette.clear);
        far.globalAlpha = 0.5 * vpA * breathe * (palette.dark ? 1 : 0.55);
        far.fillStyle = g;
        far.fillRect(vpx - 340, HORIZON - 340, 680, 680);
        const flare = far.createLinearGradient(vpx - 520, 0, vpx + 520, 0);
        flare.addColorStop(0, palette.clear);
        flare.addColorStop(0.5, palette.pulse);
        flare.addColorStop(1, palette.clear);
        far.globalAlpha = 0.6 * vpA * breathe;
        far.fillStyle = flare;
        far.fillRect(vpx - 520, HORIZON - 1, 1040, 2);
      }

      for (const st of streams) {
        const g = outCubic((f - st.start) / st.dur);
        if (g <= 0) continue;
        const visLen = g * st.len;
        const pulseOn = clamp((f - st.start - st.dur) / 20, 0, 1);
        const head = flowF * st.speed + st.phase;
        const base = st.trunk ? 1 : 0.62;
        const color = st.trunk ? palette.trunk : palette.line;
        const n = st.xs.length;

        // Project the visible part of the stream once, then draw it as a
        // ribbon of quads that share edges, so there are no seams or beads.
        let m = 0;
        for (let i = 0; i < n && st.cum[i] < visLen; i++) {
          bufS[m] = st.cum[i];
          bufZ[m] = st.zs[i] - camZ;
          bufX[m] = st.xs[i];
          m++;
        }
        if (m === 0) continue;
        if (visLen < st.len && m < n) {
          const i = m - 1;
          const t = (visLen - st.cum[i]) / (st.cum[i + 1] - st.cum[i]);
          bufS[m] = visLen;
          bufX[m] = st.xs[i] + (st.xs[i + 1] - st.xs[i]) * t;
          bufZ[m] = st.zs[i] + (st.zs[i + 1] - st.zs[i]) * t - camZ;
          m++;
        }
        for (let k = 0; k < m; k++) {
          const zp = bufZ[k];
          if (zp < CLIP_Z) continue;
          bufX[k] = FRAME_W / 2 + (FOCAL * (bufX[k] - camX)) / zp;
          bufY[k] = HORIZON + FCH / zp;
          bufW[k] = ((st.width * FOCAL) / zp / 2) * (1 + 0.3 * (1 - smooth(NEAR_Z - 160, NEAR_Z + 160, zp)));
        }
        for (let k = 0; k < m; k++) {
          if (bufZ[k] < CLIP_Z) continue;
          const pk = k > 0 && bufZ[k - 1] >= CLIP_Z ? k - 1 : k;
          const nk = k < m - 1 ? k + 1 : k;
          let dx = bufX[nk] - bufX[pk];
          let dy = bufY[nk] - bufY[pk];
          const dl = Math.hypot(dx, dy) || 1;
          dx /= dl;
          dy /= dl;
          bufNX[k] = -dy;
          bufNY[k] = dx;
        }
        const quad = (ctx: CanvasRenderingContext2D, k: number, mul: number, add: number) => {
          const ha = Math.max(bufW[k] * mul + add, 0.35);
          const hb = Math.max(bufW[k + 1] * mul + add, 0.35);
          ctx.beginPath();
          ctx.moveTo(bufX[k] + bufNX[k] * ha, bufY[k] + bufNY[k] * ha);
          ctx.lineTo(bufX[k + 1] + bufNX[k + 1] * hb, bufY[k + 1] + bufNY[k + 1] * hb);
          ctx.lineTo(bufX[k + 1] - bufNX[k + 1] * hb, bufY[k + 1] - bufNY[k + 1] * hb);
          ctx.lineTo(bufX[k] - bufNX[k] * ha, bufY[k] - bufNY[k] * ha);
          ctx.closePath();
          ctx.fill();
        };

        for (let k = 0; k < m - 1; k++) {
          const za = bufZ[k];
          const zb = bufZ[k + 1];
          if (za < CLIP_Z || zb < CLIP_Z) continue;
          const zm = (za + zb) / 2;
          const wNear = 1 - smooth(NEAR_Z - 160, NEAR_Z + 160, zm);
          const wFar = smooth(FAR_Z - 250, FAR_Z + 250, zm);
          const wMid = Math.max(0, 1 - wNear - wFar);
          const fade = clamp(1 - (zm - FAR_Z) / 7000, 0.06, 1);
          const a = base * fade;

          // Pulses: a bright head with a short tail, travelling toward the
          // confluence. Only in the mid and far range; close up they would
          // stretch into long steps.
          let pulse = 0;
          if (pulseOn > 0 && zm > 1300) {
            const dd = mod(head - bufS[k], st.spacing);
            const pw = st.trunk ? 240 : 170;
            if (dd < pw) pulse = (1 - dd / pw) ** 2 * pulseOn * smooth(1300, 2200, zm);
          }

          for (let li = 0; li < 3; li++) {
            const weight = li === 0 ? wNear : li === 1 ? wMid : wFar;
            if (weight < 0.01) continue;
            const ctx = li === 0 ? near : li === 1 ? mid : far;
            ctx.fillStyle = color;
            if (glowK > 0 && zm < 7000) {
              ctx.globalAlpha = a * weight * (st.trunk ? 0.2 : 0.12) * glowK;
              quad(ctx, k, st.trunk ? 3 : 3.4, 1);
            }
            ctx.globalAlpha = a * weight * (palette.dark ? 0.85 : 0.92);
            quad(ctx, k, 1, 0);
            if (pulse > 0.01) {
              ctx.globalAlpha = pulse * weight * (palette.dark ? 0.95 : 0.8);
              ctx.fillStyle = palette.pulse;
              quad(ctx, k, 1.2, 0.2);
            }
          }
        }
        const last = m - 1;
        const tip: [number, number, number] | null = bufZ[last] >= CLIP_Z ? [bufX[last], bufY[last], bufZ[last]] : null;

        // Bright growing tip.
        if (g < 1 && tip) {
          const [tx, ty, tz] = tip;
          const ctx = tz < NEAR_Z ? near : tz > FAR_Z ? far : mid;
          const rad = clamp((30 * FOCAL) / tz, 4, 70);
          const grad = ctx.createRadialGradient(tx, ty, 0, tx, ty, rad);
          grad.addColorStop(0, palette.pulse);
          grad.addColorStop(1, palette.clear);
          ctx.globalAlpha = palette.dark ? 0.9 : 0.6;
          ctx.fillStyle = grad;
          ctx.fillRect(tx - rad, ty - rad, rad * 2, rad * 2);
        }
      }

      if (!L.showTags) return;

      // Tags, far first so near ones sit on top.
      mid.globalCompositeOperation = "source-over";
      const visible = anchors
        .map((a) => ({ a, zp: a.z - camZ }))
        .filter(({ a, zp }) => zp > 420 && f >= a.appear)
        .sort((p, q) => q.zp - p.zp);
      for (const { a, zp } of visible) {
        const k = clamp((f - a.appear) / 14, 0, 1);
        const sc = clamp(1500 / zp, 1, 1.7);
        const gx = FRAME_W / 2 + (FOCAL * (a.x - camX)) / zp;
        const gy = HORIZON + FCH / zp;
        const pole = (POLE_H * outCubic(k) * FOCAL) / zp + 26 * sc * outCubic(k);
        const topY = gy - pole;
        const fade = clamp(1 - (zp - 3800) / 3000, 0.4, 1);
        const pin = 9 * sc;
        const capX = gx - 14 * sc;
        if (capX * scale + offX < 8 || (capX + capsuleW * sc) * scale + offX > W - 8) continue;

        mid.globalAlpha = fade;
        mid.fillStyle = a.tag.color ?? palette.pulse;
        mid.fillRect(gx - pin / 2, gy - pin / 2, pin, pin);

        mid.globalAlpha = 0.55 * fade;
        mid.strokeStyle = palette.fg;
        mid.lineWidth = 1.4 * sc;
        mid.beginPath();
        mid.moveTo(gx, gy - pin / 2);
        mid.lineTo(gx, topY);
        mid.stroke();

        const ca = smooth(0.35, 1, k) * fade;
        if (ca <= 0) continue;
        const h = 32 * sc;
        const w = capsuleW * sc;
        const x = gx - 14 * sc;
        const y = topY - h - 2 * sc + (1 - outCubic(k)) * 8 * sc;
        mid.globalAlpha = ca * (palette.dark ? 0.82 : 0.9);
        mid.fillStyle = palette.bg;
        mid.beginPath();
        mid.roundRect(x, y, w, h, h / 2);
        mid.fill();
        mid.globalAlpha = ca * 0.2;
        mid.strokeStyle = palette.fg;
        mid.lineWidth = 1 * sc;
        mid.stroke();

        mid.globalAlpha = ca;
        mid.fillStyle = a.tag.color ?? palette.pulse;
        mid.beginPath();
        mid.arc(x + 18 * sc, y + h / 2, 4.5 * sc, 0, Math.PI * 2);
        mid.fill();

        mid.textBaseline = "middle";
        mid.font = `600 ${19 * sc}px ${monoFont}`;
        mid.globalAlpha = ca * 0.6;
        mid.fillStyle = palette.fg;
        const idX = x + 32 * sc;
        mid.fillText(a.tag.id, idX, y + h / 2 + 0.5 * sc);
        const idW = mid.measureText(a.tag.id).width;
        mid.font = `500 ${19 * sc}px ${sansFont}`;
        mid.globalAlpha = ca;
        mid.fillText(a.tag.label, idX + idW + 12 * sc, y + h / 2 + 0.5 * sc);
      }
    };

    resize();
    readPalette();
    measure();

    let frame = 0;
    let raf = 0;
    let last = 0;
    let visible = true;
    const end = INTRO + 30;

    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 50) : 16;
      last = now;
      frame += (dt / 1000) * 30;
      draw(frame);
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (reduced || raf || !visible || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const revealTimer = window.setTimeout(() => setRevealed(true), reduced ? 0 : (TITLE_AT / 30) * 1000);
    if (reduced) draw(end);
    else start();

    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw(end);
    });
    ro.observe(root);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(root);
    const mo = new MutationObserver(() => {
      paletteKey = "";
      if (reduced) draw(end);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);

    return () => {
      stop();
      window.clearTimeout(revealTimer);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [streams, anchors, ground, contours]);

  const words = titleLines.map((line) => line.split(" "));
  let wordIndex = 0;
  const rise = (i: number, extra = 0): CSSProperties => ({
    transitionDelay: `${i * 70 + extra}ms`,
  });

  return (
    <section
      ref={rootRef}
      data-dch-root=""
      className={`relative isolate flex min-h-[560px] w-full overflow-hidden bg-background text-foreground ${className}`}
      style={
        {
          // Accent as text: full strength on dark, pulled toward the
          // foreground on light so it keeps its contrast.
          "--dch-ink": `color-mix(in srgb, ${accentColor} 55%, var(--color-foreground))`,
        } as CSSProperties
      }
    >
      <style>{`.dark [data-dch-root], [data-dch-root].dark { --dch-ink: ${accentColor} !important; }
@media (prefers-reduced-motion: reduce) {
  [data-dch-root] .dch-reveal {
    transition: none !important;
    transition-delay: 0ms !important;
    transform: none !important;
    opacity: 1 !important;
  }
}`}</style>
      <canvas
        ref={farRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ filter: `blur(${1.2 * blurScale}px)` }}
      />
      <canvas ref={midRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
      <canvas
        ref={nearRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ filter: `blur(${depthBlur * blurScale}px)` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(90% 60% at 0% 0%, color-mix(in srgb, var(--color-background) 80%, transparent) 0%, transparent 60%), radial-gradient(75% 60% at 0% 100%, color-mix(in srgb, var(--color-background) 96%, transparent) 0%, color-mix(in srgb, var(--color-background) 85%, transparent) 42%, transparent 78%)",
        }}
      />

      <div className="relative z-10 flex w-full flex-col justify-between gap-10 px-6 pt-[clamp(2rem,6.5vh,4.5rem)] pb-[clamp(2rem,6vh,4rem)] sm:px-10 lg:px-16">
        <div>
        <p
          className={`dch-reveal mb-5 font-mono text-xs font-semibold tracking-wide text-[color:var(--dch-ink)] transition-[opacity,transform] duration-700 ease-out ${
            revealed ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
          }`}
        >
          {eyebrow}
        </p>
        <h1 className="text-[clamp(2.4rem,5.4vw,5.75rem)] leading-[0.95] font-semibold tracking-[-0.035em] text-balance">
          {words.map((line, li) => (
            <span key={li} className={li === 1 ? "block text-[color:var(--dch-ink)]" : "block"}>
              {line.map((word, wi) => {
                const i = wordIndex++;
                return (
                  <span key={wi} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                    <span
                      className={`dch-reveal inline-block transition-[opacity,transform] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        revealed ? "translate-y-0 opacity-100" : "translate-y-[0.9em] opacity-0"
                      }`}
                      style={rise(i)}
                    >
                      {word}
                    </span>
                    {wi < line.length - 1 ? " " : null}
                  </span>
                );
              })}
            </span>
          ))}
        </h1>
        </div>
        <div>
        <p
          className={`dch-reveal max-w-[30rem] text-base leading-relaxed text-muted-foreground transition-[opacity,transform] duration-700 ease-out sm:text-lg ${
            revealed ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
          style={rise(wordIndex, 250)}
        >
          {description}
        </p>
        <div
          className={`dch-reveal mt-8 flex flex-wrap items-center gap-3 transition-[opacity,transform] duration-700 ease-out ${
            revealed ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
          style={rise(wordIndex, 380)}
          aria-hidden={!revealed}
          inert={!revealed}
        >
          <a
            href={primaryAction.href}
            className="inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            {primaryAction.label}
          </a>
          <a
            href={secondaryAction.href}
            className="inline-flex h-11 items-center rounded-full border border-border bg-background/60 px-6 text-sm font-medium backdrop-blur-sm transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            {secondaryAction.label}
          </a>
        </div>
        </div>
      </div>
    </section>
  );
}
