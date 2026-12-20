"use client";

/**
 * Kestrel — Marketing Analytics Dashboard, a free piece by Code and Chill.
 * Full Kestrel app, every page: https://codeandchill.store/templates/kestrel?utm_source=21st&utm_medium=code
 */
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { AnimatePresence, MotionConfig, animate, motion, useReducedMotion } from "framer-motion";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  Clapperboard,
  Download,
  Ellipsis,
  FileChartColumn,
  Film,
  Image as ImageIcon,
  Layers,
  ListFilter,
  Lock,
  Megaphone,
  Monitor,
  Moon,
  Network,
  PanelLeft,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  StickyNote,
  Sun,
  Table2,
  Trash2,
  TrendingUp,
  TriangleAlert,
  Users,
  X,
  ZoomIn,
  type LucideIcon,
} from "lucide-react";

/* =========================================================================
   Kestrel: a marketing dashboard in one component.
   Realtime overview (KPI strip, Trends explorer, leads inbox, social rail),
   Paid ads (spend vs revenue, campaign ledger with budget meters) and Data
   sources (sync cards). Light and dark, accent from a prop.
   ========================================================================= */

type FullView = "seo" | "social" | "ga" | "gads" | "meta" | "platforms" | "reports";
type Page = "overview" | "paid" | "sources" | "settings" | FullView;
type Theme = "light" | "dark";
type ThemeMode = Theme | "system";
type Kind = "int" | "x" | "money" | "money2" | "pct";
type DeltaKind = "pct" | "x" | "pt" | "money";
type Quality = "good" | "review" | "neutral";
type Range = "1M" | "3M" | "6M" | "1Y";
type Preset = "today" | "7d" | "30d" | "90d";
type LeadTab = "quality" | "dod" | "sqr";
type CampStatus = "Active" | "Paused" | "Learning";
type SrcStatus = "connected" | "syncing" | "attention";

interface Kpi {
  key: string;
  label: string;
  value: number;
  kind: Kind;
  delta: number;
  deltaKind: DeltaKind;
  good: "up" | "down";
}
interface Series {
  key: string;
  name: string;
  color: string;
  values: number[];
}
interface Lead {
  id: string;
  at: Date;
  company: string;
  email: string;
  quality: Quality;
  country: string;
  services: string[];
  referrer: string;
  revenue: number;
  score: number;
  note: { at: Date | null; text: string } | null;
  assigned: string[];
}
interface Campaign {
  id: string;
  name: string;
  platform: "Google" | "Meta" | "LinkedIn";
  status: CampStatus;
  budget: number;
  spent: number;
  conv: number;
  roas: number;
}
interface Source {
  key: "ga" | "gads" | "meta" | "social";
  name: string;
  account: string;
  desc: string;
  status: SrcStatus;
  lastSync: string;
  rows: number;
}
interface Notice {
  id: string;
  text: string;
  when: string;
  unread: boolean;
  to: Page;
}
interface Toast {
  id: number;
  msg: string;
  undo?: () => void;
}

export interface KestrelDashboardProps {
  /** Brand colour: nav pill, first chart series, buttons. */
  accent?: string;
  /** Workspace shown in the top bar. */
  workspace?: string;
  /** Signed-in person, used for the avatar and greeting. */
  userName?: string;
  /** Nudge the live KPIs every few seconds. */
  live?: boolean;
  theme?: Theme;
  defaultPage?: Page;
  className?: string;
}

/* ------------------------------------------------------------- formatting */

const nf = new Intl.NumberFormat("en-US");
const cf = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const FMT: Record<Kind, (v: number) => string> = {
  int: (v) => nf.format(Math.round(v)),
  x: (v) => `${v.toFixed(1)}×`,
  money: (v) => `$${nf.format(Math.round(v))}`,
  money2: (v) => `$${v.toFixed(2)}`,
  pct: (v) => `${v.toFixed(1)}%`,
};
const sign = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "");
const fmtDelta = (v: number, k: DeltaKind) => {
  const a = Math.abs(v);
  if (k === "pct") return `${sign(v)}${a.toFixed(1)}%`;
  if (k === "x") return `${sign(v)}${a.toFixed(1)}×`;
  if (k === "pt") return `${sign(v)}${a.toFixed(1)} pt`;
  return `${sign(v)}$${a.toFixed(2)}`;
};
const pctSigned = (v: number) => `${sign(v)}${Math.abs(v).toFixed(1)}%`;
const shortDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const EASE = [0.22, 1, 0.36, 1] as const;
/** Critically damped: glides into place with no overshoot. */
const SMOOTH = { type: "spring", bounce: 0, duration: 0.45 } as const;

/* ------------------------------------------------------------------- data */

function mulberry(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function walk(n: number, o: { seed: number; start: number; vol: number; drift?: number; pull?: number; min?: number; max?: number }) {
  const r = mulberry(o.seed);
  const out: number[] = [];
  let v = o.start;
  for (let i = 0; i < n; i++) {
    v += (r() - 0.5) * 2 * o.vol + (o.drift ?? 0) - (v - o.start) * (o.pull ?? 0.02);
    v = Math.min(o.max ?? Infinity, Math.max(o.min ?? -Infinity, v));
    out.push(v);
  }
  return out;
}

const TODAY = new Date(2026, 9, 6, 15, 0);
const daysBack = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date(TODAY);
    d.setDate(TODAY.getDate() - (n - 1 - i));
    return d;
  });
const at = (daysAgo: number, h: number, m: number) => {
  const x = new Date(TODAY);
  x.setDate(x.getDate() - daysAgo);
  x.setHours(h, m, 0, 0);
  return x;
};

const KPIS: Kpi[] = [
  { key: "visitors", label: "Visitors", value: 12480, kind: "int", delta: 5.2, deltaKind: "pct", good: "up" },
  { key: "roi", label: "ROI", value: 3.4, kind: "x", delta: 0.3, deltaKind: "x", good: "up" },
  { key: "conversions", label: "Conversions", value: 612, kind: "int", delta: 9.1, deltaKind: "pct", good: "up" },
  { key: "spend", label: "Spend", value: 8840, kind: "money", delta: -2.0, deltaKind: "pct", good: "down" },
  { key: "ctr", label: "Click-through", value: 2.8, kind: "pct", delta: -0.2, deltaKind: "pt", good: "up" },
  { key: "cpa", label: "Cost per lead", value: 14.4, kind: "money2", delta: -1.1, deltaKind: "money", good: "down" },
];
const PAID_KPIS: Kpi[] = [
  { key: "spend", label: "Spend", value: 8840, kind: "money", delta: -2.0, deltaKind: "pct", good: "down" },
  { key: "rev", label: "Revenue", value: 30060, kind: "money", delta: 11.3, deltaKind: "pct", good: "up" },
  { key: "roas", label: "Return on ad spend", value: 3.4, kind: "x", delta: 0.3, deltaKind: "x", good: "up" },
  { key: "cpc", label: "Cost per click", value: 1.84, kind: "money2", delta: -0.12, deltaKind: "money", good: "down" },
];
const PRESETS: { key: Preset; label: string; f: number }[] = [
  { key: "today", label: "Today", f: 0.09 },
  { key: "7d", label: "Last 7 days", f: 0.31 },
  { key: "30d", label: "Last 30 days", f: 1 },
  { key: "90d", label: "Last 90 days", f: 2.7 },
];

const TREND_DATES = daysBack(365);
const TREND: Record<"visitors" | "roi" | "conversions", number[]> = {
  visitors: walk(365, { seed: 11, start: 0, vol: 1.6, drift: 0.015, pull: 0.03, min: -12, max: 14 }),
  roi: walk(365, { seed: 23, start: 0, vol: 1.1, drift: 0.01, pull: 0.03, min: -10, max: 12 }),
  conversions: walk(365, { seed: 37, start: 0, vol: 1.3, drift: 0.004, pull: 0.03, min: -11, max: 10 }),
};
const RANGES: { key: Range; label: string; days: number }[] = [
  { key: "1M", label: "1 month", days: 30 },
  { key: "3M", label: "3 months", days: 90 },
  { key: "6M", label: "6 months", days: 180 },
  { key: "1Y", label: "1 year", days: 365 },
];
const TREND_SERIES = [
  { key: "visitors" as const, name: "Visitors", color: "var(--ks-brand)" },
  { key: "roi" as const, name: "ROI", color: "var(--ks-s2)" },
  { key: "conversions" as const, name: "Conversions", color: "var(--ks-s3)" },
];

const TEAM = [
  { id: "t1", name: "Ines Okafor", role: "Account lead", hue: "#1d62de" },
  { id: "t2", name: "Tomas Berg", role: "Paid media", hue: "#d4932c" },
  { id: "t3", name: "Yuki Sato", role: "SEO", hue: "#d4486f" },
  { id: "t4", name: "Dev Patel", role: "Sales", hue: "#1f8a4c" },
];
const teamById = Object.fromEntries(TEAM.map((t) => [t.id, t]));
const initials = (n: string) =>
  n
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

const LEADS: Lead[] = [
  { id: "l1", at: at(0, 14, 12), company: "Helpdesk", email: "contact@helpdesk.com", quality: "review", country: "USA", services: ["UI/UX design", "Web dev"], referrer: "Google Ads · Summer sale", revenue: 1500, score: 85, note: { at: at(0, 14, 40), text: "Asked for a scoped quote by Friday." }, assigned: [] },
  { id: "l2", at: at(0, 8, 34), company: "Innovate.co", email: "s.chen@innovate.co", quality: "review", country: "Canada", services: ["Brand", "Motion"], referrer: "Organic · “motion studio”", revenue: 4200, score: 78, note: null, assigned: [] },
  { id: "l3", at: at(2, 17, 57), company: "Webmail", email: "maria.g@webmail.net", quality: "good", country: "Germany", services: ["Web dev"], referrer: "Meta Ads · Retargeting", revenue: 900, score: 64, note: { at: at(2, 18, 10), text: "Replied within the hour." }, assigned: ["t1"] },
  { id: "l4", at: at(2, 13, 40), company: "Startup.org", email: "john.doe@startup.org", quality: "good", country: "Australia", services: ["SEO"], referrer: "Direct", revenue: 2600, score: 71, note: null, assigned: [] },
  { id: "l5", at: at(3, 10, 22), company: "Designhub", email: "contact@designhub.io", quality: "review", country: "UK", services: ["UI/UX design", "Web dev"], referrer: "Google Ads · Summer sale", revenue: 1500, score: 82, note: { at: at(3, 15, 17), text: "Wants a walkthrough of the retainer options." }, assigned: [] },
  { id: "l6", at: at(3, 9, 1), company: "Proton", email: "a.kowalski@proton.me", quality: "neutral", country: "USA", services: ["Consulting"], referrer: "LinkedIn · Post", revenue: 600, score: 49, note: null, assigned: [] },
  { id: "l7", at: at(4, 20, 32), company: "Service.net", email: "assistance@service.net", quality: "review", country: "Japan", services: ["Web dev", "Hosting"], referrer: "Organic · “agency tokyo”", revenue: 3100, score: 80, note: null, assigned: [] },
  { id: "l8", at: at(4, 11, 54), company: "Braziltech", email: "info@braziltech.com.br", quality: "neutral", country: "Brazil", services: ["SEO", "Content"], referrer: "Referral · partner.io", revenue: 1200, score: 55, note: null, assigned: [] },
  { id: "l9", at: at(5, 16, 5), company: "Nord & Co", email: "hello@nordandco.se", quality: "good", country: "Sweden", services: ["Brand"], referrer: "Instagram · Bio link", revenue: 2200, score: 69, note: null, assigned: ["t2", "t3"] },
  { id: "l10", at: at(6, 12, 48), company: "Lumo", email: "team@lumo.fi", quality: "good", country: "Finland", services: ["Web dev"], referrer: "Direct", revenue: 1800, score: 74, note: null, assigned: [] },
];
const QUALITY: Record<Quality, { label: string; cls: string }> = {
  good: { label: "Good", cls: "ks-badge--good" },
  review: { label: "Needs review", cls: "ks-badge--bad" },
  neutral: { label: "Neutral", cls: "ks-badge--warn" },
};
const LEADS_PER_DAY = walk(28, { seed: 5, start: 18, vol: 4, pull: 0.08, min: 6, max: 34 }).map(Math.round);
const QUERIES = [
  { q: "motion design agency", match: "Phrase", imp: 8420, clicks: 412, ctr: 4.9, conv: 18, cpc: 2.1 },
  { q: "web design studio", match: "Broad", imp: 12800, clicks: 388, ctr: 3.0, conv: 11, cpc: 2.8 },
  { q: "ui ux design company", match: "Exact", imp: 6210, clicks: 301, ctr: 4.8, conv: 14, cpc: 3.4 },
  { q: "brand identity design", match: "Phrase", imp: 4320, clicks: 142, ctr: 3.3, conv: 4, cpc: 1.9 },
  { q: "animation studio", match: "Exact", imp: 2910, clicks: 171, ctr: 5.9, conv: 9, cpc: 1.6 },
  { q: "landing page designer", match: "Phrase", imp: 3780, clicks: 206, ctr: 5.4, conv: 12, cpc: 2.3 },
];
const IG = { followers: 48210, followersDelta: 124, interactions: 1356, interactionsDelta: 7, goal: 2000, likes: 697, comments: 22, saves: 566, shares: 71 };
const XC = { followers: 12015, followersDelta: 7, days: ["27", "28", "29", "30", "1", "2", "3"], bars: [52, 24, 48, 36, 78, 22, 30], impressions: 933, impressionsDelta: -5.7, rate: 15.8, rateDelta: 8.2, engagement: 148, engagementDelta: 2.2 };

const WEEKS = Array.from({ length: 14 }, (_, i) => `W${27 + i}`);
const SPEND = [1500, 1650, 1600, 1750, 1700, 1800, 2100, 1950, 2300, 2200, 2050, 2400, 2250, 2100];
const REVENUE = [4100, 4600, 4400, 5000, 4800, 5200, 6400, 6100, 7900, 7300, 6800, 8600, 8100, 7600];
const CAMPAIGNS: Campaign[] = [
  { id: "c1", name: "Summer sale · Search", platform: "Google", status: "Active", budget: 3000, spent: 2480, conv: 61, roas: 4.1 },
  { id: "c2", name: "Retargeting · Reels", platform: "Meta", status: "Active", budget: 1800, spent: 1210, conv: 38, roas: 3.6 },
  { id: "c3", name: "Brand · Display", platform: "Google", status: "Paused", budget: 1200, spent: 1190, conv: 9, roas: 1.2 },
  { id: "c4", name: "Founders · LinkedIn", platform: "LinkedIn", status: "Active", budget: 1500, spent: 820, conv: 14, roas: 2.9 },
  { id: "c5", name: "Autumn drop · Shopping", platform: "Google", status: "Learning", budget: 2200, spent: 640, conv: 17, roas: 3.2 },
];
const SPLIT = [
  { name: "Google", value: 4620, color: "var(--ks-brand)" },
  { name: "Meta", value: 2890, color: "var(--ks-s2)" },
  { name: "Other", value: 1330, color: "var(--ks-other)" },
];
const CREATIVES: { name: string; kind: string; ctr: number; icon: LucideIcon; tint: string }[] = [
  { name: "Wool throw", kind: "Reel", ctr: 5.1, icon: Film, tint: "var(--ks-s3)" },
  { name: "Lounge chair", kind: "Carousel", ctr: 3.8, icon: ImageIcon, tint: "var(--ks-brand)" },
  { name: "Coastal road", kind: "Video", ctr: 2.4, icon: Clapperboard, tint: "var(--ks-s2)" },
  { name: "Soap bar", kind: "Static", ctr: 1.9, icon: ImageIcon, tint: "var(--ks-other)" },
];
const SOURCES: Source[] = [
  { key: "ga", name: "Google Analytics", account: "kestrel.studio · GA4", desc: "Sessions, users, channels and conversions.", status: "connected", lastSync: "4 min ago", rows: 184200 },
  { key: "gads", name: "Google Ads", account: "812-442-1180", desc: "Campaigns, search terms and quality scores.", status: "connected", lastSync: "12 min ago", rows: 42100 },
  { key: "meta", name: "Meta Ads", account: "Kestrel Studio · act_2291", desc: "Ad sets, placements and audiences. The access token expires in 3 days.", status: "attention", lastSync: "3 h ago", rows: 27900 },
  { key: "social", name: "Social platforms", account: "4 profiles", desc: "Instagram, X, LinkedIn and TikTok profiles.", status: "syncing", lastSync: "syncing…", rows: 9600 },
];
const MORE_SOURCES = [
  { name: "Shopify", desc: "Orders and revenue attribution." },
  { name: "HubSpot", desc: "Deals, contacts and pipeline." },
  { name: "Mailchimp", desc: "Campaign opens and clicks." },
];
const NOTICES: Notice[] = [
  { id: "n1", text: "New lead from Innovate.co, score 78", when: "8:34", unread: true, to: "overview" },
  { id: "n2", text: "Summer sale · Search used 83% of its budget", when: "Yesterday", unread: true, to: "paid" },
  { id: "n3", text: "Meta Ads token expires in 3 days", when: "Yesterday", unread: true, to: "sources" },
  { id: "n4", text: "Weekly performance digest is ready", when: "Mon", unread: false, to: "overview" },
];

interface NavItem {
  key: Page;
  label: string;
  short: string;
  icon: LucideIcon;
  /** A page that lives only in the full template. */
  full?: boolean;
  /** Sits inside the Data sources group, like the template's sub-list. */
  sub?: boolean;
}

/** Same order, labels and nesting as the template's sidebar. */
const NAV: NavItem[] = [
  { key: "overview", label: "Realtime overview", short: "Overview", icon: TrendingUp },
  { key: "seo", label: "SEO", short: "SEO", icon: ZoomIn, full: true },
  { key: "paid", label: "Paid ads", short: "Paid ads", icon: Megaphone },
  { key: "social", label: "Social media", short: "Social", icon: Network, full: true },
  { key: "sources", label: "Data sources", short: "Sources", icon: Layers },
  { key: "ga", label: "Google Analytics", short: "Analytics", icon: Layers, full: true, sub: true },
  { key: "gads", label: "Google Ads", short: "Google Ads", icon: Layers, full: true, sub: true },
  { key: "meta", label: "Meta Ads", short: "Meta Ads", icon: Layers, full: true, sub: true },
  { key: "platforms", label: "Social platforms", short: "Platforms", icon: Layers, full: true, sub: true },
  { key: "reports", label: "Reports", short: "Reports", icon: FileChartColumn, full: true },
  { key: "settings", label: "Settings", short: "Settings", icon: Settings },
];
const isFull = (p: Page): p is FullView => NAV.some((n) => n.key === p && n.full);
const isSub = (p: Page) => NAV.some((n) => n.key === p && n.sub);
/* the phone bar holds the three demo views; the rest (Settings included) sit behind More */
const PHONE_MAIN = NAV.filter((n) => !n.full && n.key !== "settings");
const PHONE_MORE = NAV.filter((n) => n.full || n.key === "settings");

/** What each full-template page holds, taken from the template's own pages. */
const FULL: Record<FullView, { title: string; sub: string; crumb?: string; points: string[] }> = {
  seo: {
    title: "SEO",
    sub: "Organic visibility: traffic, rankings and page health.",
    points: [
      "KPI strip for organic sessions, average position, indexed pages and referring domains, with a date range",
      "Organic sessions chart for the last 90 days, with a table view",
      "Rankings table with position, change, volume, landing page and a 12-week sparkline, sortable three ways",
      "Core Web Vitals rings, top landing pages and a domain authority score with a site audit",
    ],
  },
  social: {
    title: "Social media",
    sub: "Four profiles, one audience. Growth, timing and the funnel behind a follow.",
    points: [
      "Instagram, X, LinkedIn and TikTok cards with followers, 30-day change and a sparkline",
      "Follower growth indexed to 100, with series toggles and a table view",
      "Best-time-to-post heatmap by weekday and two-hour slot",
      "Reach-to-follow funnel with the conversion rate between each step",
    ],
  },
  ga: {
    title: "Google Analytics",
    crumb: "Data sources",
    sub: "GA4 property kestrel.studio · synced 4 minutes ago.",
    points: [
      "KPI strip for users, sessions, engagement rate and average session length",
      "Weekly sessions by channel (organic, paid, direct) as stacked bars",
      "Live users by country that refresh every few seconds",
      "Device split across desktop, mobile and tablet",
    ],
  },
  gads: {
    title: "Google Ads",
    crumb: "Data sources",
    sub: "Account 812-442-1180 · synced 12 minutes ago.",
    points: [
      "Daily average cost per click over the last 60 days",
      "Keyword count for each quality score from 1 to 10",
      "Search terms table with clicks, cost and conversions",
      "Exclude a wasteful term as a negative keyword, with undo",
    ],
  },
  meta: {
    title: "Meta Ads",
    crumb: "Data sources",
    sub: "Ad account act_2291 · token expires in 3 days.",
    points: [
      "Token-expiry banner with a one-click renew access action",
      "Ad sets table with status, reach, frequency, CPM and results",
      "Daily reach chart for the last 30 days",
      "Placement split (Feed, Reels, Stories) and audience age bands",
    ],
  },
  platforms: {
    title: "Social platforms",
    crumb: "Data sources",
    sub: "The profiles Kestrel reads. Each one is a separate login you can revoke.",
    points: [
      "One card per profile: Instagram, X, LinkedIn and TikTok, with its handle",
      "A switch to connect or disconnect each login",
      "Permission tags showing what each login can read",
      "Access token lifetime with a days-left meter",
    ],
  },
  reports: {
    title: "Reports",
    sub: "Send the numbers to people who do not open dashboards.",
    points: [
      "Report builder: pick sections, period, format (PDF, CSV, Slides) and a recipient",
      "Generate with a progress bar, and the file lands in recent exports",
      "Scheduled reports with cadence, next send, recipients and an on/off switch",
      "Recent exports with file type, date and size",
    ],
  },
};

