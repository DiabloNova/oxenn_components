import Link from "next/link";
import styles from "./page.module.css";

const palette = [
  { name: "Primary", token: "--primary", light: "#1a73e8", dark: "#a8c7fa" },
  { name: "Accent", token: "--accent", light: "#e8f0fe", dark: "#394457" },
  { name: "Background", token: "--background", light: "#ffffff", dark: "#131314" },
  { name: "Foreground", token: "--foreground", light: "#1f1f1f", dark: "#e3e3e3" },
  { name: "Muted", token: "--muted", light: "#f1f3f4", dark: "#2d2f31" },
  { name: "Border", token: "--border", light: "#dadce0", dark: "#444746" },
  { name: "Destructive", token: "--destructive", light: "#d93025", dark: "#f28b82" },
  { name: "Chart 1", token: "--chart-1", light: "#4285f4", dark: "#8ab4f8" },
  { name: "Chart 2", token: "--chart-2", light: "#34a853", dark: "#81c995" },
  { name: "Chart 3", token: "--chart-3", light: "#fbbc05", dark: "#fde293" },
  { name: "Chart 4", token: "--chart-4", light: "#ea4335", dark: "#f28b82" },
  { name: "Chart 5", token: "--chart-5", light: "#a142f4", dark: "#d7aefb" },
];

export default function GoogleMaterialThemePage() {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link className={styles.back} href="/">← All components</Link>
        <header className={styles.header}>
          <p className={styles.eyebrow}>THEME PRESET · LIGHT & DARK</p>
          <h1>Google Material Theme</h1>
          <p className={styles.description}>A complete Google-inspired design-token palette with light and dark modes, typography, chart colors, sidebar tokens, borders, and shadow settings.</p>
        </header>
        <section className={styles.preview} aria-label="Theme palette preview">
          <div className={styles.previewHeader}><span>COLOR SYSTEM</span><span>12 CORE TOKENS</span></div>
          <div className={styles.columns}>
            <div className={styles.themeLight}>
              <h2>Light</h2>
              <div className={styles.swatches}>{palette.map((item) => <div className={styles.swatch} key={item.token}><span className={styles.color} style={{ backgroundColor: item.light }} /><span className={styles.swatchText}><strong>{item.name}</strong><code>{item.light}</code></span></div>)}</div>
            </div>
            <div className={styles.themeDark}>
              <h2>Dark</h2>
              <div className={styles.swatches}>{palette.map((item) => <div className={styles.swatch} key={item.token}><span className={styles.color} style={{ backgroundColor: item.dark }} /><span className={styles.swatchText}><strong>{item.name}</strong><code>{item.dark}</code></span></div>)}</div>
            </div>
          </div>
        </section>
        <section className={styles.usage}>
          <h2>Installation</h2>
          <p>Copy <code>google-material-theme.css</code> into your project and import it from your global stylesheet. The supplied <code>:root</code>, <code>.dark</code>, and <code>@theme inline</code> declarations are preserved in the source file.</p>
          <pre>{'@import "./google-material-theme/google-material-theme.css";'}</pre>
          <p className={styles.note}>The stylesheet is a theme preset: it defines design tokens and Tailwind theme mappings rather than rendering a standalone interactive widget.</p>
        </section>
      </div>
    </main>
  );
}
