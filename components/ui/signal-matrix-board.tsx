"use client";

/* Font families are loaded by the host app stylesheet; see the component README. */
import { useRef, useState } from "react";  
import type { ReactNode } from "react";  
import { motion, useInView, useReducedMotion } from "framer-motion";  
import { ArrowUpRight, Plus, Radio } from "lucide-react";  
  
/* Readings as a dot matrix. Every lit spot is an element of its own, not type:  
   that way every dot can come on separately and the number builds up the way a  
   display starts.  
  
   The board shows health readings of a fictional practice: blood work, wearable  
   data, notes after training. Three views lie on top of each other, because  
   blood work needs different pictures than a night of sleep. The change runs  
   through a bar in the head, not through a second screen.  
  
   Four cards carry a video as their ground. It sits under the grain and under a  
   gradient, otherwise the type on it would not be readable. With reduced motion  
   the video stands still.  
  
   The cards lie on a light ground and carry soft gradients with fine grain.  
   Every font size stays readable: the smallest label is 12 instead of 7 pixels.  
   And no button grows on hover. */  
  
const ease = [0.22, 1, 0.36, 1] as const;  
  
const CANVAS = "#eceeea";  
const CARD = "#f6f6f2";  
const CELL = "#fafaf7";  
const INK = "#171715";  
const SOFT = "#63615b";  
const MUTED = "#8f8d86";  
const ACID = "#c3dd1f";  
  
const GRAIN =  
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='90'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='90' height='90' filter='url(%23n)'/%3E%3C/svg%3E\")";  
  
/* Soft lights instead of hard gradients. Every card has its own mood but stays  
   in the same muted range, so the board holds together.  
  
   The lights have four steps each instead of two. That keeps them from running  
   out evenly: they hold colour in the middle and thin out quickly towards the  
   edge. That is exactly what separates a painted gradient from a calculated  
   one. The sizes are given in pixels: that keeps the light equally soft in  
   every card, no matter how wide it is. */  
const MESH_COOL =  
  "radial-gradient(730px 560px at -7% -8%, rgba(126,165,191,.98) 0%, rgba(126,165,191,.59) 36%, rgba(126,165,191,.13) 64%, rgba(126,165,191,0) 79%)," +  
  "radial-gradient(680px 540px at 96% 7%, rgba(244,151,78,.95) 0%, rgba(244,151,78,.52) 37%, rgba(244,151,78,.09) 65%, rgba(244,151,78,0) 79%)," +  
  "radial-gradient(760px 600px at 104% 112%, rgba(229,116,91,.89) 0%, rgba(229,116,91,.41) 42%, rgba(229,116,91,0) 77%)," +  
  "#9d9990";  
  
const MESH_SAND =  
  "radial-gradient(690px 540px at 3% -4%, rgba(231,200,155,.92) 0%, rgba(231,200,155,.45) 41%, rgba(231,200,155,0) 76%)," +  
  "radial-gradient(680px 540px at 106% 100%, rgba(220,214,52,.88) 0%, rgba(220,214,52,.36) 40%, rgba(220,214,52,0) 75%)," +  
  "radial-gradient(640px 530px at -6% 106%, rgba(121,150,105,.78) 0%, rgba(121,150,105,.24) 43%, rgba(121,150,105,0) 76%)," +  
  "#aea084";  
  
const MESH_CLAY =  
  "radial-gradient(720px 550px at 102% -5%, rgba(231,143,93,.91) 0%, rgba(231,143,93,.45) 41%, rgba(231,143,93,.08) 66%, rgba(231,143,93,0) 77%)," +  
  "radial-gradient(720px 570px at -5% 106%, rgba(95,127,147,.94) 0%, rgba(95,127,147,.43) 42%, rgba(95,127,147,.07) 67%, rgba(95,127,147,0) 78%)," +  
  "#999992";  
  
const MESH_GOLD =  
  "radial-gradient(820px 610px at 3% 106%, rgba(239,157,66,.85) 0%, rgba(239,157,66,.38) 40%, rgba(239,157,66,.07) 66%, rgba(239,157,66,0) 78%)," +  
  "radial-gradient(800px 600px at 104% 3%, rgba(170,199,106,.78) 0%, rgba(170,199,106,.29) 42%, rgba(170,199,106,.05) 66%, rgba(170,199,106,0) 78%)," +  
  "radial-gradient(640px 500px at 55% 35%, rgba(219,196,125,.19), transparent 72%)," +  
  "#aea07f";  
  
/* The transmitter glows from the middle. Two small lights in the corners take  
   its symmetry away, otherwise the circle looks like a sticker. */  
const MESH_ROSE =  
  "radial-gradient(290px 235px at 50% 51%, rgba(255,173,188,.95) 0%, rgba(247,119,145,.74) 28%, rgba(236,93,127,.39) 52%, rgba(225,80,117,.08) 73%, rgba(225,80,117,0) 84%)," +  
  "radial-gradient(280px 210px at 7% -3%, rgba(255,221,222,.26), rgba(255,221,222,0) 72%)," +  
  "radial-gradient(260px 210px at 105% 105%, rgba(173,43,86,.13), rgba(173,43,86,0) 72%)," +  
  "#db7189";  
  
const MESH_MIST =  
  "radial-gradient(700px 560px at 8% -6%, rgba(150,175,196,.92) 0%, rgba(150,175,196,.4) 42%, rgba(150,175,196,0) 78%)," +  
  "radial-gradient(660px 540px at 102% 104%, rgba(178,160,196,.86) 0%, rgba(178,160,196,.32) 44%, rgba(178,160,196,0) 78%)," +  
  "#8f9299";  
  
/* Videos and images live in the public folder. Library components bring no  
   extra imports, so the paths stand here as strings. */  
const VIDEO_PANEL = "https://cdn.21st.dev/assets/mirror/22/2274919f627490545f546697fae6716ca395c6d5c784ac0e69cd859503f8c9b8.mp4";  
const VIDEO_NIGHT = "https://cdn.21st.dev/assets/mirror/04/04672faf4210cb771e4b80385c87bda9e69eaf11144d639f5152efe1004f0eb2.mp4";  
const VIDEO_CELL = "https://cdn.21st.dev/assets/mirror/c1/c145eadf6bbfebfff25a470c09fd88a0e8500915d7d2d7bf47c1c21eabe2a64a.mp4";  
const VIDEO_MIND = "https://cdn.21st.dev/assets/mirror/f3/f31521246c51aa8dfdc7a890dcf7000c0c0d3410b5b08d1a733815f82a407fde.mp4";  
const IMAGE_RING = "data:image/webp;base64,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";  
const IMAGE_AIRY = "data:image/webp;base64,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";  
  
// A 5 x 7 grid per character. A one is a lit dot.  
const GLYPHS: Record<string, string[]> = {  
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],  
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],  
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],  
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],  
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],  
  "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],  
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],  
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],  
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],  
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],  
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],  
  ".": ["00", "00", "00", "00", "00", "00", "01"],  
};  
  
type Size = "sm" | "md" | "lg" | "xl";  
  
const DOT: Record<Size, { d: number; gap: number; space: number }> = {  
  sm: { d: 4, gap: 1.8, space: 6 },  
  md: { d: 5.5, gap: 2.2, space: 8 },  
  lg: { d: 7, gap: 2.8, space: 10 },  
  xl: { d: 9, gap: 3.4, space: 12 },  
};  
  
