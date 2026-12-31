import Link from "next/link";
import PortfolioHeroDemo from "./components/portfolio-hero/demo";
import { ArrowUpRight, Command } from "lucide-react";
import { componentRegistry } from "@/generated/component-registry";
import styles from "./page.module.css";

const categories = Array.from(new Set(componentRegistry.map((item) => item.category))).sort((a, b) => a.localeCompare(b));
const componentNumbers = new Map<string, number>(
  componentRegistry.map((item, index): [string, number] => [item.slug, index + 1]),
);

export default function HomePage() {
  return (
    <>
      <PortfolioHeroDemo embedded scrollTargetId="component-library" />
      <main className={styles.page} id="component-library">
      <div className={styles.frame}>
        <header className={styles.header}>
          <Link className={styles.brand} href="/" aria-label="Oxenn component library home">
            <span className={styles.brandMark}><Command size={17} /></span>
            <span>oxenn<span className={styles.brandDot}>.</span></span>
          </Link>
          <div className={styles.headerMeta}>COMPONENT LIBRARY <span>v1.0</span></div>
          <a className={styles.githubLink} href="https://github.com/DiabloNova/oxenn_components" target="_blank" rel="noreferrer">
            View repository <ArrowUpRight size={15} />
          </a>
        </header>

        <section className={styles.intro}>
          <div className={styles.eyebrow}><span /> COMPONENT INDEX / 001</div>
          <h1>Every component.<br /><em>One clear place.</em></h1>
          <p>Browse the Oxenn component collection by category. Select any component to open its live demo and documentation.</p>
          <div className={styles.stats}>
            <span><strong>{componentRegistry.length.toString().padStart(2, "0")}</strong> components</span>
            <span><strong>{categories.length.toString().padStart(2, "0")}</strong> categories</span>
          </div>
        </section>

        <section className={styles.catalog} aria-labelledby="catalog-title">
          <div className={styles.catalogHeader}>
            <div><span className={styles.sectionEyebrow}>THE LIBRARY</span><h2 id="catalog-title">Component directory</h2></div>
            <span className={styles.catalogCount}>{componentRegistry.length} entries</span>
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr><th scope="col">No.</th><th scope="col">Component</th><th scope="col">Route</th></tr>
              </thead>
              {categories.map((category) => {
                const items = componentRegistry
                  .filter((item) => item.category === category)
                  .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
                return (
                  <tbody key={category}>
                    <tr className={styles.categoryRow}>
                      <th scope="colgroup" colSpan={3}><span>{category}</span><span className={styles.categoryCount}>{items.length.toString().padStart(2, "0")}</span></th>
                    </tr>
                    {items.map((item) => (
                      <tr className={styles.componentRow} key={item.slug}>
                        <td className={styles.number}>{String(componentNumbers.get(item.slug) ?? "").padStart(2, "0")}</td>
                        <td><Link className={styles.componentLink} href={item.href}>{item.title}<ArrowUpRight size={15} /></Link></td>
                        <td className={styles.route}><code>{item.href}</code></td>
                      </tr>
                    ))}
                  </tbody>
                );
              })}
            </table>
          </div>
        </section>

        <footer className={styles.footer}><span>OXENN COMPONENTS</span><span>Next.js · React · TypeScript</span></footer>
      </div>
      </main>
    </>
  );
}
