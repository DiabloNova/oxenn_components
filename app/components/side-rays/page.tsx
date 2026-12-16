"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, MousePointer2 } from "lucide-react";
import SideRays from "@/components/side-rays/SideRays";
import styles from "./page.module.css";

export default function SideRaysPage() {
  return (
    <main className={styles.page}>
      <div className={styles.background} aria-hidden="true">
        <SideRays
          rayColor1="#2d302f"
          rayColor2="#60a5fa"
          origin="top-right"
          speed={2.5}
          intensity={2}
          spread={2}
          density={5}
          followMouse={true}
          tilt={-9}
          falloff={1}
          lightMode
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      <div className={styles.content}>
        <header className={styles.header}>
          <Link href="/" className={styles.back}>
            <ArrowLeft size={16} /> Component lab
          </Link>
          <span className={styles.mark}>REACT BITS · BACKGROUND</span>
          <a
            className={styles.source}
            href="https://reactbits.dev/backgrounds/side-rays"
            target="_blank"
            rel="noreferrer"
          >
            React Bits docs <ArrowUpRight size={14} />
          </a>
        </header>

        <section className={styles.intro}>
          <span className={styles.kicker}>INTERACTIVE BACKGROUND / SIDE RAYS</span>
          <h1>
            Light from
            <br />
            <em>the edges.</em>
          </h1>
          <p>
            A quiet fan of light, drifting from the upper-right corner and
            responding to pointer movement. Move across the page to explore
            the changing angle of the rays.
          </p>
          <span className={styles.hint}>
            <MousePointer2 size={14} /> MOVE YOUR POINTER TO INTERACT
          </span>
        </section>

        <section className={styles.info} aria-label="SideRays configuration">
          <div>
            <span>01 / ORIGIN</span>
            <p>Top right · tilted −9°</p>
          </div>
          <div>
            <span>02 / PALETTE</span>
            <p>Charcoal · sky blue</p>
          </div>
          <div>
            <span>03 / RENDERING</span>
            <p>WebGL 2 · reduced-motion aware</p>
          </div>
        </section>
      </div>
    </main>
  );
}
