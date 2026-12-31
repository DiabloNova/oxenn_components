import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const component = readFileSync(new URL("../components/ui/portfolio-hero.tsx", import.meta.url), "utf8");
const homepage = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const demo = readFileSync(new URL("../app/components/portfolio-hero/demo.tsx", import.meta.url), "utf8");

test("preserves the supplied hero's visual and animation contract", () => {
  for (const source of [
    'text="ALEX"',
    'text="KANE"',
    'text="Designing human experiences in code."',
    'color: "#C3E41D"',
    `fontFamily: "'Fira Code', monospace"`,
    `fontFamily: "'Antic', sans-serif"`,
    'https://cdn.21st.dev/assets/mirror/ab/ab446b6268e5c557c5ab42bea462c11ba3f817ad4db9d6cb70c412b829f53568.jpg',
    'animateBy="letters"',
    'animateBy="words"',
    'transition: `all 0.5s ease-out ${i * delay}ms`',
    'text-[100px] sm:text-[140px] md:text-[180px] lg:text-[210px]',
    'w-[65px] h-[110px] sm:w-[90px] sm:h-[152px] md:w-[110px] md:h-[185px] lg:w-[129px] lg:h-[218px]',
  ]) {
    assert.ok(component.includes(source), `Expected original design detail to remain: ${source}`);
  }
  assert.match(component, /const Button = React\.forwardRef/);
  assert.match(component, /<Menu/);
  assert.match(component, /<X/);
  assert.match(component, /<ChevronDown/);
});

test("keeps theme changes scoped to the hero and restores observer resources", () => {
  assert.doesNotMatch(component, /document\.documentElement\.classList/);
  assert.match(component, /className=\{`\$\{isDark \? "dark" : ""\} relative min-h-screen/);
  assert.match(component, /observer\.disconnect\(\)/);
  assert.match(component, /className=\{\`m-0 inline-flex flex-wrap/);
});

test("supports embedded homepage behavior without changing standalone defaults", () => {
  assert.match(component, /embedded\s*=\s*false/);
  assert.match(component, /embedded \? "absolute top-0 left-0 right-0 z-50 px-6 py-6" : "fixed top-0 left-0 right-0 z-50 px-6 py-6"/);
  assert.match(component, /<section className="relative min-h-screen flex flex-col">/);
  assert.match(demo, /embedded\?: boolean/);
  assert.match(demo, /scrollTargetId\?: string/);
  assert.match(homepage, /id="component-library"/);
  assert.match(homepage, /embedded scrollTargetId="component-library"/);
  assert.match(component, /scrollIntoView\(\{ behavior: "smooth" \}\)/);
});