/* ------------------------------------------------------------------ style */

const STYLE = `@layer components{
.ks-root{
  --ks-page:#eaeef3;--ks-panel:#f2f5f8;--ks-card:#fbfcfd;--ks-well:#eef2f6;--ks-well2:#e5eaf1;
  --ks-hair:#e0e5ec;--ks-hair2:#cdd4de;--ks-ink:#101827;--ks-muted:#566377;--ks-faint:#677388;
  --ks-brand:var(--ks-accent);--ks-brand-ink:color-mix(in oklab,var(--ks-accent) 76%,#000);--ks-on-brand:#fff;
  --ks-s2:#d4932c;--ks-s3:#d4486f;--ks-other:#97a2b4;
  --ks-good:#1f8a4c;--ks-good-bg:#e2f3e8;--ks-warn:#b56f0b;--ks-warn-bg:#fbefd9;
  --ks-bad:#c9372c;--ks-bad-bg:#fbe6e3;--ks-info:#6a45d4;--ks-info-bg:#ece7fb;
  --ks-shadow:0 1px 2px rgba(16,24,39,.04),0 12px 32px -16px rgba(16,24,39,.14);
  --ks-shadow-lg:0 2px 4px rgba(16,24,39,.05),0 24px 60px -20px rgba(16,24,39,.25);
  --background:var(--ks-page);--foreground:var(--ks-ink);--card:var(--ks-card);--card-foreground:var(--ks-ink);
  --muted:var(--ks-well);--muted-foreground:var(--ks-muted);--border:var(--ks-hair);--ring:var(--ks-brand);
  color-scheme:light;font-family:"Geist",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
  font-size:15px;line-height:1.5;-webkit-font-smoothing:antialiased;
}
.ks-root.ks-dark{
  --ks-page:#0b1017;--ks-panel:#10161f;--ks-card:#151c27;--ks-well:#1b2331;--ks-well2:#232c3c;
  --ks-hair:#252f40;--ks-hair2:#334057;--ks-ink:#edf1f7;--ks-muted:#a0abbd;--ks-faint:#8590a3;
  --ks-brand:color-mix(in oklab,var(--ks-accent) 84%,#fff);--ks-brand-ink:color-mix(in oklab,var(--ks-accent) 42%,#fff);
  --ks-s2:#c4861f;--ks-s3:#e66d8f;--ks-other:#5a667c;
  --ks-good:#3fb66d;--ks-good-bg:rgba(63,182,109,.14);--ks-warn:#e0a040;--ks-warn-bg:rgba(224,160,64,.14);
  --ks-bad:#ef6b61;--ks-bad-bg:rgba(239,107,97,.14);--ks-info:#a08cf2;--ks-info-bg:rgba(160,140,242,.14);
  --ks-shadow:0 1px 2px rgba(0,0,0,.3),0 12px 32px -16px rgba(0,0,0,.6);
  --ks-shadow-lg:0 2px 4px rgba(0,0,0,.4),0 24px 60px -20px rgba(0,0,0,.8);
  color-scheme:dark;
}
.ks-root{--ks-soft:color-mix(in oklab,var(--ks-brand) 12%,var(--ks-card));--ks-soft2:color-mix(in oklab,var(--ks-brand) 22%,var(--ks-card))}
.ks-root *{box-sizing:border-box}
.ks-root :focus-visible{outline:none;box-shadow:0 0 0 2px var(--ks-card),0 0 0 4px var(--ks-brand)}
.ks-root button{font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
.ks-num{font-variant-numeric:tabular-nums}
.ks-card{position:relative;min-width:0;background:var(--ks-card);border-radius:var(--ks-r,22px);padding:var(--ks-pad,20px);transition:padding .4s cubic-bezier(.22,1,.36,1),border-radius .4s cubic-bezier(.22,1,.36,1);box-shadow:var(--ks-shadow);border:1px solid transparent}
.ks-dark .ks-card{border-color:var(--ks-hair)}
.ks-title{font-size:1.125rem;font-weight:600;letter-spacing:-.01em}
.ks-pill{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px;border:1px solid var(--ks-hair);border-radius:999px;background:var(--ks-card);color:var(--ks-muted);font-size:13px;font-weight:500;white-space:nowrap;transition:color .18s,border-color .18s,background .18s,transform .3s cubic-bezier(.22,1,.36,1)}
.ks-pill:hover{color:var(--ks-ink);border-color:var(--ks-hair2)}
.ks-pill:active{transform:scale(.96)}
.ks-pill[aria-pressed="true"]{background:var(--ks-soft);color:var(--ks-brand-ink);border-color:transparent}
.ks-pill[aria-expanded="true"] .ks-chev{transform:rotate(180deg)}
.ks-chev{transition:transform .32s cubic-bezier(.22,1,.36,1)}
.ks-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:38px;padding:0 16px;border:1px solid transparent;border-radius:999px;font-size:14px;font-weight:500;white-space:nowrap;transition:transform .3s cubic-bezier(.22,1,.36,1),background .18s,color .18s,border-color .18s}
.ks-btn:active{transform:scale(.97)}
.ks-btn:disabled{opacity:.6;cursor:default}
.ks-btn--primary{background:var(--ks-brand);color:var(--ks-on-brand);box-shadow:0 8px 20px -10px color-mix(in oklab,var(--ks-brand) 80%,transparent)}
.ks-btn--primary:hover{background:color-mix(in oklab,var(--ks-brand) 88%,var(--ks-ink))}
.ks-btn--soft{background:var(--ks-soft);color:var(--ks-brand-ink)}
.ks-btn--soft:hover{background:var(--ks-soft2)}
.ks-btn--ghost{background:transparent;border-color:var(--ks-hair2);color:var(--ks-ink)}
.ks-btn--ghost:hover{background:var(--ks-well)}
.ks-btn--sm{height:32px;padding:0 12px;font-size:13px}
.ks-icon{display:grid;place-items:center;width:36px;height:36px;border-radius:9px;color:var(--ks-muted);transition:background .18s,color .18s,transform .3s cubic-bezier(.22,1,.36,1)}
.ks-icon:hover{background:var(--ks-well);color:var(--ks-ink)}
.ks-icon:active{transform:scale(.94)}
.ks-badge{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:6px;font-size:12px;font-weight:600;white-space:nowrap}
.ks-badge--good{background:var(--ks-good-bg);color:var(--ks-good)}
.ks-badge--bad{background:var(--ks-bad-bg);color:var(--ks-bad)}
.ks-badge--warn{background:var(--ks-warn-bg);color:var(--ks-warn)}
.ks-tag{display:inline-flex;align-items:center;height:24px;padding:0 9px;border-radius:6px;background:var(--ks-info-bg);color:var(--ks-info);font-size:13px;font-weight:500;white-space:nowrap}
.ks-tag--quiet{background:var(--ks-well);color:var(--ks-muted)}
.ks-ai{display:inline-grid;place-items:center;height:16px;padding:0 4px;margin-left:4px;border:1px solid var(--ks-hair2);border-radius:4px;font-size:10px;font-weight:600;letter-spacing:.04em;color:var(--ks-faint);vertical-align:1px}
.ks-live{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--ks-good);letter-spacing:.02em}
.ks-live i{position:relative;width:7px;height:7px;border-radius:50%;background:var(--ks-good)}
.ks-live i::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:1.5px solid var(--ks-good);animation:ks-pulse 1.8s ease-out infinite}
@keyframes ks-pulse{0%{transform:scale(.5);opacity:.9}100%{transform:scale(1.6);opacity:0}}
.ks-dot{width:8px;height:8px;border-radius:50%;flex:none}
.ks-status{display:inline-flex;align-items:center;gap:7px;font-size:14px;font-weight:500;white-space:nowrap}
.ks-status--good{color:var(--ks-good)}.ks-status--good .ks-dot{background:var(--ks-good);box-shadow:0 0 0 3px var(--ks-good-bg)}
.ks-status--info{color:var(--ks-info)}.ks-status--info .ks-dot{background:var(--ks-info);box-shadow:0 0 0 3px var(--ks-info-bg);animation:ks-blink 1.6s ease-in-out infinite}
.ks-status--warn{color:var(--ks-warn)}.ks-status--warn .ks-dot{background:var(--ks-warn);box-shadow:0 0 0 3px var(--ks-warn-bg)}
.ks-status--off{color:var(--ks-muted)}.ks-status--off .ks-dot{background:var(--ks-faint)}
@keyframes ks-blink{50%{opacity:.35}}
.ks-delta{display:inline-flex;align-items:center;gap:1px;font-size:13px;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}
.ks-delta--good{color:var(--ks-good)}.ks-delta--bad{color:var(--ks-bad)}
.ks-well{background:var(--ks-well);border-radius:14px}
.ks-legend{display:inline-flex;align-items:center;height:26px;padding:0 6px;border-radius:6px;color:var(--ks-muted);font-size:14px;transition:color .18s,background .18s}
.ks-legend:hover{color:var(--ks-ink);background:var(--ks-well)}
.ks-legend i{display:inline-block;width:10px;height:10px;margin-right:7px;border-radius:50%;border:2px solid var(--c);background:var(--c);transition:background .18s,transform .32s cubic-bezier(.22,1,.36,1)}
.ks-legend[aria-pressed="false"]{color:var(--ks-faint)}
.ks-legend[aria-pressed="false"] i{background:transparent;transform:scale(.8)}
.ks-axis{fill:var(--ks-faint);font-size:12px;font-variant-numeric:tabular-nums}
.ks-chart:focus-visible{box-shadow:none}
.ks-chart:focus-visible .ks-plot{border-radius:9px;box-shadow:0 0 0 2px var(--ks-card),0 0 0 4px var(--ks-brand)}
.ks-tip{position:absolute;left:0;top:0;z-index:5;min-width:140px;padding:9px 12px;border-radius:10px;background:var(--ks-card);border:1px solid var(--ks-hair);box-shadow:var(--ks-shadow-lg);pointer-events:none;font-size:13px}
.ks-menu{position:absolute;z-index:40;min-width:200px;padding:6px;border-radius:14px;background:var(--ks-card);border:1px solid var(--ks-hair);box-shadow:var(--ks-shadow-lg)}
.ks-menu__item{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border-radius:9px;text-align:left;font-size:14px;font-weight:500;color:var(--ks-ink);transition:background .18s}
.ks-menu__item:hover,.ks-menu__item:focus-visible{background:var(--ks-well);box-shadow:none}
.ks-switch{position:relative;width:40px;height:24px;flex:none;border-radius:999px;background:var(--ks-well2);transition:background .32s}
.ks-switch[aria-checked="true"]{background:var(--ks-brand)}
.ks-switch span{position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .4s cubic-bezier(.22,1,.36,1)}
.ks-switch[aria-checked="true"] span{transform:translateX(16px)}
.ks-check{display:grid;place-items:center;width:20px;height:20px;flex:none;border:1.5px solid var(--ks-hair2);border-radius:6px;color:#fff;transition:background .18s,border-color .18s}
.ks-check[data-on="true"]{background:var(--ks-brand);border-color:var(--ks-brand)}
.ks-scroll{scrollbar-width:thin;scrollbar-color:var(--ks-hair2) transparent}
.ks-noscroll{scrollbar-width:none}.ks-noscroll::-webkit-scrollbar{display:none}
.ks-row{transition:background .18s}
.ks-row:hover{background:var(--ks-well)}
.ks-row[aria-expanded="true"]{background:var(--ks-soft)}
.ks-input{width:100%;min-height:40px;padding:8px 12px;border:1px solid var(--ks-hair2);border-radius:9px;background:var(--ks-card);color:var(--ks-ink);font:inherit;font-size:14px;resize:vertical}
.ks-input:focus{outline:none;border-color:var(--ks-brand);box-shadow:0 0 0 3px var(--ks-soft2)}
.ks-drain{position:absolute;left:0;bottom:0;height:2px;width:100%;background:var(--ks-brand);transform-origin:left;animation:ks-drain 5s linear forwards}
@keyframes ks-drain{from{transform:scaleX(1)}to{transform:scaleX(0)}}
@keyframes ks-spin{to{transform:rotate(360deg)}}
.ks-spin{animation:ks-spin 1s linear infinite}
.ks-hero{color:#f3f6fb;background:radial-gradient(120% 100% at 100% 0%,color-mix(in oklab,var(--ks-accent) 60%,transparent),transparent 62%),linear-gradient(145deg,color-mix(in oklab,var(--ks-accent) 52%,#061021),color-mix(in oklab,var(--ks-accent) 20%,#03070f))}
.ks-locked{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}
@media (min-width:1280px){.ks-locked{grid-template-columns:minmax(320px,1fr) minmax(0,1.9fr);flex:1}}
.ks-seg{position:relative;display:inline-flex;padding:3px;border-radius:999px;background:var(--ks-well);isolation:isolate}
.ks-seg__btn{position:relative;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 14px;border-radius:999px;color:var(--ks-muted);font-size:14px;font-weight:500;white-space:nowrap;transition:color .25s}
.ks-seg__btn:hover{color:var(--ks-ink)}
.ks-seg__btn[aria-checked="true"]{color:var(--ks-brand-ink)}
.ks-swatch{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--sw);color:#fff;box-shadow:0 0 0 2px var(--ks-card),0 0 0 3px transparent;transition:box-shadow .3s cubic-bezier(.22,1,.36,1),transform .35s cubic-bezier(.22,1,.36,1)}
.ks-swatch:hover{transform:scale(1.06)}
.ks-swatch svg{opacity:0;transition:opacity .25s}
.ks-swatch[aria-checked="true"]{box-shadow:0 0 0 2px var(--ks-card),0 0 0 4px var(--sw)}
.ks-swatch[aria-checked="true"] svg{opacity:1}
.ks-swatch:focus-visible{box-shadow:0 0 0 2px var(--ks-card),0 0 0 4px var(--ks-brand)}
.ks-setting{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 20px;padding:14px 0;border-bottom:1px solid var(--ks-hair)}
.ks-setting:last-child{border-bottom:0;padding-bottom:0}
.ks-setting--row{flex-wrap:nowrap}
.ks-setting__text{display:flex;min-width:0;flex-direction:column;gap:2px;font-size:14px}
.ks-setting__text>span{color:var(--ks-muted)}
.ks-label{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:500;color:var(--ks-muted)}
.ks-btn--danger{background:var(--ks-bad);color:#fff}
.ks-btn--danger:hover{background:color-mix(in oklab,var(--ks-bad) 86%,#000)}
.ks-sec{scroll-margin-top:12px}
@media (prefers-reduced-motion:reduce){.ks-root *{animation-duration:0s!important;transition-duration:0s!important}}
}
/* density + reduced motion from Settings: unlayered so they beat utilities */
.ks-root.ks-compact{--ks-pad:14px;--ks-r:16px}
.ks-root.ks-compact main .gap-4{gap:12px}
.ks-root.ks-compact main td,.ks-root.ks-compact main th{padding-top:4px;padding-bottom:4px}
.ks-root.ks-compact .ks-setting{padding:10px 0}
.ks-root.ks-calm *,.ks-root.ks-calm *::before,.ks-root.ks-calm *::after{animation-duration:0s!important;animation-iteration-count:1!important;transition-duration:0s!important}
`;

/* ---------------------------------------------------------------- helpers */

function useWidth(ref: RefObject<HTMLElement | null>, fallback = 600) {
  const [w, setW] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth || fallback);
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, fallback]);
  return w;
}

function resample(arr: number[], n: number) {
  if (arr.length === n) return arr.slice();
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = (i / (n - 1)) * (arr.length - 1);
    const i0 = Math.floor(p);
    const i1 = Math.min(arr.length - 1, i0 + 1);
    out.push(arr[i0] + (arr[i1] - arr[i0]) * (p - i0));
  }
  return out;
}

function niceScale(min: number, max: number, count: number, opts: { zero?: boolean; symmetric?: boolean } = {}) {
  let lo0 = min;
  let hi0 = max;
  if (opts.zero) {
    lo0 = Math.min(0, lo0);
    hi0 = Math.max(0, hi0);
  }
  if (opts.symmetric) {
    const m = Math.max(Math.abs(lo0), Math.abs(hi0));
    lo0 = -m;
    hi0 = m;
  }
  if (lo0 === hi0) hi0 = lo0 + 1;
  const rough = (hi0 - lo0) / count;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * pow).find((s) => s >= rough) ?? 10 * pow;
  const lo = Math.floor(lo0 / step) * step;
  const hi = Math.ceil(hi0 / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(10));
  return { min: lo, max: hi, ticks };
}

function useDismiss(open: boolean, close: () => void, ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && e.target instanceof Node && !ref.current.contains(e.target)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close, ref]);
}

/** Text that counts from the last shown value to the new one. */
function CountUp({ value, format, delay = 0, duration = 1.2 }: { value: number; format: (v: number) => string; delay?: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      shown.current = value;
      el.textContent = format(value);
      return;
    }
    const c = animate(shown.current, value, {
      duration,
      delay,
      ease: EASE,
      onUpdate: (v) => {
        shown.current = v;
        el.textContent = format(v);
      },
    });
    return () => c.stop();
  }, [value, format, delay, duration, reduce]);
  return <span ref={ref}>{format(0)}</span>;
}

function Delta({ value, kind, good }: { value: number; kind: DeltaKind; good: "up" | "down" }) {
  const isGood = value === 0 || (value > 0) === (good === "up");
  const Icon = value >= 0 ? ArrowUp : ArrowDown;
  return (
    <span className={`ks-delta ${isGood ? "ks-delta--good" : "ks-delta--bad"}`}>
      <Icon size={12} strokeWidth={2.4} aria-hidden />
      {fmtDelta(value, kind)}
    </span>
  );
}

function Mark({ size = 36 }: { size?: number }) {
  return (
    <span
      className="grid flex-none place-items-center text-white"
      style={{ width: size, height: size, borderRadius: size * 0.3, background: "var(--ks-brand)", boxShadow: "0 6px 16px -6px color-mix(in oklab,var(--ks-brand) 70%,transparent)" }}
      aria-hidden
    >
      <svg viewBox="0 0 32 32" width={size * 0.6} height={size * 0.6} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round">
        <path d="M6 24 16 6l10 18-10-5.5L6 24Z" />
        <path d="M16 6v12.5" />
      </svg>
    </span>
  );
}

function Avatar({ name, hue, size = 24, ring = true }: { name: string; hue: string; size?: number; ring?: boolean }) {
  return (
    <span
      title={name}
      className="grid flex-none place-items-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.4, background: hue, boxShadow: ring ? "0 0 0 2px var(--ks-card)" : undefined }}
    >
      {initials(name)}
    </span>
  );
}

function BrandGlyph({ kind }: { kind: "ig" | "x" | "ga" | "gads" | "meta" | "social" }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden {...p}>
      {kind === "ig" && (
        <>
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.2" cy="6.8" r=".8" fill="currentColor" stroke="none" />
        </>
      )}
      {kind === "x" && <path d="m5 4 14 16M19 4 5 20" />}
      {kind === "ga" && <path d="M6 20v-4M12 20V10M18 20V4" strokeWidth={3} />}
      {kind === "gads" && (
        <>
          <path d="M5.5 17 13 4.5M11 17l7.5-12.5" strokeWidth={3} />
          <circle cx="6.5" cy="17.5" r="2.5" fill="currentColor" stroke="none" />
        </>
      )}
      {kind === "meta" && <path d="M3.5 15c0-5 2-9 4.5-9s4 4 6 7 3 4.5 5 4.5 2.5-2 2.5-5-1.5-6.5-4-6.5-4 3-6 6-3.5 7-6.5 7c-1 0-1.5-1-1.5-4Z" />}
      {kind === "social" && (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17" />
        </>
      )}
    </svg>
  );
}