/** A number as a dot matrix. Every lit dot comes on separately. */  
function DotNumber({  
  value,  
  size = "md",  
  color = INK,  
  shown,  
  reduce,  
  delay = 0,  
}: {  
  value: string;  
  size?: Size;  
  color?: string;  
  shown: boolean;  
  reduce: boolean;  
  delay?: number;  
}) {  
  const { d, gap, space } = DOT[size];  
  let lit = 0;  
  
  return (  
    <span className="inline-flex items-end" style={{ gap: space }} role="img" aria-label={value}>  
      {[...value].map((ch, gi) => {  
        const rows = GLYPHS[ch];  
        if (!rows) return null;  
        const cols = rows[0].length;  
        return (  
          <span  
            key={gi}  
            aria-hidden  
            className="grid"  
            style={{  
              gridTemplateColumns: `repeat(${cols}, ${d}px)`,  
              gridTemplateRows: `repeat(7, ${d}px)`,  
              gap,  
            }}  
          >  
            {rows.flatMap((row, ri) =>  
              [...row].map((cell, ci) => {  
                if (cell !== "1") {  
                  return <span key={`${ri}-${ci}`} style={{ width: d, height: d }} />;  
                }  
                const step = lit++;  
                return (  
                  <motion.span  
                    key={`${ri}-${ci}`}  
                    className="rounded-full"  
                    style={{ width: d, height: d, background: color }}  
                    initial={reduce ? false : { opacity: 0, scale: 0.2 }}  
                    animate={shown ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.2 }}  
                    transition={{  
                      duration: 0.3,  
                      ease,  
                      delay: reduce ? 0 : delay + step * 0.008,  
                    }}  
                  />  
                );  
              }),  
            )}  
          </span>  
        );  
      })}  
    </span>  
  );  
}  
  
/**  
 * Card with grain. The content sits over the grain, never underneath.  
 * `media` is a video or image as the ground and sits below both.  
 */  
function Card({  
  background,  
  media,  
  grain = false,  
  dark = false,  
  className = "",  
  delay,  
  shown,  
  reduce,  
  children,  
}: {  
  background: string;  
  media?: ReactNode;  
  grain?: boolean;  
  dark?: boolean;  
  className?: string;  
  delay: number;  
  shown: boolean;  
  reduce: boolean;  
  children: ReactNode;  
}) {  
  return (  
    <motion.article  
      initial={reduce ? false : { opacity: 0, y: 18 }}  
      animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}  
      transition={{ duration: 0.7, ease, delay: reduce ? 0 : delay }}  
      className={`relative isolate overflow-hidden rounded-[30px] p-5 md:rounded-[38px] md:p-6 ${className}`}  
      style={{ background, color: dark ? "#fff" : INK }}  
    >  
      {media}  
      {grain && (  
        <span  
          aria-hidden  
          className="pointer-events-none absolute inset-0 z-[1]"  
          style={{  
            backgroundImage: GRAIN,  
            backgroundSize: "90px 90px",  
            mixBlendMode: "soft-light",  
            opacity: 0.5,  
          }}  
        />  
      )}  
      <div className="relative z-[2] flex h-full flex-col">{children}</div>  
    </motion.article>  
  );  
}  
  
/**  
 * Video as the card ground. A gradient sits over it, otherwise the type stands  
 * on changing brightness and is readable in some places and not in others.  
 */  
const VIDEO_POSTERS: Record<string,string> = {"https://cdn.21st.dev/assets/mirror/22/2274919f627490545f546697fae6716ca395c6d5c784ac0e69cd859503f8c9b8.mp4":"data:image/webp;base64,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","https://cdn.21st.dev/assets/mirror/f3/f31521246c51aa8dfdc7a890dcf7000c0c0d3410b5b08d1a733815f82a407fde.mp4":"data:image/webp;base64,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","https://cdn.21st.dev/assets/mirror/04/04672faf4210cb771e4b80385c87bda9e69eaf11144d639f5152efe1004f0eb2.mp4":"data:image/webp;base64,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","https://cdn.21st.dev/assets/mirror/c1/c145eadf6bbfebfff25a470c09fd88a0e8500915d7d2d7bf47c1c21eabe2a64a.mp4":"data:image/webp;base64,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"};  
function VideoBed({ src, reduce, tint }: { src: string; reduce: boolean; tint?: string }) {  
  return (  
    <>  
      <video  
        aria-hidden  
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"  
        src={reduce ? undefined : src}  
        poster={VIDEO_POSTERS[src]}  
        autoPlay={!reduce}  
        muted  
        loop  
        playsInline  
        preload="none"  
      />  
      <span  
        aria-hidden  
        className="pointer-events-none absolute inset-0 z-0"  
        style={{  
          background:  
            tint ??  
            "linear-gradient(155deg, rgba(18,22,28,0.72) 0%, rgba(18,22,28,0.4) 46%, rgba(18,22,28,0.68) 100%)",  
        }}  
      />  
    </>  
  );  
}  
  
/** Image as the card ground, the same rule as for the video. */  
function ImageBed({ src, tint }: { src: string; tint?: string }) {  
  return (  
    <>  
      <span  
        aria-hidden  
        className="pointer-events-none absolute inset-0 z-0 bg-cover bg-center"  
        style={{ backgroundImage: `url("${src}")` }}  
      />  
      <span  
        aria-hidden  
        className="pointer-events-none absolute inset-0 z-0"  
        style={{  
          background:  
            tint ??  
            "linear-gradient(150deg, rgba(24,26,34,0.62) 0%, rgba(24,26,34,0.24) 48%, rgba(24,26,34,0.66) 100%)",  
        }}  
      />  
    </>  
  );  
}  
  
function Head({  
  kicker,  
  title,  
  sub,  
  right,  
  dark = false,  
}: {  
  kicker: string;  
  title: string;  
  sub?: string;  
  right?: ReactNode;  
  dark?: boolean;  
}) {  
  return (  
    <div className="flex items-start justify-between gap-4">  
      <div className="min-w-0">  
        <div  
          className="font-[Figtree,Arial,sans-serif] text-[12px] font-semibold uppercase tracking-[0.14em]"  
          style={{ color: dark ? "rgba(255,255,255,.66)" : MUTED }}  
        >  
          {kicker}  
        </div>  
        <div className="mt-1.5 font-[Hanken_Grotesk,Arial,sans-serif] text-[19px] font-semibold tracking-[-0.02em]">  
          {title}  
        </div>  
        {sub && (  
          <p  
            className="mt-2 max-w-[34ch] font-[Figtree,Arial,sans-serif] text-[13px] leading-[1.5]"  
            style={{ color: dark ? "rgba(255,255,255,.7)" : SOFT }}  
          >  
            {sub}  
          </p>  
        )}  
      </div>  
      {right}  
    </div>  
  );  
}  
  
