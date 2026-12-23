"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Activity, Clock3, Orbit } from "lucide-react";
import { CirculariumRing } from "@/components/ui/circularium-ring";
import styles from "./page.module.css";

export default function CirculariumRingPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.back}><ArrowLeft size={16} /> Component lab</Link>
        <span className={styles.mark}><Activity size={15} /> DATA VISUALIZATION / 026</span>
        <a className={styles.source} href="https://21st.dev/@daiwiikharihar/components/circularium-ring" target="_blank" rel="noreferrer">
          21st.dev source <ArrowUpRight size={14} />
        </a>
      </header>
      <section className={styles.intro}>
        <span className={styles.kicker}>CIRCADIAN ANALYTICS / 026</span>
        <h1>Make time<br /><em>visible.</em></h1>
        <p>A responsive 24-hour focus map across the seven days of a week. Explore hourly activity in a flat radial heatmap or an orbitable isometric ring.</p>
      </section>
      <section className={styles.preview} aria-label="Circularium Ring live demo">
        <div className={styles.previewMeta}>
          <span><Orbit size={14} /> LIVE COMPONENT</span>
          <span><Clock3 size={13} /> 7 DAYS · 24 HOURS</span>
        </div>
        <div className={styles.component}>
          <CirculariumRing />
        </div>
      </section>
      <section className={styles.details}>
        <div><span>01 / EXPLORE</span><p>Switch between the 2D heatmap and 3D isometric ring. Drag to orbit the 3D view.</p></div>
        <div><span>02 / FILTER</span><p>Focus the display on the full week, weekdays, or the weekend.</p></div>
        <div><span>03 / ANALYZE</span><p>Review weekly focus time, the busiest hour, and the most active day.</p></div>
      </section>
      <footer className={styles.bottomNote}><span>CIRCULARIUM RING · @DAIWIIKHARIHAR</span><span>REACT · TYPESCRIPT · CANVAS</span></footer>
    </main>
  );
}