/* A pill (or any trigger) that opens a small menu. */
interface MenuItem {
  key: string;
  label: string;
  checked?: boolean;
  icon?: LucideIcon;
  onSelect: () => void;
}
function Dropdown({
  label,
  items,
  align = "end",
  trigger,
}: {
  label: string;
  items: MenuItem[];
  align?: "start" | "end";
  trigger: (p: { onClick: () => void; "aria-expanded": boolean; "aria-haspopup": "menu"; "aria-label"?: string }) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, wrap);
  useEffect(() => {
    if (open) list.current?.querySelector<HTMLButtonElement>("[role^=menuitem]")?.focus();
  }, [open]);
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const els = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("[role^=menuitem]") ?? []);
    const i = els.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      els[(i + (e.key === "ArrowDown" ? 1 : -1) + els.length) % els.length]?.focus();
    }
    if (e.key === "Escape") (wrap.current?.querySelector("button") as HTMLButtonElement | null)?.focus();
  };
  return (
    <div ref={wrap} className="relative inline-flex">
      {trigger({ onClick: () => setOpen((o) => !o), "aria-expanded": open, "aria-haspopup": "menu" })}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={list}
            role="menu"
            aria-label={label}
            onKeyDown={onKey}
            className={`ks-menu top-[calc(100%+6px)] ${align === "end" ? "right-0 origin-top-right" : "left-0 origin-top-left"}`}
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.12 } }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            {items.map((it) => {
              const Icon = it.icon;
              return (
                <button
                  key={it.key}
                  type="button"
                  role={it.checked === undefined ? "menuitem" : "menuitemradio"}
                  aria-checked={it.checked === undefined ? undefined : it.checked}
                  className="ks-menu__item"
                  onClick={() => {
                    it.onSelect();
                    setOpen(false);
                  }}
                >
                  {Icon && <Icon size={16} className="text-[var(--ks-muted)]" aria-hidden />}
                  <span className={`flex-1 ${it.checked ? "font-semibold" : ""}`}>{it.label}</span>
                  {it.checked && <Check size={16} strokeWidth={2.6} className="text-[var(--ks-brand)]" aria-hidden />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MoreMenu({ label, items }: { label: string; items: MenuItem[] }) {
  return (
    <Dropdown
      label={label}
      items={items}
      align="start"
      trigger={(p) => (
        <button type="button" className="ks-icon h-7 w-7 opacity-75 hover:opacity-100" aria-label={label} {...p}>
          <Ellipsis size={18} aria-hidden />
        </button>
      )}
    />
  );
}

/* Cards land in reading order when a view mounts. */
function Land({ i, className = "", children, as = "section", label }: { i: number; className?: string; children: ReactNode; as?: "section" | "div"; label?: string }) {
  const C = as === "div" ? motion.div : motion.section;
  return (
    <C
      aria-label={label}
      className={className}
      initial={{ opacity: 0, y: 22, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.85, delay: i * 0.07, ease: EASE }}
    >
      {children}
    </C>
  );
}

function CardHead({ title, tools, id }: { title: ReactNode; tools?: ReactNode; id?: string }) {
  return (
    <div className="mb-4 flex min-h-8 items-center justify-between gap-3">
      <h2 id={id} className="ks-title flex min-w-0 items-center gap-1.5">
        {title}
      </h2>
      {tools && <div className="flex flex-none items-center gap-1.5">{tools}</div>}
    </div>
  );
}

function PageHead({ title, sub, badge, tools }: { title: string; sub: string; badge?: ReactNode; tools?: ReactNode }) {
  return (
    <Land i={0} as="div" className="flex flex-col gap-4 px-1 pb-5 pt-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-3.5">
          <h1 className="text-[1.65rem] font-semibold leading-tight tracking-[-0.02em] sm:text-[2rem]">{title}</h1>
          {badge}
        </div>
        <p className="mt-1 max-w-[60ch] text-[var(--ks-muted)]">{sub}</p>
      </div>
      {tools && <div className="flex flex-none items-center gap-2">{tools}</div>}
    </Land>
  );
}

function RangeButton({ value, onChange }: { value: Preset; onChange: (p: Preset) => void }) {
  return (
    <Dropdown
      label="Date range"
      items={PRESETS.map((p) => ({ key: p.key, label: p.label, checked: p.key === value, onSelect: () => onChange(p.key) }))}
      trigger={(p) => (
        <button type="button" className="ks-btn ks-btn--ghost" {...p}>
          <Calendar size={16} className="text-[var(--ks-muted)]" aria-hidden />
          <span>{PRESETS.find((x) => x.key === value)?.label}</span>
          <ChevronDown size={14} className="ks-chev text-[var(--ks-faint)]" aria-hidden />
        </button>
      )}
    />
  );
}

/* KPI strip: hairline-split tiles that count up and flash on live ticks. */
function KpiStrip({ items, values, flashes }: { items: Kpi[]; values: number[]; flashes: number[] }) {
  const cols = items.length > 4 ? "grid-cols-2 @lg:grid-cols-3 @5xl:grid-cols-6" : "grid-cols-2 @3xl:grid-cols-4";
  return (
    <div className="@container">
      <div className={`grid gap-px overflow-hidden rounded-[15px] bg-[var(--ks-hair)] ${cols}`}>
        {items.map((k, i) => (
          <div key={k.key} className="relative flex min-w-0 flex-col gap-1 bg-[var(--ks-card)] px-4 py-3">
            <AnimatePresence>
              {flashes[i] > 0 && (
                <motion.span
                  key={flashes[i]}
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-[var(--ks-soft)]"
                  initial={{ opacity: 1 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 1.2, ease: "easeOut" }}
                />
              )}
            </AnimatePresence>
            <span className="relative truncate text-sm font-medium text-[var(--ks-muted)]">{k.label}</span>
            <span className="relative flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <strong className="ks-num text-[1.375rem] font-semibold leading-tight tracking-[-0.02em]">
                <CountUp value={values[i]} format={FMT[k.kind]} delay={0.25 + i * 0.06} />
              </strong>
              <Delta value={k.delta} kind={k.deltaKind} good={k.good} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Ring({ value, max, size = 72, thickness = 6, color, label, sub, delay = 0 }: { value: number; max: number; size?: number; thickness?: number; color: string; label?: string; sub?: string; delay?: number }) {
  const r = (size - thickness) / 2;
  return (
    <span className="relative inline-grid flex-none place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${Math.round((value / max) * 100)}%${sub ? ` ${sub}` : ""}`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={thickness} style={{ stroke: `color-mix(in oklab, ${color} 18%, var(--ks-card))` }} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={thickness}
          strokeLinecap="round"
          style={{ stroke: color }}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: Math.min(1, value / max) }}
          transition={{ duration: 1.1, delay, ease: EASE }}
        />
      </svg>
      {label && (
        <span className="absolute inset-0 grid place-content-center text-center leading-[1.1]">
          <span className="ks-num text-lg font-semibold tracking-[-0.02em]">{label}</span>
          {sub && <span className="text-[10px] font-medium text-[var(--ks-muted)]">{sub}</span>}
        </span>
      )}
    </span>
  );
}

function Meter({ value, max, color, delay = 0, label }: { value: number; max: number; color: string; delay?: number; label: string }) {
  return (
    <span
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className="relative block h-1.5 overflow-hidden rounded-[3px]"
      style={{ background: `color-mix(in oklab, ${color} 18%, var(--ks-card))` }}
    >
      <motion.span
        className="absolute inset-0 block origin-left rounded-[3px]"
        style={{ background: color }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: Math.min(1, value / max) }}
        transition={{ duration: 1, delay, ease: EASE }}
      />
    </span>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="ks-switch" onClick={onChange}>
      <span />
    </button>
  );
}

function LegendToggles({ series, hidden, onToggle }: { series: { key: string; name: string; color: string }[]; hidden: Record<string, boolean>; onToggle: (k: string) => void }) {
  return (
    <ul className="-mt-1.5 mb-3 flex flex-wrap gap-x-3.5 gap-y-1" aria-label="Series">
      {series.map((s) => (
        <li key={s.key}>
          <button type="button" className="ks-legend" aria-pressed={!hidden[s.key]} onClick={() => onToggle(s.key)} style={{ "--c": s.color } as CSSProperties}>
            <i aria-hidden />
            {s.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

function TableToggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button type="button" className="ks-pill" aria-pressed={on} onClick={onChange}>
      <Table2 size={14} aria-hidden />
      <span className="hidden sm:inline">Table</span>
    </button>
  );
}

/* --------------------------------------------------------------- charts */

const PTS = 120;

function LineChart({ dates, series, hidden, height = 230 }: { dates: Date[]; series: Series[]; hidden: Record<string, boolean>; height?: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const w = useWidth(wrap);
  const padL = 44;
  const padR = 66;
  const padT = 16;
  const padB = 28;
  const pw = Math.max(10, w - padL - padR);
  const ph = height - padT - padB;
  const sampled = useMemo(() => series.map((s) => ({ ...s, pts: resample(s.values, PTS) })), [series]);
  const vis = sampled.filter((s) => !hidden[s.key]);
  const scale = useMemo(() => {
    let mn = 0;
    let mx = 0;
    for (const s of vis) for (const v of s.pts) {
      mn = Math.min(mn, v);
      mx = Math.max(mx, v);
    }
    return niceScale(mn, mx, 4, { symmetric: true });
  }, [vis]);
  const xAt = (i: number) => padL + (i / (PTS - 1)) * pw;
  const yAt = (v: number) => padT + (1 - (v - scale.min) / (scale.max - scale.min)) * ph;
  const pathOf = (pts: number[]) => pts.map((v, i) => `${i ? "L" : "M"}${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)}`).join(" ");
  const [hover, setHover] = useState<number | null>(null);
  const [pin, setPin] = useState<number | null>(null);
  const dateAt = (i: number) => dates[Math.round((i / (PTS - 1)) * (dates.length - 1))];
  useEffect(() => setPin(null), [dates]);

  const xLabels = useMemo(() => {
    const L = dates.length;
    const out: { i: number; text: string }[] = [];
    dates.forEach((d, i) => {
      if (L <= 95 ? (L - 1 - i) % (L <= 45 ? 7 : 14) === 0 : d.getDate() === 1) out.push({ i, text: L <= 95 ? shortDate(d) : L > 200 ? MONTHS[d.getMonth()] : MONTHS[d.getMonth()].toUpperCase() });
    });
    return out;
  }, [dates]);

  // end labels, nudged apart so they never collide
  const ends = useMemo(() => {
    const list = vis.map((s) => ({ key: s.key, color: s.color, v: s.pts[PTS - 1], y: yAt(s.pts[PTS - 1]) })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < list.length; i++) if (list[i].y - list[i - 1].y < 16) list[i].y = list[i - 1].y + 16;
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vis, scale, w]);

  const onMove = (e: ReactPointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const f = (e.clientX - r.left) / r.width;
    setHover(Math.max(0, Math.min(PTS - 1, Math.round(f * (PTS - 1)))));
  };
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const step = Math.max(1, Math.round(PTS / dates.length));
      setHover((h) => Math.max(0, Math.min(PTS - 1, (h ?? PTS - 1) + (e.key === "ArrowRight" ? step : -step))));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (hover !== null) setPin((p) => (p === hover ? null : hover));
    } else if (e.key === "Escape") {
      setPin(null);
      setHover(null);
    }
  };
  const active = hover ?? pin;
  const tipX = active === null ? 0 : xAt(active);
  const tipLeft = tipX + 170 > w ? tipX - 166 : tipX + 14;
  const tipTop = active === null || !vis.length ? 0 : Math.max(4, Math.min(height - 110, Math.min(...vis.map((s) => yAt(s.pts[active]))) - 40));

  return (
    <div
      ref={wrap}
      className="ks-chart relative"
      tabIndex={0}
      role="group"
      aria-label="Visitors, ROI and conversions, percent change over the selected range. Use the arrow keys to read days and Enter to pin one."
      onKeyDown={onKey}
      onBlur={() => setHover(null)}
    >
      <div className="ks-plot cursor-crosshair">
        <svg width={w} height={height} className="block overflow-visible" aria-hidden>
          <g>
            {scale.ticks.map((t) => (
              <motion.g key={t} initial={{ opacity: 0, y: yAt(t) }} animate={{ opacity: 1, y: yAt(t) }} transition={{ duration: 0.6, ease: EASE }}>
                <line x1={padL} x2={padL + pw} y1={0} y2={0} strokeWidth={1} style={{ stroke: t === 0 ? "var(--ks-hair2)" : "var(--ks-hair)" }} />
                <text x={padL - 10} y={4} textAnchor="end" className="ks-axis">
                  {`${t > 0 ? "+" : t < 0 ? "−" : ""}${Math.abs(t)}%`}
                </text>
              </motion.g>
            ))}
          </g>
          {xLabels.map((l) => (
            <motion.text key={`${dates.length}-${l.i}`} className="ks-axis" textAnchor="middle" y={height - 6} initial={{ opacity: 0, x: padL + (l.i / Math.max(1, dates.length - 1)) * pw }} animate={{ opacity: 1, x: padL + (l.i / Math.max(1, dates.length - 1)) * pw }} transition={{ duration: 0.5 }}>
              {l.text}
            </motion.text>
          ))}
          {sampled.map((s, si) => {
            const d = pathOf(s.pts);
            return (
              <motion.path
                key={s.key}
                fill="none"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                style={{ stroke: s.color }}
                initial={{ pathLength: 0, d, opacity: 1 }}
                animate={{ pathLength: 1, d, opacity: hidden[s.key] ? 0 : 1 }}
                transition={{ pathLength: { duration: 1.4, delay: 0.3 + si * 0.12, ease: EASE }, d: { duration: 0.75, ease: EASE }, opacity: { duration: 0.3 } }}
              />
            );
          })}
          {ends.map((e) => (
            <motion.g key={e.key} initial={{ opacity: 0, y: e.y }} animate={{ opacity: 1, y: e.y }} transition={{ opacity: { delay: 1.3 }, y: { duration: 0.75, ease: EASE } }}>
              <circle cx={padL + pw} cy={0} r={4} strokeWidth={2} style={{ fill: e.color, stroke: "var(--ks-card)" }} />
              <text x={padL + pw + 10} y={4} className="ks-num" style={{ fill: "var(--ks-ink)", fontSize: 12, fontWeight: 600 }}>
                {pctSigned(e.v)}
              </text>
            </motion.g>
          ))}
          {pin !== null && (
            <g>
              <line x1={xAt(pin)} x2={xAt(pin)} y1={padT} y2={padT + ph} strokeWidth={1} style={{ stroke: "var(--ks-brand)", opacity: 0.7 }} />
              <rect x={xAt(pin) - 26} y={padT - 14} width={52} height={18} rx={9} style={{ fill: "var(--ks-brand)" }} />
              <text x={xAt(pin)} y={padT - 1} textAnchor="middle" style={{ fill: "#fff", fontSize: 11, fontWeight: 600 }}>
                {shortDate(dateAt(pin))}
              </text>
            </g>
          )}
          {hover !== null && (
            <g>
              <line x1={xAt(hover)} x2={xAt(hover)} y1={padT} y2={padT + ph} strokeWidth={1} style={{ stroke: "var(--ks-hair2)" }} />
              {vis.map((s) => (
                <circle key={s.key} cx={xAt(hover)} cy={yAt(s.pts[hover])} r={4.5} strokeWidth={2} style={{ fill: s.color, stroke: "var(--ks-card)" }} />
              ))}
            </g>
          )}
          <rect
            x={padL}
            y={0}
            width={pw}
            height={height}
            fill="transparent"
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
            onClick={() => hover !== null && setPin((p) => (p !== null && Math.abs(p - hover) < 3 ? null : hover))}
          />
        </svg>
      </div>
      <AnimatePresence>
        {active !== null && vis.length > 0 && (
          <motion.div
            className="ks-tip"
            initial={{ opacity: 0, scale: 0.96, x: tipLeft, y: tipTop }}
            animate={{ opacity: 1, scale: 1, x: tipLeft, y: tipTop }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            <div className="mb-1 font-medium text-[var(--ks-muted)]">
              {(() => {
                const d = dateAt(active);
                return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
              })()}
              {pin === active && hover === null ? " · pinned" : ""}
            </div>
            {vis.map((s) => (
              <div key={s.key} className="grid grid-cols-[12px_auto_1fr] items-center gap-1.5 py-0.5">
                <span className="h-0.5 w-3 rounded-sm" style={{ background: s.color }} />
                <strong className="ks-num text-sm">{pctSigned(s.pts[active])}</strong>
                <span className="text-right text-[var(--ks-muted)]">{s.name}</span>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function barPath(x: number, y: number, w: number, h: number, r0: number) {
  const r = Math.max(0, Math.min(r0, w / 2, h));
  return `M${x.toFixed(1)} ${(y + h).toFixed(1)}V${(y + r).toFixed(1)}Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + r).toFixed(1)} ${y.toFixed(1)}H${(x + w - r).toFixed(1)}Q${(x + w).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + r).toFixed(1)}V${(y + h).toFixed(1)}Z`;
}

function BarChart({
  categories,
  series,
  hidden = {},
  height = 220,
  yFormat,
  tipFormat,
  compact = false,
  label,
}: {
  categories: string[];
  series: Series[];
  hidden?: Record<string, boolean>;
  height?: number;
  yFormat: (v: number) => string;
  tipFormat: (v: number) => string;
  compact?: boolean;
  label: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const w = useWidth(wrap, 300);
  const padL = compact ? 4 : 48;
  const padR = compact ? 4 : 8;
  const padT = 10;
  const padB = 24;
  const pw = Math.max(10, w - padL - padR);
  const ph = height - padT - padB;
  const vis = series.filter((s) => !hidden[s.key]);
  const max = Math.max(1, ...vis.flatMap((s) => s.values));
  const scale = niceScale(0, max, compact ? 2 : 3, { zero: true });
  const groupW = pw / categories.length;
  const k = Math.max(1, vis.length);
  const barW = Math.max(3, Math.min(24, (groupW * 0.62 - (k - 1) * 2) / k));
  const [hot, setHot] = useState<number | null>(null);
  const yAt = (v: number) => padT + (1 - v / scale.max) * ph;
  const every = Math.max(1, Math.ceil(categories.length / Math.max(1, Math.floor(pw / 46))));
  const tipLeft = hot === null ? 0 : padL + groupW * (hot + 0.5) + 150 > w ? padL + groupW * hot - 146 : padL + groupW * (hot + 1) + 4;

  return (
    <div ref={wrap} className="relative" role="img" aria-label={label}>
      <svg width={w} height={height} className="block overflow-visible" aria-hidden>
        {scale.ticks.map((t) => (
          <g key={t} transform={`translate(0 ${yAt(t)})`}>
            <line x1={padL} x2={padL + pw} strokeWidth={1} style={{ stroke: t === 0 ? "var(--ks-hair2)" : "var(--ks-hair)" }} />
            {!compact && (
              <text x={padL - 10} y={4} textAnchor="end" className="ks-axis">
                {yFormat(t)}
              </text>
            )}
          </g>
        ))}
        {categories.map((c, ci) => (
          <g key={c}>
            {hot === ci && <rect x={padL + groupW * ci + 2} y={padT} width={groupW - 4} height={ph} rx={8} style={{ fill: "var(--ks-well)" }} />}
            {ci % every === 0 && (
              <text x={padL + groupW * (ci + 0.5)} y={height - 6} textAnchor="middle" className="ks-axis">
                {c}
              </text>
            )}
          </g>
        ))}
        <AnimatePresence initial>
          {vis.map((s, si) =>
            s.values.map((v, ci) => {
              const x = padL + groupW * (ci + 0.5) - (k * barW + (k - 1) * 2) / 2 + si * (barW + 2);
              const d = barPath(x, yAt(v), barW, yAt(0) - yAt(v), 4);
              return (
                <motion.path
                  key={`${s.key}-${ci}`}
                  style={{ fill: s.color, transformBox: "fill-box", transformOrigin: "50% 100%", opacity: hot === null || hot === ci ? 1 : 0.85 }}
                  initial={{ scaleY: 0, d }}
                  animate={{ scaleY: 1, d }}
                  exit={{ scaleY: 0, transition: { duration: 0.25 } }}
                  transition={{ scaleY: { duration: 0.8, delay: 0.25 + ci * 0.035 + si * 0.05, ease: EASE }, d: { duration: 0.6, ease: EASE } }}
                />
              );
            }),
          )}
        </AnimatePresence>
        {categories.map((c, ci) => (
          <rect key={`hit-${c}`} x={padL + groupW * ci} y={0} width={groupW} height={height} fill="transparent" onPointerEnter={() => setHot(ci)} onPointerLeave={() => setHot(null)} />
        ))}
      </svg>
      <AnimatePresence>
        {hot !== null && vis.length > 0 && (
          <motion.div
            className="ks-tip"
            initial={{ opacity: 0, scale: 0.96, x: tipLeft, y: 8 }}
            animate={{ opacity: 1, scale: 1, x: tipLeft, y: 8 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            <div className="mb-1 font-medium text-[var(--ks-muted)]">{categories[hot]}</div>
            {vis.map((s) => (
              <div key={s.key} className="grid grid-cols-[10px_auto_1fr] items-center gap-1.5 py-0.5">
                <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} />
                <strong className="ks-num text-sm">{tipFormat(s.values[hot])}</strong>
                <span className="text-right text-[var(--ks-muted)]">{s.name}</span>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="ks-scroll max-h-[230px] overflow-auto">
      <table className="ks-num w-full border-collapse text-sm">
        <thead className="sticky top-0 bg-[var(--ks-card)]">
          <tr>
            {head.map((h, i) => (
              <th key={h} scope="col" className={`border-b border-[var(--ks-hair2)] px-2 py-2 text-[13px] font-semibold text-[var(--ks-muted)] ${i ? "text-right" : "text-left"}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={String(r[0])} className="border-b border-[var(--ks-hair)] last:border-0">
              {r.map((c, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="px-2 py-1.5 text-left font-semibold">
                    {c}
                  </th>
                ) : (
                  <td key={i} className="px-2 py-1.5 text-right">
                    {c}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Swap({ k, children }: { k: string; children: ReactNode }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6, transition: { duration: 0.16 } }} transition={{ duration: 0.4, ease: EASE }}>
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/* ----------------------------------------------------------- overview */

interface Ctx {
  notify: (msg: string, undo?: () => void) => void;
  go: (p: Page) => void;
}

function TrendsCard({ i, ctx }: { i: number; ctx: Ctx }) {
  const [range, setRange] = useState<Range>("3M");
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [table, setTable] = useState(false);
  const days = RANGES.find((r) => r.key === range)?.days ?? 90;
  const dates = useMemo(() => TREND_DATES.slice(-days), [days]);
  const series = useMemo<Series[]>(
    () =>
      TREND_SERIES.map((s) => {
        const raw = TREND[s.key].slice(-days);
        const base = raw[0];
        return { ...s, values: raw.map((v) => +(v - base).toFixed(2)) };
      }),
    [days],
  );
  const toggle = (k: string) => {
    const visible = TREND_SERIES.filter((s) => !hidden[s.key]);
    if (visible.length === 1 && visible[0].key === k) return;
    setHidden((h) => ({ ...h, [k]: !h[k] }));
  };
  const weekly = dates.map((d, idx) => ({ d, idx })).filter((x) => (dates.length - 1 - x.idx) % 7 === 0);
  return (
    <Land i={i} className="ks-card" label="Trends">
      <CardHead
        title={
          <>
            Trends
            <MoreMenu
              label="Trends options"
              items={[
                { key: "csv", label: "Download as CSV", icon: ArrowDown, onSelect: () => ctx.notify("Trends exported as CSV") },
                { key: "reset", label: "Show every series", icon: RefreshCw, onSelect: () => setHidden({}) },
              ]}
            />
          </>
        }
        tools={
          <>
            <TableToggle on={table} onChange={() => setTable((t) => !t)} />
            <Dropdown
              label="Trend range"
              items={RANGES.map((r) => ({ key: r.key, label: r.label, checked: r.key === range, onSelect: () => setRange(r.key) }))}
              trigger={(p) => (
                <button type="button" className="ks-pill" {...p} aria-label={`Range: ${range}`}>
                  <span>{range}</span>
                  <ChevronDown size={14} className="ks-chev" aria-hidden />
                </button>
              )}
            />
          </>
        }
      />
      <LegendToggles series={TREND_SERIES} hidden={hidden} onToggle={toggle} />
      <Swap k={table ? "table" : "chart"}>
        {table ? (
          <DataTable head={["Day", ...TREND_SERIES.filter((s) => !hidden[s.key]).map((s) => s.name)]} rows={weekly.reverse().map(({ d, idx }) => [shortDate(d), ...series.filter((s) => !hidden[s.key]).map((s) => pctSigned(s.values[idx]))])} />
        ) : (
          <LineChart dates={dates} series={series} hidden={hidden} />
        )}
      </Swap>
    </Land>
  );
}

function LeadRow({ lead, open, onToggle, onUpdate, onArchive, ctx, fresh, newDay }: { lead: Lead; open: boolean; onToggle: () => void; onUpdate: (l: Lead) => void; onArchive: () => void; ctx: Ctx; fresh: boolean; newDay: boolean }) {
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const [assignOpen, setAssignOpen] = useState(false);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!open) {
      setSettled(false);
      setAssignOpen(false);
    }
  }, [open]);
  const noteRef = useCallback((el: HTMLTextAreaElement | null) => el?.focus(), []);
  const assignRef = useRef<HTMLDivElement>(null);
  const closeAssign = useCallback(() => setAssignOpen(false), []);
  useDismiss(assignOpen, closeAssign, assignRef);
  const detId = `ks-lead-${lead.id}`;
  const k = Math.floor((+new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate()) - +new Date(lead.at.getFullYear(), lead.at.getMonth(), lead.at.getDate())) / 86400000);
  const when = `${k === 0 ? "Today" : k === 1 ? "Yesterday" : `${MONTHS[lead.at.getMonth()]} ${lead.at.getDate()}`}, ${hhmm(lead.at)}`;
  const scoreColor = lead.score >= 75 ? "var(--ks-brand)" : lead.score >= 55 ? "var(--ks-s2)" : "var(--ks-bad)";
  const saveNote = () => {
    const t = draft.trim();
    if (!t) return;
    onUpdate({ ...lead, note: { at: null, text: t } });
    setDraft("");
    setWriting(false);
    ctx.notify("Note saved");
  };
  const toggleAssign = (id: string) => {
    const has = lead.assigned.includes(id);
    onUpdate({ ...lead, assigned: has ? lead.assigned.filter((x) => x !== id) : [...lead.assigned, id] });
    ctx.notify(has ? `Unassigned ${teamById[id].name}` : `Assigned to ${teamById[id].name}`);
  };
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -18, transition: { duration: 0.3, ease: "easeIn" } }}
      transition={{ duration: 0.5, ease: EASE }}
      className={`${newDay ? "border-t border-[var(--ks-hair2)]" : "border-t border-[var(--ks-hair)]"} first:border-t-0`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={detId}
        onClick={onToggle}
        className={`ks-row grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-2 py-3 text-left text-sm @2xl:grid-cols-[150px_minmax(0,0.9fr)_minmax(0,1.3fr)_118px_84px_76px] ${open ? "rounded-t-[14px]" : "rounded-[10px]"}`}
      >
        <span className="order-2 flex items-center whitespace-nowrap text-[var(--ks-muted)] @2xl:order-none">
          {fresh && <span className="mr-2 h-1.5 w-1.5 rounded-full bg-[var(--ks-brand)]" aria-hidden />}
          <span className={fresh ? "font-semibold text-[var(--ks-ink)]" : ""}>{when}</span>
        </span>
        <span className="order-1 truncate font-medium @2xl:order-none">
          {lead.company}
          <span className="block truncate text-[13px] font-normal text-[var(--ks-muted)] @2xl:hidden">{lead.email}</span>
        </span>
        <span className="hidden truncate text-[var(--ks-muted)] @2xl:block">{lead.email}</span>
        <span className="order-1 justify-self-end @2xl:order-none @2xl:justify-self-start">
          <span className={`ks-badge ${QUALITY[lead.quality].cls}`}>{QUALITY[lead.quality].label}</span>
        </span>
        <span className="hidden text-[var(--ks-muted)] @2xl:block">{lead.country}</span>
        <span className="order-2 flex items-center justify-end gap-2 text-[var(--ks-faint)] @2xl:order-none">
          {lead.assigned.length > 0 && (
            <span className="flex">
              {lead.assigned.map((id, ai) => (
                <motion.span key={id} className={ai ? "-ml-2" : ""} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={SMOOTH}>
                  <Avatar name={teamById[id].name} hue={teamById[id].hue} />
                </motion.span>
              ))}
            </span>
          )}
          {lead.note && <StickyNote size={15} aria-label="Has a note" />}
          <ChevronDown size={18} className="transition-transform duration-300" style={{ transform: open ? "rotate(180deg)" : undefined }} aria-hidden />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={detId}
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            onAnimationComplete={() => setSettled(true)}
            className={`rounded-b-[14px] bg-[var(--ks-soft)] ${settled ? "overflow-visible" : "overflow-hidden"}`}
          >
            <motion.div
              className="grid gap-5 p-4 pt-3 @2xl:grid-cols-[1.3fr_1fr_auto]"
              initial="hide"
              animate="show"
              variants={{ hide: {}, show: { transition: { staggerChildren: 0.04, delayChildren: 0.08 } } }}
            >
              <motion.dl variants={fadeUp} className="grid grid-cols-[auto_1fr] content-start gap-x-4 gap-y-2 text-sm">
                <dt className="text-[var(--ks-muted)]">Services</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {lead.services.map((s) => (
                    <span key={s} className="ks-tag">
                      {s}
                    </span>
                  ))}
                </dd>
                <dt className="text-[var(--ks-muted)]">Referrer</dt>
                <dd className="min-w-0">
                  <strong>{lead.referrer.split(" · ")[0]}</strong>
                  {lead.referrer.includes(" · ") && <span className="text-[var(--ks-muted)]"> ({lead.referrer.split(" · ")[1]})</span>}
                </dd>
                <dt className="whitespace-nowrap text-[var(--ks-muted)]">
                  Potential revenue<span className="ks-ai">AI</span>
                </dt>
                <dd>
                  <strong className="ks-num">{FMT.money(lead.revenue)}</strong> <span className="text-[var(--ks-muted)]">(estimated)</span>
                </dd>
                <dt className="text-[var(--ks-muted)]">Country</dt>
                <dd>{lead.country}</dd>
              </motion.dl>
              <motion.div variants={fadeUp} className="flex min-w-0 flex-col items-start gap-2 text-sm">
                <p>
                  <strong>Note</strong>
                  {lead.note && <span className="text-[var(--ks-muted)]"> ({lead.note.at ? `${MONTHS[lead.note.at.getMonth()]} ${lead.note.at.getDate()}, ${hhmm(lead.note.at)}` : "just now"})</span>}
                </p>
                {lead.note ? <p className="text-[var(--ks-ink)]">{lead.note.text}</p> : <p className="text-[var(--ks-muted)]">No notes yet.</p>}
                <AnimatePresence mode="wait" initial={false}>
                  {writing ? (
                    <motion.form
                      key="f"
                      className="flex w-full flex-col gap-2"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveNote();
                      }}
                    >
                      <label className="sr-only" htmlFor={`${detId}-note`}>
                        Note
                      </label>
                      <textarea
                        id={`${detId}-note`}
                        className="ks-input"
                        rows={2}
                        placeholder="What happened?"
                        value={draft}
                        ref={noteRef}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            e.stopPropagation();
                            setWriting(false);
                          }
                        }}
                      />
                      <div className="flex gap-2">
                        <button type="submit" className="ks-btn ks-btn--primary ks-btn--sm" disabled={!draft.trim()}>
                          Save note
                        </button>
                        <button type="button" className="ks-btn ks-btn--ghost ks-btn--sm" onClick={() => setWriting(false)}>
                          Cancel
                        </button>
                      </div>
                    </motion.form>
                  ) : (
                    <motion.button key="b" type="button" className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 font-medium text-[var(--ks-brand-ink)] hover:bg-[var(--ks-soft2)]" onClick={() => setWriting(true)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                      <Plus size={16} aria-hidden />
                      New note
                    </motion.button>
                  )}
                </AnimatePresence>
              </motion.div>
              <motion.div variants={fadeUp} className="flex items-center gap-3 @2xl:flex-col @2xl:justify-center">
                <Ring value={lead.score} max={100} color={scoreColor} label={String(lead.score)} sub="AI score" delay={0.1} />
                <span className="text-sm text-[var(--ks-muted)] @2xl:text-center">{lead.score >= 75 ? "High potential" : lead.score >= 55 ? "Promising" : "Low intent"}</span>
              </motion.div>
            </motion.div>
            <div className="flex flex-wrap gap-2.5 px-4 pb-4">
              <button type="button" className="ks-btn ks-btn--primary" onClick={() => ctx.go("paid")}>
                View campaign <ArrowUpRight size={16} aria-hidden />
              </button>
              <div ref={assignRef} className="relative">
                <button type="button" className="ks-btn ks-btn--ghost bg-[var(--ks-card)]" aria-haspopup="dialog" aria-expanded={assignOpen} onClick={() => setAssignOpen((o) => !o)}>
                  Assign to team <Users size={16} aria-hidden />
                </button>
                <AnimatePresence>
                  {assignOpen && (
                    <motion.div
                      role="dialog"
                      aria-label="Assign to"
                      className="ks-menu bottom-[calc(100%+6px)] left-0 w-[260px] origin-bottom-left"
                      initial={{ opacity: 0, scale: 0.96, y: 4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.12 } }}
                      transition={{ duration: 0.24, ease: EASE }}
                    >
                      <p className="px-2.5 pb-1 pt-1.5 text-xs font-semibold text-[var(--ks-faint)]">Assign to</p>
                      {TEAM.map((t) => {
                        const on = lead.assigned.includes(t.id);
                        return (
                          <button key={t.id} type="button" role="checkbox" aria-checked={on} className="ks-menu__item" onClick={() => toggleAssign(t.id)}>
                            <Avatar name={t.name} hue={t.hue} size={32} ring={false} />
                            <span className="flex min-w-0 flex-1 flex-col leading-tight">
                              {t.name}
                              <small className="text-xs font-normal text-[var(--ks-muted)]">{t.role}</small>
                            </span>
                            <span className="ks-check" data-on={on} aria-hidden>
                              <motion.span animate={{ scale: on ? 1 : 0 }} transition={{ duration: 0.3, ease: EASE }} className="grid">
                                <Check size={13} strokeWidth={2.6} />
                              </motion.span>
                            </span>
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <button type="button" className="ks-btn ks-btn--ghost bg-[var(--ks-card)] sm:ml-auto" onClick={onArchive}>
                Archive lead <Archive size={16} aria-hidden />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
const fadeUp = { hide: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } };

function LeadsCard({ i, ctx }: { i: number; ctx: Ctx }) {
  const uid = useId();
  const [tab, setTab] = useState<LeadTab>("quality");
  const [leads, setLeads] = useState<Lead[]>(LEADS);
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Quality | "all">("all");
  const [added, setAdded] = useState<Record<string, boolean>>({});
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const TABS: { key: LeadTab; label: string }[] = [
    { key: "quality", label: "Lead quality" },
    { key: "dod", label: "Day on day" },
    { key: "sqr", label: "Search queries" },
  ];
  const rows = leads.filter((l) => filter === "all" || l.quality === filter);
  const archive = (l: Lead) => {
    const idx = leads.findIndex((x) => x.id === l.id);
    setOpenId(null);
    setLeads((ls) => ls.filter((x) => x.id !== l.id));
    ctx.notify(`${l.company} archived`, () =>
      setLeads((ls) => {
        if (ls.some((x) => x.id === l.id)) return ls;
        const next = ls.slice();
        next.splice(Math.min(idx, next.length), 0, l);
        return next;
      }),
    );
  };
  const onTabKey = (e: ReactKeyboardEvent<HTMLButtonElement>, ti: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (ti + d + TABS.length) % TABS.length;
    setTab(TABS[n].key);
    tabRefs.current[n]?.focus();
  };
  const last14 = LEADS_PER_DAY.slice(-14);
  const prev = LEADS_PER_DAY.slice(0, 14);
  const d14 = daysBack(14);
  const sum = last14.reduce((a, b) => a + b, 0);
  const prevSum = prev.reduce((a, b) => a + b, 0);
  const best = Math.max(...last14);

  return (
    <Land i={i} className="ks-card @container" label="Leads">
      <div className="-mt-1.5 mb-1.5 flex items-center justify-between gap-2 border-b border-[var(--ks-hair)]">
        <div role="tablist" aria-label="Lead views" className="ks-noscroll relative flex min-w-0 flex-1 gap-0.5 overflow-x-auto">
          {TABS.map((t, ti) => (
            <button
              key={t.key}
              ref={(el) => {
                tabRefs.current[ti] = el;
              }}
              type="button"
              role="tab"
              id={`${uid}-tab-${t.key}`}
              aria-selected={tab === t.key}
              aria-controls={`${uid}-panel`}
              tabIndex={tab === t.key ? 0 : -1}
              onClick={() => setTab(t.key)}
              onKeyDown={(e) => onTabKey(e, ti)}
              className={`relative h-[42px] flex-none whitespace-nowrap rounded-t-[9px] px-3.5 text-sm font-medium transition-colors hover:bg-[var(--ks-well)] ${tab === t.key ? "text-[var(--ks-ink)]" : "text-[var(--ks-muted)] hover:text-[var(--ks-ink)]"}`}
            >
              {t.label}
              {tab === t.key && <motion.span layoutId={`${uid}-ink`} className="absolute inset-x-0 bottom-0 h-0.5 rounded-t-sm bg-[var(--ks-brand)]" transition={SMOOTH} />}
            </button>
          ))}
        </div>
        {tab === "quality" && (
          <Dropdown
            label="Filter leads"
            items={(["all", "good", "review", "neutral"] as const).map((q) => ({ key: q, label: q === "all" ? "All leads" : QUALITY[q].label, checked: filter === q, onSelect: () => setFilter(q) }))}
            trigger={(p) => (
              <button type="button" className="ks-icon relative" aria-label="Filter leads" {...p}>
                <ListFilter size={18} aria-hidden />
                {filter !== "all" && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--ks-brand)]" />}
              </button>
            )}
          />
        )}
      </div>
      <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-tab-${tab}`} className="min-h-[240px]">
        <Swap k={`${tab}-${filter}`}>
          {tab === "quality" && (
            <>
              <div className="hidden grid-cols-[150px_minmax(0,0.9fr)_minmax(0,1.3fr)_118px_84px_76px] gap-x-3 border-b border-[var(--ks-hair2)] px-2 py-3 text-[13px] font-semibold text-[var(--ks-muted)] @2xl:grid" aria-hidden>
                <span>Date</span>
                <span>Company</span>
                <span>Email</span>
                <span>Lead quality</span>
                <span>Country</span>
                <span />
              </div>
              <ul>
                <AnimatePresence initial={false}>
                  {rows.map((l, ri) => {
                    const dayOf = (x: Lead) => x.at.toDateString();
                    return (
                      <LeadRow
                        key={l.id}
                        lead={l}
                        ctx={ctx}
                        fresh={l.at.toDateString() === TODAY.toDateString()}
                        newDay={ri > 0 && dayOf(rows[ri - 1]) !== dayOf(l)}
                        open={openId === l.id}
                        onToggle={() => setOpenId((o) => (o === l.id ? null : l.id))}
                        onUpdate={(n) => setLeads((ls) => ls.map((x) => (x.id === n.id ? n : x)))}
                        onArchive={() => archive(l)}
                      />
                    );
                  })}
                </AnimatePresence>
              </ul>
              {rows.length === 0 && (
                <div className="flex flex-col items-center gap-3 py-10 text-center text-sm text-[var(--ks-muted)]">
                  No {filter === "all" ? "" : QUALITY[filter].label.toLowerCase()} leads in this range.
                  <button type="button" className="ks-btn ks-btn--soft ks-btn--sm" onClick={() => setFilter("all")}>
                    Clear filter
                  </button>
                </div>
              )}
            </>
          )}
          {tab === "dod" && (
            <div className="flex flex-col gap-4 pt-3">
              <div className="grid grid-cols-1 gap-2 @md:grid-cols-3">
                {[
                  { l: "Leads today", v: String(last14[13]), d: last14[13] - last14[12], hint: "vs yesterday", unit: "" },
                  { l: "Last 14 days", v: String(sum), d: +(((sum - prevSum) / prevSum) * 100).toFixed(1), hint: "vs prior 14 days", unit: "%" },
                  { l: "Best day", v: shortDate(d14[last14.indexOf(best)]), d: null, hint: `${best} leads`, unit: "" },
                ].map((t) => (
                  <div key={t.l} className="ks-well flex flex-col gap-0.5 px-3.5 py-3">
                    <span className="text-sm font-medium text-[var(--ks-muted)]">{t.l}</span>
                    <span className="flex items-baseline gap-2">
                      <strong className="ks-num text-[1.375rem] font-semibold tracking-[-0.02em]">{t.v}</strong>
                      {t.d !== null && (
                        <span className={`ks-delta ${t.d >= 0 ? "ks-delta--good" : "ks-delta--bad"}`}>
                          {sign(t.d)}
                          {Math.abs(t.d)}
                          {t.unit}
                        </span>
                      )}
                    </span>
                    <span className="text-[13px] text-[var(--ks-faint)]">{t.hint}</span>
                  </div>
                ))}
              </div>
              <BarChart
                categories={d14.map(shortDate)}
                series={[{ key: "leads", name: "Leads", color: "var(--ks-brand)", values: last14 }]}
                height={200}
                yFormat={(v) => String(v)}
                tipFormat={(v) => String(v)}
                label="Leads per day, last 14 days"
              />
            </div>
          )}
          {tab === "sqr" && (
            <ul className="text-sm">
              <li className="hidden grid-cols-[minmax(0,1.6fr)_80px_90px_70px_60px_minmax(118px,auto)] gap-x-3 border-b border-[var(--ks-hair2)] px-2 py-3 text-[13px] font-semibold text-[var(--ks-muted)] @2xl:grid" aria-hidden>
                <span>Search query</span>
                <span>Match</span>
                <span className="text-right">Clicks</span>
                <span className="text-right">CTR</span>
                <span className="text-right">Conv.</span>
                <span />
              </li>
              {QUERIES.map((q, qi) => (
                <motion.li
                  key={q.q}
                  className="ks-num grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-[var(--ks-hair)] px-2 py-3 last:border-0 @2xl:grid-cols-[minmax(0,1.6fr)_80px_90px_70px_60px_minmax(118px,auto)]"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: qi * 0.03, duration: 0.4, ease: EASE }}
                >
                  <strong className="truncate font-semibold">{q.q}</strong>
                  <span className="hidden @2xl:block">
                    <span className="ks-tag ks-tag--quiet">{q.match}</span>
                  </span>
                  <span className="hidden text-right @2xl:block">{nf.format(q.clicks)}</span>
                  <span className="hidden text-right @2xl:block">{q.ctr.toFixed(1)}%</span>
                  <span className="hidden text-right @2xl:block">{q.conv}</span>
                  <span className="row-span-2 flex justify-end @2xl:row-span-1">
                    <AnimatePresence mode="wait" initial={false}>
                      {added[q.q] ? (
                        <motion.span key="a" className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--ks-good)]" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
                          <Check size={13} strokeWidth={2.4} aria-hidden />
                          Added
                        </motion.span>
                      ) : (
                        <motion.button
                          key="b"
                          type="button"
                          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[13px] font-medium text-[var(--ks-brand-ink)] hover:bg-[var(--ks-soft)]"
                          exit={{ opacity: 0, scale: 0.9 }}
                          onClick={() => {
                            setAdded((a) => ({ ...a, [q.q]: true }));
                            ctx.notify(`“${q.q}” added to Summer sale · Search`, () => setAdded((a) => ({ ...a, [q.q]: false })));
                          }}
                        >
                          <Plus size={14} aria-hidden />
                          Add keyword
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </span>
                  <span className="text-[13px] text-[var(--ks-muted)] @2xl:hidden">
                    {q.match} · {nf.format(q.clicks)} clicks · {q.ctr.toFixed(1)}% CTR · {q.conv} conv.
                  </span>
                </motion.li>
              ))}
            </ul>
          )}
        </Swap>
      </div>
    </Land>
  );
}

function StatList({ rows }: { rows: { name: string; value: string; delta?: number }[] }) {
  return (
    <ul className="mt-2 flex flex-col">
      {rows.map((r) => (
        <li key={r.name} className="flex items-center justify-between gap-2.5 border-b border-[var(--ks-hair)] px-0.5 py-[9px] text-sm last:border-0">
          <span className="text-[var(--ks-muted)]">{r.name}</span>
          <span className="ks-num inline-flex items-baseline gap-2">
            <strong>{r.value}</strong>
            {r.delta !== undefined && <Delta value={r.delta} kind="pct" good="up" />}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Tile({ label, value, delta, children }: { label: string; value: ReactNode; delta?: number; children?: ReactNode }) {
  return (
    <div className="ks-well relative flex flex-col gap-0.5 px-3.5 py-3">
      <span className="text-sm font-medium text-[var(--ks-muted)]">{label}</span>
      <span className="flex items-baseline gap-2">
        <strong className="ks-num text-[1.375rem] font-semibold tracking-[-0.02em]">{value}</strong>
        {delta !== undefined && (
          <span className={`ks-delta ${delta >= 0 ? "ks-delta--good" : "ks-delta--bad"}`}>
            {sign(delta)}
            {nf.format(Math.abs(delta))}
          </span>
        )}
      </span>
      {children}
    </div>
  );
}

function SocialRail({ start, ctx }: { start: number; ctx: Ctx }) {
  return (
    <>
      <Land i={start} className="ks-card flex flex-col" label="Instagram">
        <CardHead
          title={
            <>
              <BrandGlyph kind="ig" />
              Instagram
              <MoreMenu label="Instagram options" items={[{ key: "src", label: "Reconnect account", icon: RefreshCw, onSelect: () => ctx.go("sources") }]} />
            </>
          }
          tools={<span className="ks-pill pointer-events-none">7D</span>}
        />
        <div className="flex flex-col gap-2">
          <Tile label="Followers" value={<CountUp value={IG.followers} format={FMT.int} delay={0.5} />} delta={IG.followersDelta} />
          <Tile label="Interactions" value={<CountUp value={IG.interactions} format={FMT.int} delay={0.6} />} delta={IG.interactionsDelta}>
            <span className="absolute right-3 top-1/2 -translate-y-1/2">
              <Ring value={IG.interactions} max={IG.goal} size={44} thickness={5} color="var(--ks-brand)" delay={0.5} sub="of goal" />
            </span>
          </Tile>
        </div>
        <StatList
          rows={[
            { name: "Likes", value: nf.format(IG.likes) },
            { name: "Comments", value: nf.format(IG.comments) },
            { name: "Saves", value: nf.format(IG.saves) },
            { name: "Shares", value: nf.format(IG.shares) },
          ]}
        />
      </Land>
      <Land i={start + 1} className="ks-card flex flex-col" label="X.com">
        <CardHead
          title={
            <>
              <BrandGlyph kind="x" />
              X.com
            </>
          }
          tools={<span className="ks-pill pointer-events-none">7D</span>}
        />
        <Tile label="Followers" value={<CountUp value={XC.followers} format={FMT.int} delay={0.6} />} delta={XC.followersDelta} />
        <div className="-mx-1 mb-1 mt-2.5">
          <BarChart categories={XC.days} series={[{ key: "e", name: "Engagement", color: "var(--ks-brand)", values: XC.bars }]} height={120} compact yFormat={() => ""} tipFormat={(v) => nf.format(v)} label="Engagement per day, last 7 days" />
        </div>
        <StatList
          rows={[
            { name: "Impressions", value: nf.format(XC.impressions), delta: XC.impressionsDelta },
            { name: "Engagement rate", value: `${XC.rate}%`, delta: XC.rateDelta },
            { name: "Engagement", value: nf.format(XC.engagement), delta: XC.engagementDelta },
          ]}
        />
      </Land>
    </>
  );
}

function useKpis(items: Kpi[], live: boolean) {
  const [preset, setPreset] = useState<Preset>("30d");
  const [values, setValues] = useState(() => items.map((k) => k.value));
  const [flashes, setFlashes] = useState(() => items.map(() => 0));
  const tick = useRef(0);
  const flash = (idx: number[]) => setFlashes((f) => f.map((v, i) => (idx.includes(i) ? v + 1 : v)));
  const changePreset = (p: Preset) => {
    if (p === preset) return;
    setPreset(p);
    const f = PRESETS.find((x) => x.key === p)?.f ?? 1;
    setValues(items.map((k) => (k.kind === "int" || k.kind === "money" ? Math.round(k.value * f) : +(k.value * (0.92 + f * 0.08)).toFixed(2))));
    flash(items.map((_, i) => i));
  };
  useEffect(() => {
    if (!live) return;
    const t = window.setInterval(() => {
      if (document.hidden) return;
      tick.current += 1;
      const n = tick.current;
      setValues((vs) => vs.map((v, i) => (i === 0 ? v + Math.max(1, Math.round(Math.sin(n * 0.7) * 6 + 9)) : i === 2 && n % 3 === 0 ? v + 1 : v)));
      flash(n % 3 === 0 ? [0, 2] : [0]);
    }, 4500);
    return () => window.clearInterval(t);
  }, [live]);
  return { preset, changePreset, values, flashes };
}

function OverviewView({ ctx, live, firstName }: { ctx: Ctx; live: boolean; firstName: string }) {
  const k = useKpis(KPIS, live);
  return (
    <>
      <PageHead
        title="Realtime overview"
        badge={
          live ? (
            <span className="ks-live">
              <i aria-hidden />
              Live
            </span>
          ) : undefined
        }
        sub={`Welcome back, ${firstName}. Traffic, spend and leads across every connected source.`}
        tools={<RangeButton value={k.preset} onChange={k.changePreset} />}
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 content-start gap-4">
          <Land i={1} className="ks-card p-2.5" label="Key metrics">
            <KpiStrip items={KPIS} values={k.values} flashes={k.flashes} />
          </Land>
          <TrendsCard i={2} ctx={ctx} />
          <LeadsCard i={3} ctx={ctx} />
        </div>
        <aside className="grid min-w-0 content-start gap-4 md:grid-cols-2 xl:grid-cols-1" aria-label="Social">
          <SocialRail start={2} ctx={ctx} />
        </aside>
      </div>
    </>
  );
}

/* ------------------------------------------------------------- paid ads */

function PaidView({ ctx, live }: { ctx: Ctx; live: boolean }) {
  const k = useKpis(PAID_KPIS, false);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [table, setTable] = useState(false);
  const [camps, setCamps] = useState<Campaign[]>(CAMPAIGNS);
  const [status, setStatus] = useState<CampStatus | "all">("all");
  const series: Series[] = [
    { key: "spend", name: "Spend", color: "var(--ks-s2)", values: SPEND },
    { key: "rev", name: "Revenue", color: "var(--ks-brand)", values: REVENUE },
  ];
  const toggle = (key: string) => {
    if (series.filter((s) => !hidden[s.key]).length === 1 && !hidden[key]) return;
    setHidden((h) => ({ ...h, [key]: !h[key] }));
  };
  const flip = (c: Campaign) => {
    const prev = c.status;
    const next: CampStatus = c.status === "Paused" ? "Active" : "Paused";
    setCamps((cs) => cs.map((x) => (x.id === c.id ? { ...x, status: next } : x)));
    ctx.notify(`${c.name} ${next === "Paused" ? "paused" : "resumed"}`, () => setCamps((cs) => cs.map((x) => (x.id === c.id ? { ...x, status: prev } : x))));
  };
  const list = camps.filter((c) => status === "all" || c.status === status);
  const total = SPLIT.reduce((a, b) => a + b.value, 0);
  const statusCls: Record<CampStatus, string> = { Active: "ks-status--good", Paused: "ks-status--off", Learning: "ks-status--info" };
  const platColor: Record<Campaign["platform"], string> = { Google: "var(--ks-brand)", Meta: "var(--ks-s2)", LinkedIn: "var(--ks-s3)" };
  const sorted = [...CREATIVES].sort((a, b) => b.ctr - a.ctr);

  return (
    <>
      <PageHead title="Paid ads" sub="Every paid channel in one ledger: what it cost and what came back." tools={<RangeButton value={k.preset} onChange={k.changePreset} />} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 content-start gap-4">
          <Land i={1} className="ks-card p-2.5" label="Key metrics">
            <KpiStrip items={PAID_KPIS} values={k.values} flashes={k.flashes} />
          </Land>
          <Land i={2} className="ks-card" label="Spend and revenue">
            <CardHead title="Spend and revenue" tools={<TableToggle on={table} onChange={() => setTable((t) => !t)} />} />
            <LegendToggles series={series} hidden={hidden} onToggle={toggle} />
            <Swap k={table ? "t" : "c"}>
              {table ? (
                <DataTable head={["Week", "Spend", "Revenue", "ROAS"]} rows={WEEKS.map((wk, wi) => [wk, FMT.money(SPEND[wi]), FMT.money(REVENUE[wi]), FMT.x(REVENUE[wi] / SPEND[wi])])} />
              ) : (
                <BarChart categories={WEEKS} series={series} hidden={hidden} height={230} yFormat={(v) => `$${cf.format(v)}`} tipFormat={FMT.money} label="Spend and revenue per week" />
              )}
            </Swap>
          </Land>
          <Land i={3} className="ks-card @container" label="Campaigns">
            <CardHead
              title="Campaigns"
              tools={
                <Dropdown
                  label="Campaign status"
                  items={(["all", "Active", "Paused", "Learning"] as const).map((s) => ({ key: s, label: s === "all" ? "All statuses" : s, checked: status === s, onSelect: () => setStatus(s) }))}
                  trigger={(p) => (
                    <button type="button" className="ks-pill" {...p}>
                      <span>{status === "all" ? "All statuses" : status}</span>
                      <ChevronDown size={14} className="ks-chev" aria-hidden />
                    </button>
                  )}
                />
              }
            />
            <div className="hidden grid-cols-[minmax(0,1.5fr)_96px_100px_minmax(140px,1fr)_56px_60px_48px] gap-x-3 border-b border-[var(--ks-hair2)] px-2 pb-3 text-[13px] font-semibold text-[var(--ks-muted)] @3xl:grid" aria-hidden>
              <span>Campaign</span>
              <span>Platform</span>
              <span>Status</span>
              <span>Budget</span>
              <span className="text-right">Conv.</span>
              <span className="text-right">ROAS</span>
              <span />
            </div>
            <Swap k={status}>
              <ul className="text-sm">
                {list.map((c, ci) => (
                  <motion.li
                    key={c.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: ci * 0.04, duration: 0.4, ease: EASE }}
                    className="ks-num grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b border-[var(--ks-hair)] px-2 py-3 last:border-0 @3xl:grid-cols-[minmax(0,1.5fr)_96px_100px_minmax(140px,1fr)_56px_60px_48px]"
                  >
                    <strong className="truncate font-semibold">{c.name}</strong>
                    <span className="hidden items-center gap-1.5 text-[var(--ks-muted)] @3xl:inline-flex">
                      <span className="h-2 w-2 rounded-[2px]" style={{ background: platColor[c.platform] }} />
                      {c.platform}
                    </span>
                    <span className={`ks-status ${statusCls[c.status]} justify-self-end @3xl:justify-self-start`}>
                      <span className="ks-dot" />
                      {c.status}
                    </span>
                    <span className="col-span-2 flex flex-col gap-1.5 @3xl:col-span-1">
                      <Meter value={c.spent} max={c.budget} color={c.spent / c.budget > 0.95 ? "var(--ks-warn)" : "var(--ks-brand)"} delay={0.3 + ci * 0.08} label={`${c.name} budget used`} />
                      <span className="whitespace-nowrap text-[13px]">
                        <strong>{FMT.money(c.spent)}</strong> <span className="text-[var(--ks-muted)]">/ {FMT.money(c.budget)}</span>
                        <span className="text-[var(--ks-muted)] @3xl:hidden">
                          {" "}
                          · {c.platform} · {c.conv} conv. · {FMT.x(c.roas)}
                        </span>
                      </span>
                    </span>
                    <span className="hidden text-right @3xl:block">{c.conv}</span>
                    <strong className={`hidden text-right @3xl:block ${c.roas >= 3 ? "text-[var(--ks-good)]" : c.roas < 2 ? "text-[var(--ks-bad)]" : ""}`}>{FMT.x(c.roas)}</strong>
                    <span className="col-span-2 flex items-center justify-between @3xl:col-span-1 @3xl:justify-end">
                      <span className="text-[13px] text-[var(--ks-muted)] @3xl:hidden">{c.status === "Paused" ? "Paused" : "Running"}</span>
                      <Switch on={c.status !== "Paused"} onChange={() => flip(c)} label={`${c.name} running`} />
                    </span>
                  </motion.li>
                ))}
              </ul>
            </Swap>
            {list.length === 0 && <p className="py-10 text-center text-sm text-[var(--ks-muted)]">No {status.toString().toLowerCase()} campaigns right now.</p>}
          </Land>
        </div>
        <aside className="grid min-w-0 content-start gap-4 md:grid-cols-2 xl:grid-cols-1" aria-label="Breakdowns">
          <Land i={2} className="ks-card flex flex-col" label="Spend by platform">
            <CardHead title="Spend by platform" />
            <p className="-mt-2 mb-3.5 text-sm text-[var(--ks-muted)]">Last 30 days. Smaller channels fold into Other.</p>
            <motion.div className="flex h-3.5 origin-left gap-0.5 overflow-hidden rounded-[7px]" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1, delay: 0.35, ease: EASE }} role="img" aria-label="Spend split by platform">
              {SPLIT.map((s) => (
                <span key={s.name} className="block h-full min-w-0.5" style={{ width: `${(s.value / total) * 100}%`, background: s.color }} />
              ))}
            </motion.div>
            <ul className="mt-3.5 flex flex-col gap-2 text-sm">
              {SPLIT.map((s) => (
                <li key={s.name} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} />
                  <span>{s.name}</span>
                  <strong className="ks-num">{FMT.money(s.value)}</strong>
                  <span className="ks-num w-10 text-right text-[13px] text-[var(--ks-faint)]">{Math.round((s.value / total) * 100)}%</span>
                </li>
              ))}
            </ul>
          </Land>
          <Land i={3} className="ks-card flex flex-col" label="Creatives">
            <CardHead title="Creatives" tools={<span className="ks-pill pointer-events-none">By CTR</span>} />
            <ul className="flex flex-col gap-2.5">
              {sorted.map((c, ci) => {
                const Icon = c.icon;
                return (
                  <motion.li
                    key={c.name}
                    className={`relative grid grid-cols-[48px_1fr_auto] items-center gap-3 rounded-[14px] p-2 ${ci === 0 ? "bg-[var(--ks-soft)]" : "bg-[var(--ks-well)]"}`}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: 0.4 + ci * 0.07, ease: EASE }}
                  >
                    <span className="grid h-12 w-12 place-items-center rounded-[10px] text-white" style={{ background: `linear-gradient(135deg, ${c.tint}, color-mix(in oklab, ${c.tint} 55%, #000))` }} aria-hidden>
                      <Icon size={20} />
                    </span>
                    <span className="flex min-w-0 flex-col text-sm leading-tight">
                      <strong className="truncate">{c.name}</strong>
                      <span className="text-[var(--ks-muted)]">{c.kind} · click-through</span>
                    </span>
                    <strong className="ks-num text-lg tracking-[-0.02em]">{c.ctr.toFixed(1)}%</strong>
                    {ci === 0 && (
                      <span className="absolute -top-2.5 right-2.5 inline-flex h-5 items-center gap-1 rounded-full bg-[var(--ks-brand)] px-2 text-[11px] font-semibold text-white">
                        <Sparkles size={10} aria-hidden />
                        Best
                      </span>
                    )}
                  </motion.li>
                );
              })}
            </ul>
            {live && (
              <p className="mt-auto flex items-center gap-2 pt-4 text-[13px] text-[var(--ks-muted)]">
                <span className="ks-live">
                  <i aria-hidden />
                </span>
                Ranked from live click data
              </p>
            )}
          </Land>
        </aside>
      </div>
    </>
  );
}

/* --------------------------------------------------------------- sources */

const SRC_STATUS: Record<SrcStatus, { label: string; cls: string }> = {
  connected: { label: "Connected", cls: "ks-status--good" },
  syncing: { label: "Syncing", cls: "ks-status--info" },
  attention: { label: "Needs attention", cls: "ks-status--warn" },
};

function SourcesView({ ctx }: { ctx: Ctx }) {
  const [sources, setSources] = useState<Source[]>(SOURCES);
  const [syncing, setSyncing] = useState<Record<string, boolean>>({});
  const [requested, setRequested] = useState<Record<string, boolean>>({});
  const reduce = useReducedMotion();
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const sync = (s: Source) => {
    if (syncing[s.key]) return;
    setSyncing((m) => ({ ...m, [s.key]: true }));
    const t = window.setTimeout(
      () => {
        setSyncing((m) => ({ ...m, [s.key]: false }));
        setSources((ss) => ss.map((x) => (x.key === s.key ? { ...x, status: "connected", lastSync: "just now", rows: x.rows + 120 + Math.round(x.rows * 0.004) } : x)));
        ctx.notify(`${s.name} synced`);
      },
      reduce ? 50 : 2200,
    );
    timers.current.push(t);
  };
  const ok = sources.filter((s) => s.status === "connected").length;
  return (
    <>
      <PageHead title="Data sources" sub="Where the numbers come from. Connect, sync and check each account." badge={<span className="ks-pill pointer-events-none ks-num">{ok} of {sources.length} healthy</span>} />
      <div className="grid gap-4 md:grid-cols-2">
        {sources.map((s, si) => {
          const st = SRC_STATUS[s.status];
          const busy = !!syncing[s.key];
          return (
            <Land key={s.key} i={1 + si} className="ks-card flex flex-col gap-3" label={s.name}>
              <header className="flex items-center gap-3">
                <span className="grid h-[38px] w-[38px] flex-none place-items-center rounded-[10px] bg-[var(--ks-well)] text-[var(--ks-ink)]">
                  <BrandGlyph kind={s.key} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <h2 className="ks-title truncate">{s.name}</h2>
                  <span className="truncate text-sm text-[var(--ks-muted)]">{s.account}</span>
                </div>
                <span className={`ks-status ${busy ? "ks-status--info" : st.cls}`}>
                  <span className="ks-dot" />
                  <span className="hidden sm:inline">{busy ? "Syncing" : st.label}</span>
                </span>
              </header>
              <p className="text-sm text-[var(--ks-muted)]">{s.desc}</p>
              {s.status === "attention" && !busy && (
                <p className="flex items-center gap-2 rounded-[14px] bg-[var(--ks-warn-bg)] px-3.5 py-2.5 text-sm font-medium text-[var(--ks-warn)]">
                  <TriangleAlert size={16} aria-hidden />
                  Sync to refresh the token
                </p>
              )}
              <dl className="flex gap-7 text-sm">
                <div>
                  <dt className="text-[13px] text-[var(--ks-faint)]">Last sync</dt>
                  <dd className="font-medium">{busy ? "syncing…" : s.lastSync}</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-[var(--ks-faint)]">Rows</dt>
                  <dd className="ks-num font-medium">
                    <CountUp value={s.rows} format={FMT.int} delay={0.3} duration={0.9} />
                  </dd>
                </div>
              </dl>
              <div className="mt-auto flex flex-wrap items-center gap-2">
                <button type="button" className="ks-btn ks-btn--ghost" disabled={busy} onClick={() => sync(s)}>
                  <RefreshCw size={16} className={busy ? "ks-spin" : ""} aria-hidden />
                  <span>{busy ? "Syncing…" : "Sync now"}</span>
                </button>
                <AnimatePresence>
                  {busy && (
                    <motion.span className="block h-1 flex-[1_1_100%] overflow-hidden rounded-sm bg-[var(--ks-well2)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden>
                      <motion.span className="block h-full origin-left bg-[var(--ks-brand)]" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 2.2, ease: [0.45, 0, 0.55, 1] }} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </Land>
          );
        })}
      </div>
      <Land i={5} className="ks-card mt-4" label="Add a source">
        <CardHead title="Add a source" />
        <ul className="flex flex-col">
          {MORE_SOURCES.map((m) => (
            <li key={m.name} className="flex items-center justify-between gap-3 border-b border-[var(--ks-hair)] py-3 last:border-0">
              <div className="flex min-w-0 flex-col text-sm">
                <strong>{m.name}</strong>
                <span className="text-[var(--ks-muted)]">{m.desc}</span>
              </div>
              <button
                type="button"
                className={`ks-btn ks-btn--sm ${requested[m.name] ? "ks-btn--soft" : "ks-btn--ghost"}`}
                disabled={!!requested[m.name]}
                onClick={() => {
                  setRequested((r) => ({ ...r, [m.name]: true }));
                  ctx.notify(`${m.name} connector requested`, () => setRequested((r) => ({ ...r, [m.name]: false })));
                }}
              >
                {requested[m.name] ? (
                  <>
                    <Check size={14} aria-hidden /> Requested
                  </>
                ) : (
                  <>
                    <Plus size={14} aria-hidden /> Connect
                  </>
                )}
              </button>
            </li>
          ))}
        </ul>
      </Land>
    </>
  );
}

/* ----------------------------------------------------- full-template pages */

function SB({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return <div className={`relative min-w-0 rounded-[12px] bg-[var(--ks-card)] p-3 shadow-[0_1px_2px_rgba(16,24,39,.05)] ${className}`}>{children}</div>;
}

function Bone({ className = "" }: { className?: string }) {
  return <span className={`block h-2 rounded-full bg-[var(--ks-hair2)] ${className}`} />;
}

function SLine({ d, area = true, className = "" }: { d: string; area?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 300 100" preserveAspectRatio="none" className={`block min-h-[64px] w-full flex-1 ${className}`}>
      {area && <path d={`${d} V100 H0Z`} style={{ fill: "var(--ks-soft2)" }} />}
      <path d={d} fill="none" strokeWidth={2.25} vectorEffect="non-scaling-stroke" style={{ stroke: "var(--ks-brand)" }} />
    </svg>
  );
}

function SSpark({ i }: { i: number }) {
  const d = ["M0 20 L20 15 L40 17 L60 9 L80 11 L100 4", "M0 16 L20 18 L40 11 L60 13 L80 7 L100 8", "M0 13 L20 11 L40 15 L60 7 L80 9 L100 5", "M0 8 L20 11 L40 9 L60 14 L80 12 L100 15"][i % 4];
  return (
    <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="block h-5 w-full">
      <path d={d} fill="none" strokeWidth={1.75} vectorEffect="non-scaling-stroke" style={{ stroke: "var(--ks-brand)" }} />
    </svg>
  );
}

function SKpis() {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <SB key={i} className={i > 1 ? "hidden sm:block" : ""}>
          <Bone className="w-1/2" />
          <Bone className="mt-3 h-4 w-2/3 bg-[var(--ks-ink)] opacity-45" />
          <span className={`mt-2.5 block h-3 w-10 rounded-[4px] ${i === 1 ? "bg-[var(--ks-bad-bg)]" : "bg-[var(--ks-good-bg)]"}`} />
        </SB>
      ))}
    </div>
  );
}

function SRing({ pct, tone = "var(--ks-good)" }: { pct: number; tone?: string }) {
  return <span className="block aspect-square w-11 flex-none rounded-full [mask:radial-gradient(circle,transparent_56%,#000_57%)]" style={{ background: `conic-gradient(${tone} 0 ${pct}%,var(--ks-well2) 0)` }} />;
}

function SSwitch({ on = true }: { on?: boolean }) {
  return (
    <span className={`relative block h-4 w-7 flex-none rounded-full ${on ? "bg-[var(--ks-brand)]" : "bg-[var(--ks-well2)]"}`}>
      <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white ${on ? "right-0.5" : "left-0.5"}`} />
    </span>
  );
}

function SeoSketch() {
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <SKpis />
      <div className="grid flex-1 gap-2.5 sm:grid-cols-3">
        <SB className="flex flex-col sm:col-span-2">
          <Bone className="w-1/4" />
          <SLine className="mt-3" d="M0 78 C30 74 50 62 80 66 S130 50 160 54 S220 36 250 40 S290 22 300 20" />
        </SB>
        <SB className="hidden content-evenly gap-2 sm:grid">
          {[86, 70, 92].map((p, i) => (
            <span key={i} className="flex items-center gap-2.5">
              <SRing pct={p} />
              <span className="grid flex-1 gap-1.5">
                <Bone className="w-1/3" />
                <Bone className="w-2/3 bg-[var(--ks-good-bg)]" />
              </span>
            </span>
          ))}
        </SB>
      </div>
      <div className="grid flex-1 gap-2.5 sm:grid-cols-3">
        <SB className="grid content-evenly gap-2 sm:col-span-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="flex items-center gap-3 border-b border-[var(--ks-hair)] pb-2 last:border-0 last:pb-0">
              <Bone className="w-1/3" />
              <span className={`h-5 w-6 flex-none rounded-[5px] ${i < 2 ? "bg-[var(--ks-soft2)]" : "bg-[var(--ks-well)]"}`} />
              <Bone className="hidden w-8 sm:block" />
              <span className="ml-auto w-16">
                <SSpark i={i} />
              </span>
            </span>
          ))}
        </SB>
        <SB className="hidden flex-col justify-evenly gap-2 sm:flex">
          <Bone className="h-6 w-1/3 bg-[var(--ks-ink)] opacity-45" />
          <span className="block h-2 overflow-hidden rounded-full bg-[var(--ks-well2)]">
            <span className="block h-full w-[58%] rounded-full bg-[var(--ks-brand)]" />
          </span>
          {[0, 1, 2].map((i) => (
            <span key={i} className="flex justify-between gap-2">
              <Bone className="w-1/2" />
              <Bone className="w-1/5" />
            </span>
          ))}
          <span className="h-7 rounded-full bg-[var(--ks-soft2)]" />
        </SB>
      </div>
    </div>
  );
}

function SocialSketch() {
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <SB key={i}>
            <span className="flex items-center gap-2">
              <span className="h-5 w-5 flex-none rounded-[6px] bg-[var(--ks-well2)]" />
              <Bone className="flex-1" />
            </span>
            <Bone className="mt-3 h-4 w-2/3 bg-[var(--ks-ink)] opacity-45" />
            <span className="mt-2 block">
              <SSpark i={i} />
            </span>
          </SB>
        ))}
      </div>
      <SB className="flex flex-1 flex-col">
        <span className="flex gap-3">
          {["var(--ks-brand)", "var(--ks-s3)", "var(--ks-s2)"].map((c) => (
            <span key={c} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
              <Bone className="w-10" />
            </span>
          ))}
        </span>
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" className="mt-3 block min-h-[64px] w-full flex-1">
          {[
            ["M0 70 C60 66 110 52 170 44 S260 24 300 18", "var(--ks-brand)"],
            ["M0 70 C60 70 120 68 180 66 S260 62 300 60", "var(--ks-s3)"],
            ["M0 70 C60 62 120 56 180 46 S260 36 300 30", "var(--ks-s2)"],
          ].map(([d, c]) => (
            <path key={c} d={d} fill="none" strokeWidth={2} vectorEffect="non-scaling-stroke" style={{ stroke: c }} />
          ))}
        </svg>
      </SB>
      <div className="grid flex-1 gap-2.5 sm:grid-cols-2">
        <SB className="grid content-center">
          <div className="grid grid-cols-12 gap-[3px]">
            {Array.from({ length: 84 }, (_, i) => {
              const col = i % 12;
              const row = Math.floor(i / 12);
              const base = col < 3 ? 0.1 : col < 5 ? 0.35 : col < 7 ? 0.7 : col < 9 ? 0.55 : col < 11 ? 0.85 : 0.3;
              const v = Math.max(0.08, Math.min(1, base * (row === 0 || row === 6 ? 0.8 : 1) + (((i * 37) % 7) - 3) * 0.04));
              return <span key={i} className="aspect-square rounded-[3px]" style={{ background: `color-mix(in oklab,var(--ks-brand) ${Math.round(v * 100)}%,var(--ks-well))` }} />;
            })}
          </div>
        </SB>
        <SB className="hidden content-evenly gap-2.5 sm:grid">
          {[100, 62, 34, 16].map((w, i) => (
            <span key={w} className="flex items-center gap-2.5">
              <Bone className="w-14 flex-none" />
              <span className="h-3.5 flex-1 overflow-hidden rounded-[5px] bg-[var(--ks-well)]">
                <span className="block h-full rounded-[5px]" style={{ width: `${w}%`, background: `color-mix(in oklab,var(--ks-brand) ${100 - i * 20}%,var(--ks-card))` }} />
              </span>
            </span>
          ))}
        </SB>
      </div>
    </div>
  );
}

function StackBar({ parts }: { parts: number[] }) {
  return (
    <span className="flex h-3.5 w-full overflow-hidden rounded-[5px]">
      {parts.map((p, i) => (
        <span key={i} className="h-full" style={{ width: `${p}%`, background: `color-mix(in oklab,var(--ks-brand) ${100 - i * 28}%,var(--ks-card))` }} />
      ))}
    </span>
  );
}

function GaSketch() {
  const weeks = [40, 44, 43, 48, 47, 52, 51, 55, 57, 63, 60, 70, 72, 68, 80, 84];
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <SKpis />
      <div className="grid flex-1 gap-2.5 sm:grid-cols-3 sm:grid-rows-[2fr_1fr]">
        <SB className="flex flex-col sm:col-span-2">
          <Bone className="w-1/4" />
          <div className="mt-3 flex min-h-[90px] flex-1 items-end gap-[5px]">
            {weeks.map((h, i) => (
              <span key={i} className={`flex h-full flex-1 flex-col justify-end ${i % 2 ? "hidden sm:flex" : ""}`}>
                <span className="block rounded-t-[3px]" style={{ height: `${h * 0.22}%`, background: "color-mix(in oklab,var(--ks-brand) 44%,var(--ks-card))" }} />
                <span className="block" style={{ height: `${h * 0.26}%`, background: "color-mix(in oklab,var(--ks-brand) 72%,var(--ks-card))" }} />
                <span className="block" style={{ height: `${h * 0.5}%`, background: "var(--ks-brand)" }} />
              </span>
            ))}
          </div>
        </SB>
        <SB className="hidden content-evenly gap-2 sm:row-span-2 sm:grid">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--ks-good)]" />
            <Bone className="w-1/3 bg-[var(--ks-good-bg)]" />
          </span>
          {[100, 50, 41, 29, 22, 16].map((w) => (
            <span key={w} className="grid gap-1.5">
              <Bone className="w-1/2" />
              <span className="block h-3 rounded-[4px] bg-[var(--ks-brand)]" style={{ width: `${w}%` }} />
            </span>
          ))}
        </SB>
        <SB className="grid content-center gap-3 sm:col-span-2">
          <Bone className="w-1/5" />
          <StackBar parts={[58, 36, 6]} />
        </SB>
      </div>
    </div>
  );
}

function GadsSketch() {
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <div className="grid flex-1 gap-2.5 sm:grid-cols-3">
        <SB className="flex flex-col sm:col-span-2">
          <Bone className="w-1/4" />
          <SLine className="mt-3" d="M0 50 C20 42 40 58 60 48 S100 30 120 44 S160 60 180 46 S230 34 250 42 S285 36 300 30" />
        </SB>
        <SB className="hidden flex-col sm:flex">
          <Bone className="w-1/3" />
          <div className="mt-3 flex min-h-[80px] flex-1 items-end gap-1">
            {[0, 1, 1, 3, 6, 9, 14, 11, 7, 3].map((v, i) => (
              <span key={i} className="flex-1 rounded-t-[3px] bg-[var(--ks-brand)]" style={{ height: `${Math.max(3, (v / 14) * 100)}%`, opacity: v ? 1 : 0.3 }} />
            ))}
          </div>
        </SB>
      </div>
      <SB className="grid flex-1 content-evenly gap-2">
        {[0, 1, 2, 3, 4].map((i) => {
          const kept = i !== 2 && i !== 4;
          return (
            <span key={i} className="flex items-center gap-3 border-b border-[var(--ks-hair)] pb-2 last:border-0 last:pb-0">
              <Bone className="w-1/3" />
              <Bone className="ml-auto w-8" />
              <Bone className="hidden w-10 sm:block" />
              <Bone className="hidden w-6 sm:block" />
              <span className={`h-5 w-16 flex-none rounded-[5px] ${kept ? "bg-[var(--ks-good-bg)]" : "bg-[var(--ks-bad-bg)]"}`} />
            </span>
          );
        })}
      </SB>
    </div>
  );
}

function MetaSketch() {
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <span className="flex items-center gap-2.5 rounded-[12px] bg-[var(--ks-warn-bg)] px-3 py-2.5">
        <TriangleAlert size={14} className="flex-none text-[var(--ks-warn)]" aria-hidden />
        <span className="block h-2 w-2/3 rounded-full bg-[var(--ks-warn)] opacity-40" />
      </span>
      <SB className="grid flex-1 content-evenly gap-2">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="flex items-center gap-3 border-b border-[var(--ks-hair)] pb-2 last:border-0 last:pb-0">
            <Bone className="w-1/3" />
            <span className={`h-2 w-2 flex-none rounded-full ${i === 2 ? "bg-[var(--ks-faint)]" : "bg-[var(--ks-good)]"}`} />
            <Bone className="ml-auto w-10" />
            <Bone className="hidden w-6 sm:block" />
            <Bone className="hidden w-8 sm:block" />
            <Bone className="w-6 bg-[var(--ks-ink)] opacity-60" />
          </span>
        ))}
      </SB>
      <div className="grid flex-1 gap-2.5 sm:grid-cols-3">
        <SB className="flex flex-col">
          <Bone className="w-1/3" />
          <SLine className="mt-3" area={false} d="M0 60 C25 40 45 70 70 50 S110 30 140 48 S190 62 220 40 S270 30 300 36" />
        </SB>
        {[
          [46, 38, 16],
          [14, 38, 29, 19],
        ].map((parts, k) => (
          <SB key={k} className="hidden content-evenly gap-2.5 sm:grid">
            <Bone className="w-1/3" />
            <StackBar parts={parts} />
            {parts.map((p, i) => (
              <span key={i} className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: `color-mix(in oklab,var(--ks-brand) ${100 - i * 28}%,var(--ks-card))` }} />
                <Bone className="w-1/3" />
                <Bone className="ml-auto w-5" />
              </span>
            ))}
          </SB>
        ))}
      </div>
    </div>
  );
}

function PlatformsSketch() {
  return (
    <div className="grid flex-1 auto-rows-fr gap-2.5 sm:grid-cols-2">
      {[0.72, 0.31, 0.88, 0].map((life, i) => (
        <SB key={i} className={`flex flex-col justify-evenly gap-2.5 ${life ? "" : "opacity-60"} ${i > 1 ? "hidden sm:flex" : ""}`}>
          <span className="flex items-center gap-2.5">
            <span className="h-9 w-9 flex-none rounded-[10px] bg-[var(--ks-well2)]" />
            <span className="grid flex-1 gap-1.5">
              <Bone className="h-2.5 w-1/2 bg-[var(--ks-ink)] opacity-60" />
              <Bone className="w-2/3" />
            </span>
            <SSwitch on={life > 0} />
          </span>
          <Bone className="w-1/4" />
          <span className="flex flex-wrap gap-1.5">
            {[0, 1, 2].slice(0, 3 - (i % 2)).map((t) => (
              <span key={t} className="h-5 w-14 rounded-[5px] bg-[var(--ks-info-bg)]" />
            ))}
          </span>
          <span className="flex justify-between gap-2">
            <Bone className="w-1/4" />
            <Bone className="w-1/5" />
          </span>
          <span className="block h-2 overflow-hidden rounded-full bg-[var(--ks-well2)]">
            <span className="block h-full rounded-full" style={{ width: `${life * 100}%`, background: life < 0.4 ? "var(--ks-warn)" : "var(--ks-brand)" }} />
          </span>
        </SB>
      ))}
    </div>
  );
}

function ReportsSketch() {
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <SB className="grid gap-3">
        <Bone className="w-1/5" />
        <span className="flex flex-wrap gap-1.5">
          {[56, 48, 44, 36, 52, 46, 64].map((w, i) => (
            <span key={i} className={`h-6 rounded-full ${i < 4 ? "bg-[var(--ks-soft2)]" : "bg-[var(--ks-well)]"}`} style={{ width: w }} />
          ))}
        </span>
        <span className="grid gap-2 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <span key={i} className={`grid gap-1.5 ${i ? "hidden sm:grid" : ""}`}>
              <Bone className="w-1/3" />
              <span className="h-8 rounded-[8px] border border-[var(--ks-hair2)]" />
            </span>
          ))}
        </span>
        <span className="h-8 w-40 rounded-full bg-[var(--ks-brand)]" />
      </SB>
      <div className="grid flex-1 gap-2.5 sm:grid-cols-2">
        <SB className="grid content-evenly gap-2">
          {[true, true, false].map((on, i) => (
            <span key={i} className={`flex items-center gap-2.5 border-b border-[var(--ks-hair)] pb-2 last:border-0 last:pb-0 ${on ? "" : "opacity-60"}`}>
              <span className="grid flex-1 gap-1.5">
                <Bone className="w-2/3 bg-[var(--ks-ink)] opacity-60" />
                <Bone className="w-1/2" />
              </span>
              <span className="flex -space-x-1.5">
                {[0, 1].slice(0, i === 0 ? 2 : 1).map((a) => (
                  <span key={a} className="h-6 w-6 rounded-full border-2 border-[var(--ks-card)] bg-[var(--ks-soft2)]" />
                ))}
              </span>
              <SSwitch on={on} />
            </span>
          ))}
        </SB>
        <SB className="hidden content-evenly gap-2 sm:grid">
          {["PDF", "CSV", "PDF", "PNG"].map((t, i) => (
            <span key={i} className="flex items-center gap-2.5">
              <span className={`grid h-8 w-8 flex-none place-items-center rounded-[8px] text-[9px] font-bold ${t === "CSV" ? "bg-[var(--ks-good-bg)] text-[var(--ks-good)]" : t === "PNG" ? "bg-[var(--ks-info-bg)] text-[var(--ks-info)]" : "bg-[var(--ks-bad-bg)] text-[var(--ks-bad)]"}`}>{t}</span>
              <span className="grid flex-1 gap-1.5">
                <Bone className="w-3/4" />
                <Bone className="w-1/3" />
              </span>
              <span className="h-6 w-6 flex-none rounded-[7px] bg-[var(--ks-well)]" />
            </span>
          ))}
        </SB>
      </div>
    </div>
  );
}

const SKETCH: Record<FullView, () => ReactNode> = {
  seo: SeoSketch,
  social: SocialSketch,
  ga: GaSketch,
  gads: GadsSketch,
  meta: MetaSketch,
  platforms: PlatformsSketch,
  reports: ReportsSketch,
};

function LockedView({ id }: { id: FullView }) {
  const page = FULL[id];
  const nav = NAV.find((n) => n.key === id);
  const Icon = nav?.icon ?? Lock;
  const name = nav?.label ?? page.title;
  const Sketch = SKETCH[id];
  return (
    <>
      <PageHead title={page.title} sub={page.sub} badge={page.crumb ? <span className="ks-tag ks-tag--quiet">{page.crumb}</span> : undefined} />
      <div className="ks-locked">
        <Land i={1} className="ks-card flex flex-col" label={`${name} in the full template`}>
          <div className="ks-hero relative overflow-hidden rounded-[18px] p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="grid h-10 w-10 flex-none place-items-center rounded-[12px] bg-white/15">
                <Icon size={20} strokeWidth={1.8} aria-hidden />
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[12.5px] font-semibold tracking-[0.01em]">
                <Lock size={14} strokeWidth={2.2} aria-hidden />
                Included in the full Kestrel template
              </span>
            </div>
            <h2 className="mt-4 text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] sm:text-[30px]">What this page holds in the full template</h2>
            <p className="mt-2 text-[15px] leading-[1.45] text-white/80">{name} is one of the pages in the complete Kestrel app. Here is what it does:</p>
          </div>
          <ul className="mt-5 grid gap-3.5 px-1">
            {page.points.map((pt, i) => (
              <motion.li key={pt} className="flex gap-3 text-[15.5px] font-medium leading-[1.5]" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.25 + i * 0.06, ease: EASE }}>
                <span aria-hidden className="mt-[8px] h-2.5 w-2.5 flex-none rounded-full bg-[var(--ks-brand)]" />
                {pt}
              </motion.li>
            ))}
          </ul>
        </Land>
        <Land i={2} as="div" className="ks-card flex min-h-[440px] flex-col p-3 sm:p-4">
          <div aria-hidden="true" className="pointer-events-none flex flex-1 select-none flex-col rounded-[16px] bg-[var(--ks-well)] p-2.5 sm:p-3">
            <Sketch />
          </div>
        </Land>
      </div>
    </>
  );
}

/* --------------------------------------------------------------- settings */

/** The template's four accents (theme.js ACCENTS). */
const ACCENTS = [
  { key: "azure", name: "Azure", hex: "#1d62de" },
  { key: "violet", name: "Violet", hex: "#6b3fd6" },
  { key: "rose", name: "Rose", hex: "#c8457f" },
  { key: "teal", name: "Teal", hex: "#1e9e8a" },
];
const TIME_ZONES = ["Europe/Stockholm", "Europe/London", "America/New_York", "Asia/Dhaka"];
const ROLES = ["Admin", "Editor", "Viewer"] as const;
type Role = (typeof ROLES)[number];
const PHOTO_TINTS = ["var(--ks-brand)", "#d4932c", "#d4486f", "#1f8a4c", "#6a45d4"];
const NOTIFS = [
  { key: "lead", title: "New lead", sub: "Email and in-app when a lead lands.", on: true },
  { key: "review", title: "Lead needs review", sub: "When the AI score is uncertain.", on: true },
  { key: "budget", title: "Budget at 90%", sub: "Before a campaign runs dry.", on: true },
  { key: "weekly", title: "Weekly summary", sub: "Monday morning digest.", on: false },
  { key: "rank", title: "Ranking changes", sub: "When a tracked keyword moves 3+ places.", on: true },
  { key: "source", title: "Source disconnected", sub: "Tokens expiring or sync failures.", on: true },
];
const SETTING_SECTIONS = [
  { id: "profile", label: "Profile" },
  { id: "appearance", label: "Appearance" },
  { id: "notifications", label: "Notifications" },
  { id: "team", label: "Team" },
  { id: "usage", label: "Plan usage" },
  { id: "danger", label: "Danger zone" },
];

/** Arrow keys move the checked radio, like a native radio group. */
function radioKeys<T>(e: ReactKeyboardEvent<HTMLElement>, values: readonly T[], value: T, set: (v: T) => void) {
  const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
  if (!d && e.key !== "Home" && e.key !== "End") return;
  e.preventDefault();
  const i = Math.max(0, values.indexOf(value));
  const n = e.key === "Home" ? 0 : e.key === "End" ? values.length - 1 : (i + d + values.length) % values.length;
  set(values[n]);
  const group = e.currentTarget.closest("[role=radiogroup]");
  requestAnimationFrame(() => group?.querySelectorAll<HTMLElement>("[role=radio]")[n]?.focus());
}

function Seg<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string; icon?: LucideIcon }[]; value: T; onChange: (v: T) => void }) {
  const id = useId();
  const values = options.map((o) => o.value);
  return (
    <div role="radiogroup" aria-label={label} className="ks-seg">
      {options.map((o) => {
        const on = o.value === value;
        const Icon = o.icon;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} className="ks-seg__btn" onClick={() => onChange(o.value)} onKeyDown={(e) => radioKeys(e, values, value, onChange)}>
            {on && <motion.span layoutId={`${id}-ink`} className="absolute inset-0 -z-10 rounded-full bg-[var(--ks-card)] shadow-[0_1px_3px_rgba(16,24,39,.12)]" transition={SMOOTH} />}
            {Icon && <Icon size={15} aria-hidden />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function Setting({ title, sub, children, row = false, id }: { title: string; sub: string; children: ReactNode; row?: boolean; id?: string }) {
  return (
    <div className={`ks-setting ${row ? "ks-setting--row" : ""}`}>
      <div className="ks-setting__text">
        <strong id={id} className="font-semibold">
          {title}
        </strong>
        <span>{sub}</span>
      </div>
      {children}
    </div>
  );
}

interface Look {
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  accent: string;
  setAccent: (a: string) => void;
  compact: boolean;
  setCompact: (c: boolean) => void;
  calm: boolean;
  setCalm: (c: boolean) => void;
}

function SettingsView({ ctx, look, name, setName, workspace }: { ctx: Ctx; look: Look; name: string; setName: (n: string) => void; workspace: string }) {
  const uid = useId();
  const first = name.trim().split(/\s+/)[0] || "you";
  const [draft, setDraft] = useState({ name, email: `${first.toLowerCase()}@kestrel.studio`, role: "Head of growth", tz: TIME_ZONES[0] });
  const [saved, setSaved] = useState("");
  const [tint, setTint] = useState(0);
  const [notifs, setNotifs] = useState<Record<string, boolean>>(() => Object.fromEntries(NOTIFS.map((n) => [n.key, n.on])));
  const [roles, setRoles] = useState<Record<string, Role>>(() => Object.fromEntries(TEAM.slice(0, 3).map((t, i) => [t.id, i === 0 ? "Admin" : "Editor"])));
  const [pending, setPending] = useState<string[]>([]);
  const [inviting, setInviting] = useState(false);
  const [email, setEmail] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const inviteRef = useRef<HTMLInputElement>(null);
  const typedRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (inviting) inviteRef.current?.focus();
  }, [inviting]);
  useEffect(() => {
    if (confirming) typedRef.current?.focus();
  }, [confirming]);

  const jump = (id: string) => {
    const el = document.getElementById(`${uid}-${id}`);
    const sc = el?.closest<HTMLElement>(".ks-scroll");
    if (!el || !sc) return;
    const top = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 12;
    const calm = look.calm || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sc.scrollTo({ top, behavior: calm ? "auto" : "smooth" });
    el.focus({ preventScroll: true });
  };

  const field = (k: "name" | "email" | "role", label: string, type = "text") => (
    <label className="ks-label">
      {label}
      <input
        className="ks-input"
        type={type}
        value={draft[k]}
        onChange={(e) => {
          setDraft((d) => ({ ...d, [k]: e.target.value }));
          setSaved("");
        }}
      />
    </label>
  );

  const usage = [
    { label: "Tracked keywords", value: 184, max: 250, color: "var(--ks-brand)" },
    { label: "Connected sources", value: 4, max: 10, color: "var(--ks-brand)" },
    { label: "Team seats", value: 4 + pending.length, max: 5 + Math.max(0, pending.length - 1), color: "var(--ks-warn)" },
  ];
  const secProps = (id: string, i: number) => ({ id: `${uid}-${id}`, tabIndex: -1, i, className: "ks-card ks-sec", label: SETTING_SECTIONS.find((x) => x.id === id)?.label });

  return (
    <>
      <PageHead title="Settings" sub="Your account, how Kestrel looks, who gets told what." />
      <Land i={1} as="div" className="-mt-1.5 mb-4 px-1">
        <nav aria-label="Settings sections" className="flex flex-wrap gap-1">
          {SETTING_SECTIONS.map((x) => (
            <button key={x.id} type="button" onClick={() => jump(x.id)} className="rounded-full px-3 py-1.5 text-sm font-medium text-[var(--ks-muted)] transition-colors hover:bg-[var(--ks-well)] hover:text-[var(--ks-ink)]">
              {x.label}
            </button>
          ))}
        </nav>
      </Land>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <div className="grid min-w-0 gap-4">
          {/* profile */}
          <Section {...secProps("profile", 2)}>
            <CardHead title="Profile" />
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
              <div className="flex flex-none flex-col items-center gap-2.5">
                <span className="grid h-[72px] w-[72px] place-items-center rounded-full text-2xl font-semibold text-white transition-colors duration-500" style={{ background: PHOTO_TINTS[tint] }} role="img" aria-label={`Photo of ${draft.name || name}`}>
                  {initials(draft.name || name)}
                </span>
                <button
                  type="button"
                  className="ks-btn ks-btn--ghost ks-btn--sm"
                  onClick={() => {
                    setTint((t) => (t + 1) % PHOTO_TINTS.length);
                    ctx.notify("Photo updated");
                  }}
                >
                  Change photo
                </button>
              </div>
              <form
                className="grid min-w-0 flex-1 gap-3.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (draft.name.trim()) setName(draft.name.trim());
                  setSaved("Saved just now");
                  ctx.notify("Profile saved");
                }}
              >
                {field("name", "Full name")}
                {field("email", "Email", "email")}
                {field("role", "Role")}
                <label className="ks-label">
                  Time zone
                  <select className="ks-input" value={draft.tz} onChange={(e) => setDraft((d) => ({ ...d, tz: e.target.value }))}>
                    {TIME_ZONES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <div className="flex items-center gap-3 pt-1">
                  <button type="submit" className="ks-btn ks-btn--primary">
                    Save changes
                  </button>
                  <span className="text-sm text-[var(--ks-muted)]" aria-live="polite">
                    {saved}
                  </span>
                </div>
              </form>
            </div>
          </Section>

          {/* appearance */}
          <Section {...secProps("appearance", 3)}>
            <CardHead title="Appearance" />
            <Setting title="Theme" sub="System follows your device.">
              <Seg
                label="Theme"
                value={look.mode}
                onChange={look.setMode}
                options={[
                  { value: "system", label: "System", icon: Monitor },
                  { value: "light", label: "Light", icon: Sun },
                  { value: "dark", label: "Dark", icon: Moon },
                ]}
              />
            </Setting>
            <Setting title="Accent" sub="Re-tints buttons, the active page and the first chart series.">
              <div role="radiogroup" aria-label="Accent colour" className="flex gap-2.5 p-1">
                {ACCENTS.map((a, i) => {
                  const on = look.accent.toLowerCase() === a.hex;
                  const focusable = on || (i === 0 && !ACCENTS.some((x) => x.hex === look.accent.toLowerCase()));
                  return (
                    <button
                      key={a.key}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={a.name}
                      title={a.name}
                      tabIndex={focusable ? 0 : -1}
                      className="ks-swatch"
                      style={{ "--sw": a.hex } as CSSProperties}
                      onClick={() => look.setAccent(a.hex)}
                      onKeyDown={(e) =>
                        radioKeys(
                          e,
                          ACCENTS.map((x) => x.hex),
                          look.accent.toLowerCase(),
                          look.setAccent,
                        )
                      }
                    >
                      <Check size={14} strokeWidth={2.8} aria-hidden />
                    </button>
                  );
                })}
              </div>
            </Setting>
            <Setting title="Density" sub="Compact tightens tables and cards.">
              <Seg
                label="Density"
                value={look.compact ? "compact" : "comfortable"}
                onChange={(v) => look.setCompact(v === "compact")}
                options={[
                  { value: "comfortable", label: "Comfortable" },
                  { value: "compact", label: "Compact" },
                ]}
              />
            </Setting>
            <Setting title="Reduce motion" sub="Charts and pages render their end state. Also follows your device setting." row>
              <Switch
                on={look.calm}
                label="Reduce motion"
                onChange={() => {
                  look.setCalm(!look.calm);
                  ctx.notify(look.calm ? "Motion restored" : "Motion reduced");
                }}
              />
            </Setting>
          </Section>

          {/* notifications */}
          <Section {...secProps("notifications", 4)}>
            <CardHead title="Notifications" />
            {NOTIFS.map((n) => (
              <Setting key={n.key} title={n.title} sub={n.sub} row>
                <Switch
                  on={notifs[n.key]}
                  label={n.title}
                  onChange={() => {
                    const next = !notifs[n.key];
                    setNotifs((s) => ({ ...s, [n.key]: next }));
                    ctx.notify(`${n.title}: ${next ? "on" : "off"}`);
                  }}
                />
              </Setting>
            ))}
          </Section>
        </div>

        <div className="grid min-w-0 gap-4">
          {/* team */}
          <Section {...secProps("team", 3)}>
            <CardHead
              title="Team"
              tools={
                <button type="button" className="ks-btn ks-btn--ghost ks-btn--sm" aria-expanded={inviting} onClick={() => setInviting((v) => !v)}>
                  <Plus size={15} aria-hidden />
                  Invite
                </button>
              }
            />
            <AnimatePresence initial={false}>
              {inviting && (
                <motion.form
                  key="invite"
                  className="overflow-hidden"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const em = email.trim();
                    if (!em) return;
                    setPending((p) => [...p, em]);
                    setEmail("");
                    setInviting(false);
                    ctx.notify(`Invite sent to ${em}`);
                  }}
                >
                  <div className="flex flex-col gap-2 pb-3 sm:flex-row">
                    <label className="sr-only" htmlFor={`${uid}-invite`}>
                      Email
                    </label>
                    <input ref={inviteRef} id={`${uid}-invite`} className="ks-input" type="email" required placeholder="colleague@kestrel.studio" value={email} onChange={(e) => setEmail(e.target.value)} />
                    <button type="submit" className="ks-btn ks-btn--primary flex-none">
                      Send invite
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
            <ul className="flex flex-col">
              <li className="grid grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-[var(--ks-hair)] py-2.5">
                <Avatar name={name} hue={PHOTO_TINTS[tint]} size={36} ring={false} />
                <div className="min-w-0 text-sm">
                  <strong className="font-semibold">
                    {name} <span className="ks-tag ks-tag--quiet ml-1 h-5 text-xs">You</span>
                  </strong>
                  <span className="block truncate text-[var(--ks-muted)]">{draft.email}</span>
                </div>
                <span className="ks-pill">Owner</span>
              </li>
              {TEAM.slice(0, 3).map((t) => (
                <li key={t.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-[var(--ks-hair)] py-2.5 last:border-0">
                  <Avatar name={t.name} hue={t.hue} size={36} ring={false} />
                  <div className="min-w-0 text-sm">
                    <strong className="font-semibold">{t.name}</strong>
                    <span className="block truncate text-[var(--ks-muted)]">{t.name.split(" ")[0].toLowerCase()}@kestrel.studio</span>
                  </div>
                  <Dropdown
                    label={`Role for ${t.name}`}
                    items={ROLES.map((r) => ({
                      key: r,
                      label: r,
                      checked: roles[t.id] === r,
                      onSelect: () => {
                        setRoles((s) => ({ ...s, [t.id]: r }));
                        ctx.notify(`${t.name.split(" ")[0]} is now ${r}`);
                      },
                    }))}
                    trigger={(p) => (
                      <button type="button" className="ks-pill" aria-label={`Role for ${t.name}: ${roles[t.id]}`} {...p}>
                        {roles[t.id]}
                        <ChevronDown size={14} className="ks-chev" aria-hidden />
                      </button>
                    )}
                  />
                </li>
              ))}
              <AnimatePresence initial={false}>
                {pending.map((em) => (
                  <motion.li key={em} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 border-t border-[var(--ks-hair)] py-2.5" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--ks-well2)] text-sm font-semibold text-[var(--ks-muted)]">{em[0]?.toUpperCase()}</span>
                    <div className="min-w-0 text-sm">
                      <strong className="block truncate font-semibold">{em}</strong>
                      <span className="text-[var(--ks-muted)]">Invite sent</span>
                    </div>
                    <span className="ks-pill">Pending</span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </Section>

          {/* plan usage */}
          <Section {...secProps("usage", 4)}>
            <CardHead title="Plan usage" />
            <div className="ks-well mb-4 flex flex-col p-4 text-sm">
              <span className="text-[var(--ks-muted)]">Current plan</span>
              <strong className="text-xl font-semibold tracking-[-0.02em]">Studio</strong>
              <span className="text-[var(--ks-muted)]">Renews Nov 1 · {workspace}</span>
            </div>
            <div className="grid gap-3">
              {usage.map((u, i) => (
                <div key={u.label} className="grid gap-1.5">
                  <div className="flex justify-between text-sm">
                    <span>{u.label}</span>
                    <strong className="ks-num font-semibold">
                      {u.value} <span className="font-normal text-[var(--ks-muted)]">/ {u.max}</span>
                    </strong>
                  </div>
                  <Meter value={u.value} max={u.max} color={u.color} delay={0.3 + i * 0.1} label={u.label} />
                </div>
              ))}
            </div>
          </Section>

          {/* danger zone */}
          <Section {...secProps("danger", 5)}>
            <CardHead title={<span className="text-[var(--ks-bad)]">Danger zone</span>} />
            <Setting title="Export all data" sub="Everything Kestrel holds about this workspace, as a zip." row>
              <button type="button" className="ks-btn ks-btn--ghost ks-btn--sm flex-none" onClick={() => ctx.notify("Export started. We will email you a link.")}>
                <Download size={15} aria-hidden />
                Export
              </button>
            </Setting>
            <Setting title="Delete workspace" sub="Removes all sources, leads and reports. This cannot be undone." row>
              <button type="button" className="ks-btn ks-btn--danger ks-btn--sm flex-none" aria-expanded={confirming} onClick={() => setConfirming((v) => !v)}>
                <Trash2 size={15} aria-hidden />
                Delete
              </button>
            </Setting>
            <AnimatePresence initial={false}>
              {confirming && (
                <motion.form
                  key="confirm"
                  className="overflow-hidden"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    setConfirming(false);
                    setTyped("");
                    ctx.notify(`${workspace} is set to be deleted`, () => ctx.notify("Deletion cancelled"));
                  }}
                >
                  <div className="mt-3 grid gap-2 rounded-[14px] bg-[var(--ks-bad-bg)] p-3.5">
                    <label htmlFor={`${uid}-typed`} className="text-sm">
                      Type <strong>{workspace}</strong> to confirm.
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input ref={typedRef} id={`${uid}-typed`} className="ks-input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
                      <button type="submit" className="ks-btn ks-btn--danger flex-none" disabled={typed.trim() !== workspace}>
                        Delete workspace
                      </button>
                    </div>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </Section>
        </div>
      </div>
    </>
  );
}

/** A settings card that the section links can scroll to and focus. */
function Section({ id, tabIndex, i, className, label, children }: { id: string; tabIndex: number; i: number; className: string; label?: string; children: ReactNode }) {
  return (
    <motion.section
      id={id}
      tabIndex={tabIndex}
      aria-label={label}
      className={className}
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: i * 0.07, ease: EASE }}
    >
      {children}
    </motion.section>
  );
}

function MoreSheet({ page, onGo, onClose, id, sheetRef }: { page: Page; onGo: (p: Page) => void; onClose: () => void; id: string; sheetRef: RefObject<HTMLDivElement | null> }) {
  const item = (n: NavItem) => {
    const on = n.key === page;
    const Icon = n.icon;
    return (
      <li key={n.key}>
        <button
          type="button"
          data-sheet-item
          aria-current={on ? "page" : undefined}
          onClick={() => {
            onGo(n.key);
            onClose();
          }}
          className={`flex h-11 w-full items-center gap-3 rounded-[12px] text-left text-[15px] transition-colors ${n.sub ? "pl-10 pr-3 text-[14px]" : "px-3"} ${on ? "bg-[var(--ks-soft2)] font-semibold text-[var(--ks-brand-ink)]" : "text-[var(--ks-muted)] hover:bg-[var(--ks-well)] hover:text-[var(--ks-ink)]"}`}
        >
          {!n.sub && <Icon size={18} strokeWidth={1.8} className={`flex-none ${on ? "text-[var(--ks-brand)]" : ""}`} aria-hidden />}
          <span className="truncate">{n.label}</span>
          {n.full && (
            <>
              <Lock size={14} strokeWidth={2} className="ml-auto flex-none text-[var(--ks-faint)] opacity-70" aria-hidden />
              <span className="sr-only">, full template page</span>
            </>
          )}
        </button>
      </li>
    );
  };
  const top = PHONE_MORE.filter((n) => !n.sub);
  const subs = PHONE_MORE.filter((n) => n.sub);
  const cut = top.findIndex((n) => n.key === "reports");
  return (
    <motion.div
      ref={sheetRef}
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label="More pages"
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.16 } }}
      transition={SMOOTH}
      className="ks-scroll absolute inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[41] mx-auto max-h-[calc(100%-96px)] max-w-[380px] origin-bottom-right overflow-y-auto rounded-[22px] border border-[var(--ks-hair)] bg-[var(--ks-card)] p-2.5 shadow-[var(--ks-shadow-lg)]"
    >
      <div className="flex items-center justify-between px-2 pb-1 pt-0.5">
        <p className="text-[15px] font-semibold">More</p>
        <button type="button" onClick={onClose} aria-label="Close" className="ks-icon">
          <X size={18} aria-hidden />
        </button>
      </div>
      <nav aria-label="More pages">
        <ul className="grid gap-0.5">{top.slice(0, cut).map(item)}</ul>
        <p id={`${id}-src`} className="px-3 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ks-faint)]">
          Data sources
        </p>
        <ul aria-labelledby={`${id}-src`} className="grid gap-0.5">
          {subs.map(item)}
        </ul>
        <ul className="mt-1.5 grid gap-0.5 border-t border-[var(--ks-hair)] pt-1.5">{top.slice(cut).map(item)}</ul>
      </nav>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ shell */

function Bell2({ notices, setNotices, go }: { notices: Notice[]; setNotices: (f: (n: Notice[]) => Notice[]) => void; go: (p: Page) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, ref);
  const unread = notices.filter((n) => n.unread).length;
  return (
    <div ref={ref} className="relative">
      <button type="button" className="ks-icon relative" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Bell size={18} aria-hidden />
        <AnimatePresence>
          {unread > 0 && <motion.span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--ks-bad)]" style={{ boxShadow: "0 0 0 2px var(--ks-page)" }} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} />}
        </AnimatePresence>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Notifications"
            className="ks-menu right-0 top-[calc(100%+8px)] w-[340px] max-w-[calc(100vw-24px)] origin-top-right p-0"
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.12 } }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            <div className="flex items-center justify-between px-3.5 pb-2 pt-3">
              <strong className="text-sm">Notifications</strong>
              <button type="button" className="rounded-md px-1.5 py-1 text-[13px] font-medium text-[var(--ks-brand-ink)] hover:bg-[var(--ks-soft)] disabled:opacity-50" disabled={!unread} onClick={() => setNotices((ns) => ns.map((n) => ({ ...n, unread: false })))}>
                Mark all read
              </button>
            </div>
            <ul className="px-1.5 pb-1.5">
              {notices.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className="grid w-full grid-cols-[8px_1fr] gap-x-2.5 gap-y-0.5 rounded-[9px] p-2.5 text-left transition-colors hover:bg-[var(--ks-well)]"
                    onClick={() => {
                      setNotices((ns) => ns.map((x) => (x.id === n.id ? { ...x, unread: false } : x)));
                      setOpen(false);
                      go(n.to);
                    }}
                  >
                    <span className={`row-span-2 mt-1.5 h-2 w-2 rounded-full ${n.unread ? "bg-[var(--ks-brand)]" : ""}`} aria-hidden />
                    <span className={`text-sm ${n.unread ? "font-medium" : "text-[var(--ks-muted)]"}`}>{n.text}</span>
                    <span className="text-[13px] text-[var(--ks-faint)]">{n.when}</span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function KestrelDashboard({
  accent = "#1d62de",
  workspace = "Kestrel Studio",
  userName = "Maya Lind",
  live = true,
  theme: themeProp = "light",
  defaultPage = "overview",
  className = "",
}: KestrelDashboardProps) {
  const uid = useId();
  /* the look lives here; props only seed it (and re-seed when a prop changes) */
  const [mode, setMode] = useState<ThemeMode>(themeProp);
  const [accentHex, setAccentHex] = useState(accent);
  const [compact, setCompact] = useState(false);
  const [calm, setCalm] = useState(false);
  const [name, setName] = useState(userName);
  const seeded = useRef({ themeProp, accent, userName });
  useEffect(() => {
    const was = seeded.current;
    if (was.themeProp !== themeProp) setMode(themeProp);
    if (was.accent !== accent) setAccentHex(accent);
    if (was.userName !== userName) setName(userName);
    seeded.current = { themeProp, accent, userName };
  }, [themeProp, accent, userName]);
  const [systemDark, setSystemDark] = useState(false);
  useEffect(() => {
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setSystemDark(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [mode]);
  const theme: Theme = mode === "system" ? (systemDark ? "dark" : "light") : mode;
  const setTheme = (t: Theme | ((t: Theme) => Theme)) => setMode(typeof t === "function" ? t(theme) : t);
  const look: Look = { mode, setMode, accent: accentHex, setAccent: setAccentHex, compact, setCompact, calm, setCalm };
  const [page, setPage] = useState<Page>(defaultPage);
  const [rail, setRail] = useState(false);
  const [notices, setNotices] = useState<Notice[]>(NOTICES);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
    const tm = timers.current.get(id);
    if (tm) window.clearTimeout(tm);
    timers.current.delete(id);
  }, []);
  const notify = useCallback(
    (msg: string, undo?: () => void) => {
      seq.current += 1;
      const id = seq.current;
      setToasts((t) => [...t.slice(-2), { id, msg, undo }]);
      timers.current.set(id, window.setTimeout(() => dismiss(id), 5000));
    },
    [dismiss],
  );
  useEffect(() => {
    const m = timers.current;
    return () => m.forEach((t) => window.clearTimeout(t));
  }, []);

  const go = useCallback((p: Page) => setPage(p), []);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [page]);
  const ctx = useMemo<Ctx>(() => ({ notify, go }), [notify, go]);
  const first = name.trim().split(/\s+/)[0] || "there";
  const current = NAV.find((n) => n.key === page) ?? NAV[0];

  const onNavKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const list = [...(e.currentTarget.closest("nav")?.querySelectorAll<HTMLButtonElement>("button[data-nav]") ?? [])];
    const i = list.indexOf(e.currentTarget);
    list[(i + d + list.length) % list.length]?.focus();
  };

  /* phone / tablet: pages beyond the bar live behind More */
  const [more, setMore] = useState(false);
  const moreRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const sheetId = `${uid}-more`;
  const closeMore = useCallback(() => {
    setMore(false);
    moreRef.current?.focus();
  }, []);
  useEffect(() => {
    if (!more) return;
    sheetRef.current?.querySelector<HTMLElement>("[data-sheet-item]")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMore();
      if (e.key === "Tab" && sheetRef.current) {
        const els = [...sheetRef.current.querySelectorAll<HTMLElement>("button")];
        const firstEl = els[0];
        const lastEl = els[els.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const wide = () => {
      if (mq.matches) setMore(false);
    };
    document.addEventListener("keydown", key);
    mq.addEventListener("change", wide);
    return () => {
      document.removeEventListener("keydown", key);
      mq.removeEventListener("change", wide);
    };
  }, [more, closeMore]);
  const moreOn = PHONE_MORE.some((n) => n.key === page);

  return (
    <MotionConfig reducedMotion={calm ? "always" : "user"}>
      <div
        className={`ks-root ${theme === "dark" ? "dark ks-dark" : ""} ${compact ? "ks-compact" : ""} ${calm ? "ks-calm" : ""} relative flex h-[100dvh] min-h-[560px] w-full overflow-hidden bg-[var(--ks-page)] text-[var(--ks-ink)] ${className}`}
        style={{ "--ks-accent": accentHex } as CSSProperties}
      >
        <style>{STYLE}</style>

        {/* sidebar (lg+) */}
        <motion.aside
          className="relative z-20 hidden h-full flex-none flex-col gap-2 overflow-hidden border-r border-[var(--ks-hair)] bg-[var(--ks-panel)] px-3 pb-3.5 pt-[18px] lg:flex"
          initial={false}
          animate={{ width: rail ? 76 : 248 }}
          transition={{ duration: 0.32, ease: EASE }}
          aria-label="Sidebar"
        >
          <div className={`mb-2 flex h-11 items-center gap-2.5 ${rail ? "justify-center" : "px-2"}`}>
            <Mark />
            {!rail && <span className="whitespace-nowrap text-lg font-semibold tracking-[-0.01em]">Kestrel</span>}
          </div>
          <nav aria-label="Main" className="flex-1">
            <ul className="flex flex-col gap-0.5">
              {NAV.filter((n) => !n.sub).map((n) => {
                const on = page === n.key;
                /* with the rail collapsed, a Data sources page hands the pill to its group */
                const pill = on || (rail && n.key === "sources" && isSub(page));
                const Icon = n.icon;
                const subs = n.key === "sources" ? NAV.filter((x) => x.sub) : [];
                return (
                  <li key={n.key}>
                    <button
                      type="button"
                      data-nav
                      aria-current={on ? "page" : undefined}
                      aria-label={rail ? `${n.label}${n.full ? ", full template page" : ""}` : undefined}
                      title={rail ? n.label : undefined}
                      onClick={() => go(n.key)}
                      onKeyDown={onNavKey}
                      className={`group relative flex h-10 w-full items-center gap-3 rounded-[14px] text-left font-medium transition-colors ${rail ? "justify-center px-0" : "px-3"} ${pill ? "font-semibold text-[var(--ks-brand-ink)]" : "text-[var(--ks-muted)] hover:bg-[var(--ks-well2)] hover:text-[var(--ks-ink)]"}`}
                    >
                      {pill && <motion.span layoutId={`${uid}-pill`} className="absolute inset-0 rounded-[14px] bg-[var(--ks-soft2)]" transition={SMOOTH} />}
                      <Icon size={18} strokeWidth={1.7} className={`relative flex-none transition-transform duration-300 group-hover:-translate-y-px ${pill ? "text-[var(--ks-brand)]" : ""}`} aria-hidden />
                      {!rail && <span className="relative truncate">{n.label}</span>}
                      {!rail && n.full && (
                        <>
                          <Lock size={14} strokeWidth={2} className="relative ml-auto flex-none text-[var(--ks-faint)] opacity-70" aria-hidden />
                          <span className="sr-only">, full template page</span>
                        </>
                      )}
                    </button>
                    {!rail && subs.length > 0 && (
                      <ul aria-label="Data sources" className="mt-0.5 flex flex-col gap-0.5">
                        {subs.map((c) => {
                          const cOn = page === c.key;
                          return (
                            <li key={c.key}>
                              <button
                                type="button"
                                data-nav
                                aria-current={cOn ? "page" : undefined}
                                onClick={() => go(c.key)}
                                onKeyDown={onNavKey}
                                className={`relative flex h-9 w-full items-center gap-3 rounded-[12px] pl-[42px] pr-3 text-left text-sm transition-colors ${cOn ? "font-semibold text-[var(--ks-brand-ink)]" : "font-medium text-[var(--ks-muted)] hover:bg-[var(--ks-well2)] hover:text-[var(--ks-ink)]"}`}
                              >
                                {cOn && <motion.span layoutId={`${uid}-pill`} className="absolute inset-0 rounded-[12px] bg-[var(--ks-soft2)]" transition={SMOOTH} />}
                                <span aria-hidden className="absolute bottom-[-2px] left-[21px] top-[-2px] w-px bg-[var(--ks-hair2)]" />
                                <span className="relative truncate">{c.label}</span>
                                <Lock size={13} strokeWidth={2} className="relative ml-auto flex-none text-[var(--ks-faint)] opacity-70" aria-hidden />
                                <span className="sr-only">, full template page</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className={`flex items-center gap-2 px-1 pt-1.5 ${rail ? "flex-col justify-center" : "justify-between"}`}>
            <div role="group" aria-label="Theme" className={`inline-flex rounded-full bg-[var(--ks-well)] p-[3px] ${rail ? "flex-col" : ""}`}>
              {(["light", "dark"] as const).map((t) => {
                const Icon = t === "light" ? Sun : Moon;
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={theme === t}
                    aria-label={`${t === "light" ? "Light" : "Dark"} theme`}
                    onClick={() => setTheme(t)}
                    className={`grid h-7 w-8 place-items-center rounded-full transition-colors ${theme === t ? "bg-[var(--ks-soft2)] text-[var(--ks-brand-ink)]" : "text-[var(--ks-faint)] hover:text-[var(--ks-ink)]"}`}
                  >
                    <Icon size={16} aria-hidden />
                  </button>
                );
              })}
            </div>
            {!rail && <span className="whitespace-nowrap text-xs text-[var(--ks-faint)]">v2.4</span>}
          </div>
        </motion.aside>

        {/* main column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="z-10 flex h-16 flex-none items-center gap-3 px-4 sm:px-5 lg:px-6">
            <span className="lg:hidden">
              <Mark size={34} />
            </span>
            <button type="button" className="ks-icon hidden lg:grid" aria-label={rail ? "Expand sidebar" : "Collapse sidebar"} aria-pressed={rail} onClick={() => setRail((r) => !r)}>
              <PanelLeft size={18} aria-hidden />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden truncate text-[var(--ks-muted)] sm:inline">{workspace}</span>
              <span className="hidden text-[var(--ks-faint)] sm:inline" aria-hidden>
                /
              </span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={page} className="truncate font-semibold" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
                  {current.label}
                </motion.span>
              </AnimatePresence>
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <button type="button" className="ks-icon lg:hidden" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span key={theme} initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -6, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="grid">
                    {theme === "dark" ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
                  </motion.span>
                </AnimatePresence>
              </button>
              <Bell2 notices={notices} setNotices={setNotices} go={go} />
              <button type="button" className="ks-icon" aria-label="Settings" aria-current={page === "settings" ? "page" : undefined} onClick={() => go("settings")}>
                <Settings size={18} aria-hidden />
              </button>
              <span className="ml-1 grid h-9 w-9 place-items-center rounded-full bg-[var(--ks-soft2)] text-sm font-semibold text-[var(--ks-brand-ink)]" title={name} aria-label={`Signed in as ${name}`} role="img">
                {initials(name)}
              </span>
            </div>
          </header>

          <div ref={scroller} className="ks-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
            <main className="mx-auto flex min-h-full w-full max-w-[100rem] flex-col px-4 pb-10 sm:px-5 lg:px-6">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={page} className={isFull(page) ? "flex flex-1 flex-col" : undefined} exit={{ opacity: 0, y: -8, transition: { duration: 0.18, ease: "easeIn" } }}>
                  {page === "overview" && <OverviewView ctx={ctx} live={live} firstName={first} />}
                  {page === "paid" && <PaidView ctx={ctx} live={live} />}
                  {page === "sources" && <SourcesView ctx={ctx} />}
                  {page === "settings" && <SettingsView ctx={ctx} look={look} name={name} setName={setName} workspace={workspace} />}
                  {isFull(page) && <LockedView id={page} />}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>

          {/* phone / tablet tab bar */}
          <nav aria-label="Main" className="z-20 flex-none border-t border-[var(--ks-hair)] bg-[var(--ks-panel)] px-3 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 lg:hidden">
            <ul className="mx-auto grid max-w-md grid-cols-4 gap-1">
              {PHONE_MAIN.map((n) => {
                const on = page === n.key;
                const Icon = n.icon;
                return (
                  <li key={n.key}>
                    <button
                      type="button"
                      data-nav
                      aria-current={on ? "page" : undefined}
                      onClick={() => go(n.key)}
                      onKeyDown={onNavKey}
                      className={`relative flex h-12 w-full flex-col items-center justify-center gap-0.5 rounded-[14px] text-[11px] font-semibold transition-colors ${on ? "text-[var(--ks-brand-ink)]" : "text-[var(--ks-muted)]"}`}
                    >
                      {on && <motion.span layoutId={`${uid}-tab`} className="absolute inset-0 rounded-[14px] bg-[var(--ks-soft2)]" transition={SMOOTH} />}
                      <Icon size={18} strokeWidth={1.8} className="relative" aria-hidden />
                      <span className="relative">{n.short}</span>
                    </button>
                  </li>
                );
              })}
              <li>
                <button
                  ref={moreRef}
                  type="button"
                  data-nav
                  aria-haspopup="dialog"
                  aria-expanded={more}
                  aria-controls={more ? sheetId : undefined}
                  onClick={() => setMore((o) => !o)}
                  onKeyDown={onNavKey}
                  className={`relative flex h-12 w-full flex-col items-center justify-center gap-0.5 rounded-[14px] text-[11px] font-semibold transition-colors ${moreOn ? "text-[var(--ks-brand-ink)]" : "text-[var(--ks-muted)]"}`}
                >
                  {moreOn && <motion.span layoutId={`${uid}-tab`} className="absolute inset-0 rounded-[14px] bg-[var(--ks-soft2)]" transition={SMOOTH} />}
                  <Ellipsis size={18} strokeWidth={1.8} className="relative" aria-hidden />
                  <span className="relative">More</span>
                  {moreOn && <span className="sr-only">, showing {current.label}</span>}
                </button>
              </li>
            </ul>
          </nav>
        </div>

        {/* phone / tablet: the More sheet */}
        <AnimatePresence>
          {more && (
            <motion.button
              key="scrim"
              type="button"
              tabIndex={-1}
              aria-label="Close more pages"
              onClick={closeMore}
              className="absolute inset-0 z-[39] cursor-default bg-[rgba(11,16,23,.32)] backdrop-blur-[2px] lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
          )}
        </AnimatePresence>
        <AnimatePresence>{more && <MoreSheet key="sheet" page={page} onGo={go} onClose={closeMore} id={sheetId} sheetRef={sheetRef} />}</AnimatePresence>

        {/* toasts */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[84px] z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                layout
                className="pointer-events-auto relative flex max-w-full items-center gap-3.5 overflow-hidden rounded-full py-2.5 pl-4 pr-3 text-sm font-medium shadow-[var(--ks-shadow-lg)]"
                style={{ background: "var(--ks-ink)", color: "var(--ks-page)" }}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96, transition: { duration: 0.2 } }}
                transition={{ duration: 0.4, ease: EASE }}
              >
                <span className="truncate">{t.msg}</span>
                {t.undo && (
                  <button
                    type="button"
                    className="flex-none rounded-full px-2.5 py-1 text-[13px] font-semibold"
                    style={{ background: "color-mix(in oklab, var(--ks-page) 16%, transparent)" }}
                    onClick={() => {
                      t.undo?.();
                      dismiss(t.id);
                    }}
                  >
                    Undo
                  </button>
                )}
                <span className="ks-drain" aria-hidden />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