function RoundIcon({ dark = false }: { dark?: boolean }) {  
  return (  
    <span  
      aria-hidden  
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full"  
      style={{ background: dark ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.6)" }}  
    >  
      <ArrowUpRight size={16} strokeWidth={1.5} color={dark ? "#fff" : SOFT} />  
    </span>  
  );  
}  
  
function Status({ text, dot = false }: { text: string; dot?: boolean }) {  
  return (  
    <span  
      className="inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 font-[Figtree,Arial,sans-serif] text-[12px] font-medium"  
      style={{ background: "rgba(255,255,255,0.34)", color: "#fff" }}  
    >  
      {dot && <span className="block h-[7px] w-[7px] rounded-full" style={{ background: ACID }} />}  
      {text}  
    </span>  
  );  
}  
  
/**  
 * One lab value on its reference range. The bright bar is the normal range,  
 * the dot is the measured value. Anybody looking only for the dot sees straight  
 * away whether it is inside, without comparing one number with another.  
 */  
function RangeRow({  
  name,  
  value,  
  unit,  
  at,  
  from,  
  to,  
  note,  
  shown,  
  reduce,  
  delay,  
}: {  
  name: string;  
  value: string;  
  unit: string;  
  /** Position of the reading on the axis, 0 to 1. */  
  at: number;  
  /** Start and end of the normal range, 0 to 1. */  
  from: number;  
  to: number;  
  note: string;  
  shown: boolean;  
  reduce: boolean;  
  delay: number;  
}) {  
  const inside = at >= from && at <= to;  
  return (  
    <div className="flex flex-col gap-2.5">  
      <div className="flex items-baseline justify-between gap-3">  
        <span className="font-[Figtree,Arial,sans-serif] text-[13.5px] font-medium">{name}</span>  
        <span className="font-[Figtree,Arial,sans-serif] text-[13px]" style={{ color: SOFT }}>  
          <span className="font-[Hanken_Grotesk,Arial,sans-serif] text-[16px] font-medium tracking-[-0.02em]">{value}</span>{" "}  
          {unit}  
        </span>  
      </div>  
  
      <div className="relative h-[8px] w-full rounded-full" style={{ background: "#e6e6e0" }}>  
        <span  
          aria-hidden  
          className="absolute inset-y-0 rounded-full"  
          style={{  
            left: `${from * 100}%`,  
            width: `${(to - from) * 100}%`,  
            background: inside ? "rgba(195,221,31,.55)" : "rgba(195,221,31,.3)",  
          }}  
        />  
        <motion.span  
          aria-hidden  
          className="absolute top-1/2 block h-[14px] w-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full"  
          style={{  
            left: `${at * 100}%`,  
            background: inside ? INK : "#d08a4e",  
            border: "2px solid #fafaf7",  
          }}  
          initial={reduce ? false : { scale: 0 }}  
          animate={{ scale: shown ? 1 : 0 }}  
          transition={{ duration: 0.5, ease, delay: reduce ? 0 : delay }}  
        />  
      </div>  
  
      <span className="font-[Figtree,Arial,sans-serif] text-[11.5px]" style={{ color: MUTED }}>  
        {note}  
      </span>  
    </div>  
  );  
}  
  
const SUMMARY = [  
  { label: "In range", value: "128", note: "+4", state: ACID },  
  { label: "Improving", value: "46", note: "+12%", state: ACID },  
  { label: "Steady", value: "21", note: "no change", state: "#bdbab4" },  
  { label: "Out of range", value: "05", note: "check", state: "#e0a86a" },  
];  
  
const MARKERS = [  
  {  
    name: "Ferritin",  
    value: "94",  
    unit: "ng/mL",  
    at: 0.46,  
    from: 0.2,  
    to: 0.78,  
    note: "Reference 30 to 300, stable since autumn",  
  },  
  {  
    name: "Vitamin D",  
    value: "22",  
    unit: "ng/mL",  
    at: 0.16,  
    from: 0.34,  
    to: 0.86,  
    note: "Below reference, supplement started in March",  
  },  
  {  
    name: "HbA1c",  
    value: "5.1",  
    unit: "%",  
    at: 0.38,  
    from: 0.12,  
    to: 0.62,  
    note: "Reference up to 5.7, unchanged over four panels",  
  },  
  {  
    name: "hs-CRP",  
    value: "0.6",  
    unit: "mg/L",  
    at: 0.18,  
    from: 0.05,  
    to: 0.5,  
    note: "Low inflammation, drawn without infection",  
  },  
  {  
    name: "TSH",  
    value: "2.4",  
    unit: "mIU/L",  
    at: 0.52,  
    from: 0.22,  
    to: 0.8,  
    note: "Reference 0.4 to 4.0, mid range",  
  },  
  {  
    name: "ApoB",  
    value: "108",  
    unit: "mg/dL",  
    at: 0.82,  
    from: 0.1,  
    to: 0.7,  
    note: "Above target for your age group, retest in June",  
  },  
];  
  
/* Seven nights, three phases each. The numbers are minutes and directly set  
   the height of the segments. */  
const NIGHTS = [  
  { day: "Mo", deep: 78, light: 214, rem: 96 },  
  { day: "Tu", deep: 64, light: 226, rem: 82 },  
  { day: "We", deep: 92, light: 198, rem: 108 },  
  { day: "Th", deep: 71, light: 240, rem: 88 },  
  { day: "Fr", deep: 58, light: 186, rem: 74 },  
  { day: "Sa", deep: 104, light: 232, rem: 122 },  
  { day: "Su", deep: 88, light: 220, rem: 110 },  
];  
  
// The longest night of the week sets the scale for every column.  
const LONGEST_NIGHT = Math.max(...NIGHTS.map((n) => n.deep + n.light + n.rem));  
  
const CURVES = [  
  {  
    d: "M18 166C72 83 133 82 190 134C238 178 266 182 302 136C339 89 379 55 426 68C469 80 488 103 501 107",  
    o: 0.86,  
    w: 1.6,  
  },  
  {  
    d: "M18 166C71 102 121 96 163 140C205 184 237 184 270 145C303 104 338 70 380 83C424 98 455 119 501 107",  
    o: 0.62,  
    w: 1.5,  
  },  
  {  
    d: "M18 166C66 118 109 111 145 148C180 184 214 181 245 152C277 119 306 89 346 94C389 99 430 129 501 107",  
    o: 0.44,  
    w: 1.4,  
  },  
];  
  
/* The family of curves lies flat in landscape: 560 x 150. If it were taller it  
   would stand in the middle of the wide card and the labels below would no  
   longer line up with the points. */  
const RISK = [  
  {  
    d: "M40 136.2C65 92.8 112 64.9 171 61.2C227 57.4 273 74.8 292 101.5C304 118.2 298 134.3 263 139.9",  
    o: 0.88,  
    w: 1.7,  
  },  
  {  
    d: "M40 136.2C75 69.8 152 41.9 244 45C334 48.1 397 81 405 115.1C409 129.4 400 137.4 378 141.1",  
    o: 0.6,  
    w: 1.5,  
  },  
  {  
    d: "M40 136.2C92 48.1 206 26.4 332 37.6C441 47.5 511 83.5 516 118.2C518 130.6 509 139.3 490 143",  
    o: 0.4,  
    w: 1.4,  
  },  
];  
  
const ORBITS = [  
  { rx: 157, ry: 42, rot: -25, o: 0.66 },  
  { rx: 138, ry: 60, rot: -17, o: 0.5 },  
  { rx: 116, ry: 77, rot: -7, o: 0.38 },  
  { rx: 94, ry: 92, rot: 8, o: 0.28 },  
  { rx: 72, ry: 104, rot: 22, o: 0.2 },  
];  
  
const VIEWS = [  
  { id: "overview", label: "Overview" },  
  { id: "panel", label: "Blood panel" },  
  { id: "recovery", label: "Recovery" },  
] as const;  
  
type ViewId = (typeof VIEWS)[number]["id"];  
  
export function SignalMatrixBoard({ onAddReading, onLiveSync, bookingHref }: { onAddReading?: () => void; onLiveSync?: () => void; bookingHref?: string } = {}) {  
  const reduce = useReducedMotion() ?? false;  
  const ref = useRef<HTMLDivElement>(null);  
  const shown = useInView(ref, { once: true, margin: "-15% 0px" });  
  const [view, setView] = useState<ViewId>("overview");  
  
  const draw = (delay: number) =>  
    reduce  
      ? { initial: false as const, animate: { pathLength: 1 } }  
      : {  
          initial: { pathLength: 0 },  
          animate: shown ? { pathLength: 1 } : { pathLength: 0 },  
          transition: { duration: 1.4, ease, delay },  
        };  
  
  return (  
    <section className="w-full min-w-0 py-14 md:py-16" style={{ background: CANVAS, color: INK }}>  
      <div ref={ref} className="mx-auto w-full max-w-[1360px] px-6">  
        {/* Head: who measures, what comes of it. */}  
        <motion.div  
          initial={reduce ? false : { opacity: 0, y: 16 }}  
          animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}  
          transition={{ duration: 0.7, ease }}  
          className="flex flex-wrap items-start justify-between gap-6"  
        >  
          {/* Head and explanation stand next to each other. That keeps the board wide  
              instead of tall, the way a report sits on a screen. */}  
          <div className="flex min-w-0 flex-1 flex-wrap items-end gap-x-12 gap-y-5">  
            <div>  
              <div className="flex items-center gap-2.5">  
                <span  
                  className="grid h-6 w-6 place-items-center rounded-[8px] font-[Figtree,Arial,sans-serif] text-[11px] font-semibold text-white"  
                  style={{ background: INK }}  
                >  
                  K  
                </span>  
                <span className="font-[Figtree,Arial,sans-serif] text-[13px] font-semibold">Kalium vitals</span>  
              </div>  
              <h2 className="mt-4 max-w-[14ch] font-[Hanken_Grotesk,Arial,sans-serif] text-[36px] font-medium leading-[0.95] tracking-[-0.05em] sm:text-[42px] md:text-[46px]">  
                Your body, read as signals.  
              </h2>  
            </div>  
            <p className="max-w-[46ch] font-[Figtree,Arial,sans-serif] text-[14px] leading-[1.6]" style={{ color: SOFT }}>  
              Blood panels, a wearable and the notes you write down after training, gathered into  
              one surface. Every number here comes from a measurement, not from an estimate.  
            </p>  
          </div>  
  
          <div className="flex items-center gap-2">  
            {[Plus, Radio].map((Icon, i) => (  
              <button  
                key={i}  
                type="button"  
                aria-label={i === 0 ? "Add a reading" : "Live sync"}  
                onClick={i === 0 ? onAddReading : onLiveSync}  
                disabled={!(i === 0 ? onAddReading : onLiveSync)}  
                title={!(i === 0 ? onAddReading : onLiveSync) ? "Demo only" : undefined}  
                className="grid h-11 w-11 place-items-center rounded-full transition-colors"  
                style={{ background: CARD, color: SOFT }}  
              >  
                <Icon size={17} strokeWidth={1.5} />  
              </button>  
            ))}  
          </div>  
        </motion.div>  
  
        {/* View change. Three looks at the same person: what applies today, what the lab  
            says, what the night brought. */}  
        <motion.div  
          initial={reduce ? false : { opacity: 0, y: 12 }}  
          animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}  
          transition={{ duration: 0.6, ease, delay: reduce ? 0 : 0.1 }}  
          className="mt-7 flex w-fit max-w-full gap-1 overflow-x-auto rounded-[14px] p-1"  
          style={{ background: CARD }}  
          role="tablist"  
          aria-label="Views"  
        >  
          {VIEWS.map((v) => {  
            const active = v.id === view;  
            return (  
              <button  
                key={v.id}  
                type="button"  
                role="tab"  
                aria-selected={active}  
                tabIndex={active ? 0 : -1}  
                onKeyDown={(e) => {  
                  const i = VIEWS.indexOf(v);  
                  const next = e.key === "ArrowRight" ? (i + 1) % VIEWS.length : e.key === "ArrowLeft" ? (i - 1 + VIEWS.length) % VIEWS.length : e.key === "Home" ? 0 : e.key === "End" ? VIEWS.length - 1 : -1;  
                  if (next < 0) return;  
                  e.preventDefault();  
                  setView(VIEWS[next].id);  
                  (e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();  
                }}  
                onClick={() => setView(v.id)}  
                className="shrink-0 rounded-[10px] px-4 py-2 font-[Figtree,Arial,sans-serif] text-[13px] font-medium transition-colors"  
                style={{  
                  background: active ? INK : "transparent",  
                  color: active ? "#fff" : SOFT,  
                }}  
              >  
                {v.label}  
              </button>  
            );  
          })}  
        </motion.div>  
  
        <div key={view} className="mt-4 grid gap-3.5 md:grid-cols-12">  
          {view === "overview" && (  
            <>  
              {/* Strip: person on the left, four totals on the right. */}  
              <Card  
                background="#eceeea"  
                delay={0.06}  
                shown={shown}  
                reduce={reduce}  
                className="md:col-span-12 !p-2"  
              >  
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">  
                  <div  
                    className="flex flex-col justify-between gap-6 rounded-[24px] p-4 md:rounded-[29px]"  
                    style={{ background: CELL }}  
                  >  
                    <div className="flex items-start justify-between gap-3">  
                      <div>  
                        <div className="font-[Figtree,Arial,sans-serif] text-[12px]" style={{ color: MUTED }}>  
                          Member  
                        </div>  
                        <div className="mt-1 font-[Hanken_Grotesk,Arial,sans-serif] text-[24px] font-medium tracking-[-0.04em]">  
                          Mara Thörne  
                        </div>  
                      </div>  
                      <RoundIcon />  
                    </div>  
                    <div className="flex flex-wrap gap-1.5">  
                      {["42 markers", "3 panels", "drawn 6 days ago"].map((p) => (  
                        <span  
                          key={p}  
                          className="rounded-full px-2.5 py-1.5 font-[Figtree,Arial,sans-serif] text-[11.5px]"  
                          style={{ background: "#eeeeea", color: SOFT }}  
                        >  
                          {p}  
                        </span>  
                      ))}  
                    </div>  
                  </div>  
  
                  {SUMMARY.map((s, i) => (  
                    <motion.div  
                      key={s.label}  
                      initial={reduce ? false : { opacity: 0, y: 10 }}  
                      animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}  
                      transition={{ duration: 0.6, ease, delay: reduce ? 0 : 0.18 + i * 0.06 }}  
                      className="flex flex-col justify-between gap-6 rounded-[24px] p-4 md:rounded-[29px]"  
                      style={{ background: CELL }}  
                    >  
                      <div className="flex items-center justify-between gap-3">  
                        <span className="font-[Figtree,Arial,sans-serif] text-[12.5px]" style={{ color: MUTED }}>  
                          {s.label}  
                        </span>  
                        <span  
                          aria-hidden  
                          className="block h-[7px] w-[7px] rounded-full"  
                          style={{ background: s.state }}  
                        />  
                      </div>  
                      <div className="flex items-end justify-between gap-3">  
                        <DotNumber  
                          value={s.value}  
                          size="sm"  
                          shown={shown}  
                          reduce={reduce}  
                          delay={0.3 + i * 0.05}  
                        />  
                        <span className="font-[Figtree,Arial,sans-serif] text-[12px]" style={{ color: MUTED }}>  
                          {s.note}  
                        </span>  
                      </div>  
                    </motion.div>  
                  ))}  
                </div>  
              </Card>  
  
              {/* Resting heart rate with a scale. */}  
              <Card  
                background={MESH_COOL}  
                grain  
                dark  
                delay={0.12}  
                shown={shown}  
                reduce={reduce}  
                className="min-h-[260px] md:col-span-6 lg:col-span-5"  
              >  
                <Head  
                  dark  
                  kicker="Heart"  
                  title="Resting heart rate"  
                  sub="Measured in the last hour before you wake up."  
                  right={<Status text="Lower" />}  
                />  
  
                <div className="mt-5 flex items-end gap-3">  
                  <DotNumber  
                    value="52"  
                    size="xl"  
                    color="#fff"  
                    shown={shown}  
                    reduce={reduce}  
                    delay={0.4}  
                  />  
                  <span  
                    className="pb-1.5 font-[Figtree,Arial,sans-serif] text-[15px]"  
                    style={{ color: "rgba(255,255,255,.72)" }}  
                  >  
                    bpm  
                  </span>  
                </div>  
                <p  
                  className="mt-2.5 font-[Figtree,Arial,sans-serif] text-[13px]"  
                  style={{ color: "rgba(255,255,255,.76)" }}  
                >  
                  3 bpm below the same month last year  
                </p>  
  
                {/* The scale is the statement: the bright tick is today. */}  
                <div className="relative mt-auto h-[74px]">  
                  <motion.span  
                    aria-hidden  
                    className="absolute inset-x-0 bottom-7 h-px origin-left"  
                    style={{ background: "rgba(255,255,255,.24)" }}  
                    initial={reduce ? false : { scaleX: 0 }}  
                    animate={{ scaleX: shown ? 1 : 0 }}  
                    transition={{ duration: 1, ease, delay: reduce ? 0 : 0.4 }}  
                  />  
                  <div className="absolute inset-x-0 bottom-[27px] grid grid-cols-[repeat(22,1fr)]">  
                    {Array.from({ length: 22 }, (_, i) => (  
                      <motion.i  
                        key={i}  
                        aria-hidden  
                        className="block w-px origin-bottom justify-self-center"  
                        style={{  
                          height: i === 11 ? 30 : i % 4 === 3 ? 15 : 9,  
                          background: i === 11 ? "#fff" : "rgba(255,255,255,.36)",  
                        }}  
                        initial={reduce ? false : { scaleY: 0 }}  
                        animate={{ scaleY: shown ? 1 : 0 }}  
                        transition={{ duration: 0.4, ease, delay: reduce ? 0 : 0.45 + i * 0.02 }}  
                      />  
                    ))}  
                  </div>  
                  <div  
                    className="absolute inset-x-0 bottom-0 flex justify-between font-[Figtree,Arial,sans-serif] text-[11.5px]"  
                    style={{ color: "rgba(255,255,255,.62)" }}  
                  >  
                    <span>higher</span>  
                    <span>your average</span>  
                    <span>lower</span>  
                  </div>  
                </div>  
              </Card>  
  
              {/* Heart rate variability with a family of curves. */}  
              <Card  
                background={MESH_SAND}  
                media={<VideoBed src={VIDEO_CELL} reduce={reduce} />}  
                grain  
                dark  
                delay={0.18}  
                shown={shown}  
                reduce={reduce}  
                className="min-h-[260px] md:col-span-6 lg:col-span-4"  
              >  
                <Head  
                  dark  
                  kicker="Nervous system"  
                  title="Heart rate variability"  
                  sub="Seven readings from last night."  
                  right={<RoundIcon dark />}  
                />  
  
                {/* The verdict stands as a word at the same height as the number. Anybody  
                    looking only once reads exactly that. In a narrow column  
                    it moves under the number instead of losing its end. */}  
                <div className="mt-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">  
                  <div className="flex items-end gap-3">  
                    <DotNumber  
                      value="68"  
                      size="lg"  
                      color="#fff"  
                      shown={shown}  
                      reduce={reduce}  
                      delay={0.46}  
                    />  
                    <span  
                      className="pb-1 font-[Figtree,Arial,sans-serif] text-[15px]"  
                      style={{ color: "rgba(255,255,255,.72)" }}  
                    >  
                      ms  
                    </span>  
                  </div>  
                  <span className="pb-1 font-[Hanken_Grotesk,Arial,sans-serif] text-[22px] font-normal tracking-[-0.02em]">  
                    Normal  
                  </span>  
                </div>  
  
                <div className="relative mt-auto h-[104px]">  
                  <svg viewBox="0 0 520 200" className="h-full w-full" fill="none" aria-hidden>  
                    {CURVES.map((c, i) => (  
                      <motion.path  
                        key={i}  
                        d={c.d}  
                        stroke={`rgba(255,255,255,${c.o})`}  
                        strokeWidth={c.w}  
                        strokeLinecap="round"  
                        {...draw(0.5 + i * 0.12)}  
                      />  
                    ))}  
                    <line x1="18" y1="166" x2="501" y2="107" stroke="rgba(255,255,255,.18)" />  
                    <motion.circle  
                      cx="501"  
                      cy="107"  
                      r="7"  
                      fill={ACID}  
                      initial={reduce ? false : { scale: 0 }}  
                      animate={{ scale: shown ? 1 : 0 }}  
                      transition={{ duration: 0.5, ease, delay: reduce ? 0 : 1.2 }}  
                      style={{ transformBox: "fill-box", transformOrigin: "center" }}  
                    />  
                  </svg>  
                  <span  
                    className="absolute bottom-0 left-0 font-[Figtree,Arial,sans-serif] text-[11.5px]"  
                    style={{ color: "rgba(255,255,255,.62)" }}  
                  >  
                    Good above 50 ms  
                  </span>  
                </div>  
              </Card>  
  
              {/* Two narrow cards: findings and wearable. */}  
              {/* The two small tiles share the row below on a tablet. As a third  
                  column of 170 px their numbers and the sync chip were cut off. */}  
              <div className="grid gap-3.5 md:col-span-12 md:grid-cols-2 lg:col-span-3 lg:grid-cols-1">  
                <Card  
                  background={CARD}  
                  delay={0.24}  
                  shown={shown}  
                  reduce={reduce}  
                  className="min-h-[120px] !p-5 md:!p-5"  
                >  
                  <div className="flex items-start justify-between gap-3">  
                    <div className="font-[Hanken_Grotesk,Arial,sans-serif] text-[17px] font-medium leading-[1.2]">  
                      Upload  
                      <br />a lab report  
                    </div>  
                    <span  
                      aria-hidden  
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white"  
                      style={{ color: SOFT }}  
                    >  
                      <Plus size={16} strokeWidth={1.5} />  
                    </span>  
                  </div>  
  
                  {/* Three sheets, slightly offset. No image needed. */}  
                  <div className="relative mx-auto my-3 h-[40px] w-[76px]" aria-hidden>  
                    {[  
                      { y: -8, r: -3 },  
                      { y: -2, r: 2 },  
                      { y: 5, r: 0 },  
                    ].map((s, i) => (  
                      <span  
                        key={i}  
                        className="absolute left-3 block h-[46px] w-[72px] rounded-[8px] bg-white"  
                        style={{  
                          border: "1px solid #eceCe7",  
                          transform: `translateY(${s.y}px) rotate(${s.r}deg)`,  
                        }}  
                      />  
                    ))}  
                  </div>  
  
                  <div className="font-[Figtree,Arial,sans-serif] text-[11.5px] leading-[1.4]" style={{ color: MUTED }}>  
                    Reports on file  
                    <br />3 documents  
                  </div>  
                </Card>  
  
                <Card  
                  background={MESH_ROSE}  
                  grain  
                  dark  
                  delay={0.3}  
                  shown={shown}  
                  reduce={reduce}  
                  className="min-h-[104px] !p-5 md:!p-5"  
                >  
                  <div className="flex items-start justify-between gap-3">  
                    <div className="font-[Hanken_Grotesk,Arial,sans-serif] text-[17px] font-medium leading-[1.2]">  
                      Pair  
                      <br />  
                      your wearable  
                    </div>  
                    <span  
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 font-[Figtree,Arial,sans-serif] text-[11px]"  
                      style={{  
                        background: "rgba(255,255,255,0.16)",  
                        color: "rgba(255,255,255,.9)",  
                      }}  
                    >  
                      <motion.span  
                        aria-hidden  
                        className="block h-[6px] w-[6px] rounded-full"  
                        style={{ background: ACID }}  
                        animate={reduce ? undefined : { opacity: [0.55, 1, 0.55] }}  
                        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}  
                      />  
                      Live sync  
                    </span>  
                  </div>  
  
                  {/* Rings running outwards: the signal is going out. */}  
                  <div className="relative mx-auto my-auto h-[72px] w-[72px]" aria-hidden>  
                    {!reduce &&  
                      [0, 1.8, 3.6].map((d) => (  
                        <motion.span  
                          key={d}  
                          className="absolute left-1/2 top-1/2 block h-[46px] w-[46px] -translate-x-1/2 -translate-y-1/2 rounded-full"  
                          style={{ border: "1px solid rgba(255,255,255,.45)" }}  
                          animate={{ scale: [0.72, 2.8], opacity: [0.42, 0] }}  
                          transition={{  
                            duration: 5.4,  
                            repeat: Infinity,  
                            ease: "easeOut",  
                            delay: d,  
                          }}  
                        />  
                      ))}  
                    {[62, 96].map((s, i) => (  
                      <span  
                        key={s}  
                        className="absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2 rounded-full"  
                        style={{  
                          width: s,  
                          height: s,  
                          border: `1px solid rgba(255,255,255,${i === 0 ? 0.18 : 0.1})`,  
                        }}  
                      />  
                    ))}  
                    <motion.span  
                      className="absolute left-1/2 top-1/2 grid h-[34px] w-[34px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"  
                      style={{  
                        background:  
                          "radial-gradient(circle at 35% 28%, #eaff86 0%, #c3dd1f 55%, #a8c112 100%)",  
                      }}  
                      animate={reduce ? undefined : { scale: [1, 1.06, 1] }}  
                      transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}  
                    >  
                      <span  
                        className="block h-[10px] w-[10px] rounded-full"  
                        style={{ background: "#d2758c" }}  
                      />  
                    </motion.span>  
                  </div>  
  
                  <div  
                    className="flex items-end justify-between gap-3 font-[Figtree,Arial,sans-serif] text-[11.5px]"  
                    style={{ color: "rgba(255,255,255,.76)" }}  
                  >  
                    <span>Steps today</span>  
                    <span className="flex items-end gap-1.5">  
                      <DotNumber  
                        value="8420"  
                        size="sm"  
                        color="#fff"  
                        shown={shown}  
                        reduce={reduce}  
                        delay={0.6}  
                      />  
                    </span>  
                  </div>  
                </Card>  
              </div>  
  
              {/* Recovery after training. */}  
              <Card  
                background={MESH_CLAY}  
                media={<VideoBed src={VIDEO_MIND} reduce={reduce} />}  
                grain  
                dark  
                delay={0.34}  
                shown={shown}  
                reduce={reduce}  
                className="min-h-[260px] md:col-span-5"  
              >  
                <Head  
                  dark  
                  kicker="Response"  
                  title="Recovery after a hard session"  
                  sub="Until your heart rate is back at its resting range."  
                  right={<Status text="Fast" dot />}  
                />  
  
                <div className="mt-5 flex items-end gap-3">  
                  <DotNumber  
                    value="4.2"  
                    size="lg"  
                    color="#fff"  
                    shown={shown}  
                    reduce={reduce}  
                    delay={0.52}  
                  />  
                  <span  
                    className="pb-1 font-[Figtree,Arial,sans-serif] text-[15px]"  
                    style={{ color: "rgba(255,255,255,.72)" }}  
                  >  
                    hours  
                  </span>  
                </div>  
  
                <div className="mt-auto">  
                  <svg viewBox="0 0 560 120" className="h-auto w-full" fill="none" aria-hidden>  
                    <g transform="scale(1, 0.8)">  
                      {RISK.map((c, i) => (  
                        <motion.path  
                          key={i}  
                          d={c.d}  
                          stroke={`rgba(255,255,255,${c.o})`}  
                          strokeWidth={c.w}  
                          strokeLinecap="round"  
                          strokeLinejoin="round"  
                          {...draw(0.58 + i * 0.12)}  
                        />  
                      ))}  
                    </g>  
                    {[  
                      { cx: 40, cy: 109, r: 7, f: ACID, d: 1.3 },  
                      { cx: 263, cy: 112, r: 5, f: "#fff", d: 1.38 },  
                      { cx: 378, cy: 113, r: 6, f: "#fff", d: 1.46 },  
                      { cx: 490, cy: 114.4, r: 6, f: "#fff", d: 1.54 },  
                    ].map((p, i) => (  
                      <motion.circle  
                        key={i}  
                        cx={p.cx}  
                        cy={p.cy}  
                        r={p.r}  
                        fill={p.f}  
                        initial={reduce ? false : { scale: 0 }}  
                        animate={{ scale: shown ? 1 : 0 }}  
                        transition={{ duration: 0.5, ease, delay: reduce ? 0 : p.d }}  
                        style={{ transformBox: "fill-box", transformOrigin: "center" }}  
                      />  
                    ))}  
                  </svg>  
                  <div  
                    className="mt-1 grid grid-cols-4 font-[Figtree,Arial,sans-serif] text-[11.5px]"  
                    style={{ color: "rgba(255,255,255,.62)" }}  
                  >  
                    <span>Fast</span>  
                    <span className="text-center">Normal</span>  
                    <span className="text-center">Slow</span>  
                    <span className="text-right">Critical</span>  
                  </div>  
                </div>  
              </Card>  
  
              {/* Measurements as tracks. */}  
              <Card  
                background={MESH_GOLD}  
                grain  
                dark  
                delay={0.4}  
                shown={shown}  
                reduce={reduce}  
                className="min-h-[260px] md:col-span-7"  
              >  
                <Head  
                  dark  
                  kicker="Longitudinal data"  
                  title="Measurements"  
                  right={<RoundIcon dark />}  
                />  
  
                {/* The number and the tracks stand next to each other. Above each other they  
                    would leave an empty middle in the wide card. */}  
                <div className="mt-5 flex flex-1 flex-col items-start gap-6 lg:flex-row lg:items-center">  
                  <div className="lg:w-[46%]">  
                    <DotNumber  
                      value="+2000"  
                      size="lg"  
                      color="#fff"  
                      shown={shown}  
                      reduce={reduce}  
                      delay={0.58}  
                    />  
                    <p  
                      className="mt-4 max-w-[38ch] font-[Figtree,Arial,sans-serif] text-[13px] leading-[1.5]"  
                      style={{ color: "rgba(255,255,255,.72)" }}  
                    >  
                      Readings combined across lab panels, your wearable and the entries you write  
                      down by hand.  
                    </p>  
                  </div>  
  
                  <div className="relative h-[150px] w-full lg:flex-1">  
                    <svg  
                      viewBox="0 0 760 230"  
                      preserveAspectRatio="xMidYMid meet"  
                      className="h-full w-full"  
                      fill="none"  
                      aria-hidden  
                    >  
                      {ORBITS.map((o, i) => (  
                        <motion.ellipse  
                          key={i}  
                          cx="302"  
                          cy="125"  
                          rx={o.rx}  
                          ry={o.ry}  
                          transform={`rotate(${o.rot} 302 125)`}  
                          stroke={`rgba(255,255,255,${o.o})`}  
                          strokeWidth={1.2}  
                          {...draw(0.6 + i * 0.08)}  
                        />  
                      ))}  
                      <line x1="145" y1="156" x2="625" y2="88" stroke="rgba(255,255,255,.15)" />  
                      <motion.circle  
                        cx="213"  
                        cy="150"  
                        r="8"  
                        fill={ACID}  
                        initial={reduce ? false : { scale: 0 }}  
                        animate={{ scale: shown ? 1 : 0 }}  
                        transition={{ duration: 0.5, ease, delay: reduce ? 0 : 1.4 }}  
                        style={{ transformBox: "fill-box", transformOrigin: "center" }}  
                      />  
                      <circle cx="213" cy="150" r="15" fill="none" stroke="rgba(195,221,31,.24)" />  
                      <circle cx="467" cy="99" r="4" fill="rgba(255,255,255,.7)" />  
                      <circle cx="550" cy="86" r="3" fill="rgba(255,255,255,.42)" />  
                    </svg>  
                  </div>  
                </div>  
              </Card>  
            </>  
          )}  
  
          {view === "panel" && (  
            <>  
              {/* A moving image as the ground: the blood work as a subject, not as an icon. */}  
              <Card  
                background={MESH_MIST}  
                media={<VideoBed src={VIDEO_PANEL} reduce={reduce} />}  
                grain  
                dark  
                delay={0.06}  
                shown={shown}  
                reduce={reduce}  
                className="min-h-[320px] md:col-span-7"  
              >  
                <Head  
                  dark  
                  kicker="Quarterly panel"  
                  title="Forty two markers, one draw"  
                  sub="Taken on 12 March at 7:40, fasting. Results two days later."  
                  right={<Status text="Complete" dot />}  
                />  
  
                <div className="mt-auto flex flex-wrap items-end justify-between gap-6 pt-8">  
                  <div className="flex items-end gap-3">  
                    <DotNumber  
                      value="42"  
                      size="xl"  
                      color="#fff"  
                      shown={shown}  
                      reduce={reduce}  
                      delay={0.34}  
                    />  
                    <span  
                      className="pb-1.5 font-[Figtree,Arial,sans-serif] text-[15px]"  
                      style={{ color: "rgba(255,255,255,.78)" }}  
                    >  
                      markers  
                    </span>  
                  </div>  
                  <div className="flex flex-wrap gap-1.5">  
                    {["Metabolic", "Iron", "Thyroid", "Lipids"].map((p) => (  
                      <span  
                        key={p}  
                        className="rounded-full px-2.5 py-1.5 font-[Figtree,Arial,sans-serif] text-[11.5px]"  
                        style={{ background: "rgba(255,255,255,0.18)", color: "#fff" }}  
                      >  
                        {p}  
                      </span>  
                    ))}  
                  </div>  
                </div>  
              </Card>  
  
              {/* Inflammation, as an image and a number. */}  
              <Card  
                background={MESH_COOL}  
                media={<ImageBed src={IMAGE_RING} />}  
                grain  
                dark  
                delay={0.12}  
                shown={shown}  
                reduce={reduce}  
                className="min-h-[320px] md:col-span-5"  
              >  
                <Head  
                  dark  
                  kicker="Inflammation"  
                  title="hs-CRP over three years"  
                  sub="Low and flat, apart from one week with a cold."  
                  right={<RoundIcon dark />}  
                />  
  
                <div className="mt-auto">  
                  <div className="flex items-end gap-3">  
                    <DotNumber  
                      value="0.6"  
                      size="lg"  
                      color="#fff"  
                      shown={shown}  
                      reduce={reduce}  
                      delay={0.4}  
                    />  
                    <span  
                      className="pb-1 font-[Figtree,Arial,sans-serif] text-[15px]"  
                      style={{ color: "rgba(255,255,255,.78)" }}  
                    >  
                      mg/L  
                    </span>  
                  </div>  
                  <svg  
                    viewBox="0 0 520 90"  
                    className="mt-4 h-[70px] w-full"  
                    fill="none"  
                    aria-hidden  
                  >  
                    <motion.path  
                      d="M10 68C60 66 96 63 140 64C186 65 214 22 246 26C280 30 300 66 344 68C392 70 452 62 510 60"  
                      stroke="rgba(255,255,255,.9)"  
                      strokeWidth={1.8}  
                      strokeLinecap="round"  
                      {...draw(0.5)}  
                    />  
                    <motion.circle  
                      cx="510"  
                      cy="60"  
                      r="6"  
                      fill={ACID}  
                      initial={reduce ? false : { scale: 0 }}  
                      animate={{ scale: shown ? 1 : 0 }}  
                      transition={{ duration: 0.5, ease, delay: reduce ? 0 : 1.1 }}  
                      style={{ transformBox: "fill-box", transformOrigin: "center" }}  
                    />  
                  </svg>  
                  <div  
                    className="flex justify-between font-[Figtree,Arial,sans-serif] text-[11.5px]"  
                    style={{ color: "rgba(255,255,255,.66)" }}  
                  >  
                    <span>2023</span>  
                    <span>2024</span>  
                    <span>2025</span>  
                    <span>today</span>  
                  </div>  
                </div>  
              </Card>  
  
              {/* The values themselves, each on its own range. */}  
              <Card  
                background={CARD}  
                delay={0.18}  
                shown={shown}  
                reduce={reduce}  
                className="md:col-span-12"  
              >  
                <Head  
                  kicker="Reference"  
                  title="Where you sit in the range"  
                  sub="Two markers need a second look, the rest can wait for the next panel."  
                  right={<RoundIcon />}  
                />  
  
                <div className="mt-7 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">  
                  {MARKERS.map((m, i) => (  
                    <RangeRow  
                      key={m.name}  
                      {...m}  
                      shown={shown}  
                      reduce={reduce}  
                      delay={0.3 + i * 0.06}  
                    />  
                  ))}  
                </div>  
              </Card>  
            </>  
          )}  
  
          {view === "recovery" && (  
            <>  
              {/* The night as a moving image. */}  
              <Card  
                background={MESH_MIST}  
                media={<VideoBed src={VIDEO_NIGHT} reduce={reduce} />}  
                grain  
                dark  
                delay={0.06}  
                shown={shown}  
                reduce={reduce}  
                className="min-h-[320px] md:col-span-7"  
              >  
                <Head  
                  dark  
                  kicker="Last night"  
                  title="Seven hours, twenty four minutes"  
                  sub="You fell asleep at 23:12 and woke once, shortly after four."  
                  right={<Status text="Rested" dot />}  
                />  
  
                <div className="mt-auto flex flex-wrap items-end justify-between gap-6 pt-8">  
                  <div className="flex items-end gap-3">  
                    <DotNumber  
                      value="7.4"  
                      size="xl"  
                      color="#fff"  
                      shown={shown}  
                      reduce={reduce}  
                      delay={0.34}  
                    />  
                    <span  
                      className="pb-1.5 font-[Figtree,Arial,sans-serif] text-[15px]"  
                      style={{ color: "rgba(255,255,255,.78)" }}  
                    >  
                      hours  
                    </span>  
                  </div>  
                  <div className="flex flex-wrap gap-1.5">  
                    {["88 min deep", "110 min REM", "1 wake"].map((p) => (  
                      <span  
                        key={p}  
                        className="rounded-full px-2.5 py-1.5 font-[Figtree,Arial,sans-serif] text-[11.5px]"  
                        style={{ background: "rgba(255,255,255,0.18)", color: "#fff" }}  
                      >  
                        {p}  
                      </span>  
                    ))}  
                  </div>  
                </div>  
              </Card>  
  
              {/* Readiness as a ring. */}  
              <Card  
                background={MESH_SAND}  
                media={  
                  <ImageBed  
                    src={IMAGE_AIRY}  
                    tint="linear-gradient(150deg, rgba(22,26,30,0.7) 0%, rgba(22,26,30,0.44) 46%, rgba(22,26,30,0.74) 100%)"  
                  />  
                }  
                grain  
                dark  
                delay={0.12}  
                shown={shown}  
                reduce={reduce}  
                className="min-h-[320px] md:col-span-5"  
              >  
                <Head  
                  dark  
                  kicker="Today"  
                  title="Readiness"  
                  sub="Sleep, resting heart rate and yesterday's load, taken together."  
                  right={<RoundIcon dark />}  
                />  
  
                <div className="mt-auto flex items-end justify-between gap-6">  
                  <div>  
                    <DotNumber  
                      value="82"  
                      size="lg"  
                      color="#fff"  
                      shown={shown}  
                      reduce={reduce}  
                      delay={0.4}  
                    />  
                    <p  
                      className="mt-3 max-w-[24ch] font-[Figtree,Arial,sans-serif] text-[13px] leading-[1.5]"  
                      style={{ color: "rgba(255,255,255,.78)" }}  
                    >  
                      A hard session is fine today. Keep the long run for tomorrow.  
                    </p>  
                  </div>  
  
                  <motion.span  
                    aria-hidden  
                    className="grid h-[92px] w-[92px] shrink-0 place-items-center rounded-full"  
                    style={{  
                      background: `conic-gradient(#fff 0turn 0.82turn, rgba(255,255,255,0.22) 0.82turn 1turn)`,  
                    }}  
                    initial={reduce ? false : { opacity: 0, scale: 0.9 }}  
                    animate={shown ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}  
                    transition={{ duration: 0.7, ease, delay: reduce ? 0 : 0.5 }}  
                  >  
                    <span  
                      className="grid h-[70px] w-[70px] place-items-center rounded-full font-[Hanken_Grotesk,Arial,sans-serif] text-[15px] font-medium"  
                      style={{ background: "rgba(30,34,40,0.62)", color: "#fff" }}  
                    >  
                      82 %  
                    </span>  
                  </motion.span>  
                </div>  
              </Card>  
  
              {/* Seven nights as stacked bars. */}  
              <Card  
                background={CARD}  
                delay={0.18}  
                shown={shown}  
                reduce={reduce}  
                className="min-h-[300px] md:col-span-7"  
              >  
                <Head  
                  kicker="Seven nights"  
                  title="Sleep stages"  
                  sub="Deep sleep is the part that moves when your week changes."  
                  right={<RoundIcon />}  
                />  
  
                <div className="mt-7 flex flex-1 items-end gap-3">  
                  {NIGHTS.map((n, i) => {  
                    const total = n.deep + n.light + n.rem;  
                    /* The column is as tall as the night was long, measured against the longest  
                       one. If they were all the same height the chart would only show the  
                       distribution and no longer how short Friday was. */  
                    const tall = (total / LONGEST_NIGHT) * 168;  
                    /* From top to bottom: REM, light sleep, deep sleep. The dark part sits at the  
                       bottom, so the column reads as depth. */  
                    const parts = [  
                      { key: "rem", v: n.rem, c: ACID },  
                      { key: "light", v: n.light, c: "#b9beb2" },  
                      { key: "deep", v: n.deep, c: INK },  
                    ];  
                    return (  
                      <div key={n.day} className="flex flex-1 flex-col items-center gap-2.5">  
                        <div  
                          className="flex w-full flex-col justify-end overflow-hidden rounded-[10px]"  
                          style={{ height: tall }}  
                        >  
                          {parts.map((p, pi) => (  
                            <motion.span  
                              key={p.key}  
                              aria-hidden  
                              className="block w-full origin-bottom"  
                              style={{ height: (p.v / total) * tall, background: p.c }}  
                              initial={reduce ? false : { scaleY: 0 }}  
                              animate={{ scaleY: shown ? 1 : 0 }}  
                              transition={{  
                                duration: 0.6,  
                                ease,  
                                delay: reduce ? 0 : 0.3 + i * 0.05 + pi * 0.04,  
                              }}  
                            />  
                          ))}  
                        </div>  
                        <span className="font-[Figtree,Arial,sans-serif] text-[11.5px]" style={{ color: MUTED }}>  
                          {n.day}  
                        </span>  
                      </div>  
                    );  
                  })}  
                </div>  
  
                <div className="mt-5 flex flex-wrap gap-4">  
                  {[  
                    { label: "Deep", c: INK },  
                    { label: "Light", c: "#b9beb2" },  
                    { label: "REM", c: ACID },  
                  ].map((l) => (  
                    <span  
                      key={l.label}  
                      className="flex items-center gap-2 font-[Figtree,Arial,sans-serif] text-[12px]"  
                      style={{ color: SOFT }}  
                    >  
                      <span  
                        aria-hidden  
                        className="block h-[9px] w-[9px] rounded-full"  
                        style={{ background: l.c }}  
                      />  
                      {l.label}  
                    </span>  
                  ))}  
                </div>  
              </Card>  
  
              {/* Head and concentration, again as a moving image. */}  
              <Card  
                background={MESH_CLAY}  
                media={<VideoBed src={VIDEO_MIND} reduce={reduce} />}  
                grain  
                dark  
                delay={0.24}  
                shown={shown}  
                reduce={reduce}  
                className="min-h-[300px] md:col-span-5"  
              >  
                <Head  
                  dark  
                  kicker="Focus"  
                  title="Clear hours per day"  
                  sub="From the short check you answer every morning."  
                  right={<Status text="Steady" />}  
                />  
  
                <div className="mt-auto flex items-end justify-between gap-4">  
                  <div className="flex items-end gap-3">  
                    <DotNumber  
                      value="5.8"  
                      size="lg"  
                      color="#fff"  
                      shown={shown}  
                      reduce={reduce}  
                      delay={0.46}  
                    />  
                    <span  
                      className="pb-1 font-[Figtree,Arial,sans-serif] text-[15px]"  
                      style={{ color: "rgba(255,255,255,.78)" }}  
                    >  
                      hours  
                    </span>  
                  </div>  
                  <span className="pb-1 font-[Figtree,Arial,sans-serif] text-[12.5px] text-right">  
                    <span className="block" style={{ color: "rgba(255,255,255,.66)" }}>  
                      Best on days after  
                    </span>  
                    <span className="block">eight hours of sleep</span>  
                  </span>  
                </div>  
              </Card>  
  
              {/* Cell metabolism as a strip, with video. */}  
              <Card  
                background={MESH_GOLD}  
                media={<VideoBed src={VIDEO_CELL} reduce={reduce} />}  
                grain  
                dark  
                delay={0.3}  
                shown={shown}  
                reduce={reduce}  
                className="md:col-span-12"  
              >  
                <div className="flex flex-wrap items-end justify-between gap-6">  
                  <Head  
                    dark  
                    kicker="Next step"  
                    title="Book the follow-up panel"  
                    sub="Two markers are worth a retest in June, the rest keeps its yearly rhythm."  
                  />  
                  <a  
                    href={bookingHref}  
                    aria-disabled={!bookingHref}  
                    className="group inline-flex items-center gap-2 rounded-[8px] px-5 py-3 font-[Figtree,Arial,sans-serif] text-[13.5px] font-medium transition-colors"  
                    style={{ background: "#fff", color: INK }}  
                  >  
                    Pick a date  
                    <ArrowUpRight  
                      size={16}  
                      strokeWidth={1.7}  
                      className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"  
                    />  
                  </a>  
                </div>  
              </Card>  
            </>  
          )}  
        </div>  
      </div>  
    </section>  
  );  
}  
  
export default SignalMatrixBoard;  
