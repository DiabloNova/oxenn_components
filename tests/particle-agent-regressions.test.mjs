import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const component = readFileSync(
  new URL("../components/ui/particle-agent.tsx", import.meta.url),
  "utf8",
);
const demo = readFileSync(
  new URL("../app/components/particle-agent/demo.tsx", import.meta.url),
  "utf8",
);

test("shader squares signed distances without undefined negative-base pow", () => {
  assert.doesNotMatch(component, /pow\(\(reach - uRipple\.x \* 1\.7\) \* 8\.0, 2\.0\)/);
  assert.doesNotMatch(component, /pow\(\(aPos\.y - beamY\) \* 14\.0, 2\.0\)/);
  assert.doesNotMatch(component, /pow\(\(aPos\.y - level\) \* 18\.0, 2\.0\)/);
});

test("shader uses ascending smoothstep edges for every descending transition", () => {
  for (const unsafe of [
    "smoothstep(0.1, -0.05, belowChin)",
    "smoothstep(1.0, 0.965, run)",
    "smoothstep(1.0, 0.8, abs(across))",
    "smoothstep(0.02, -0.06, home.z)",
    "smoothstep(1.0, 0.86, dot(inHead, inHead))",
    "smoothstep(1.0, 0.95, hugTo)",
    "smoothstep(BUST_HALF + FILLET_X + 0.1, BUST_HALF - 0.1, abs(hugP.x))",
    "smoothstep(0.5, 0.25, d)",
  ]) {
    assert.ok(!component.includes(unsafe), `Unsafe shader transition remains: ${unsafe}`);
  }
});

test("reduced-motion Review renders a fully scanned representative still frame", () => {
  assert.match(component, /if \(next === "review"\)\s*time = 2\.2;/);
});

test("public component does not allocate particles for unavailable halo and rig features", () => {
  assert.match(component, /const rings = 0;/);
  assert.match(component, /const limbs = rig \? 2 \* \(tube \+ handGrains\) : 0;/);
});

test("state radio group uses roving tab focus and arrow-key navigation", () => {
  assert.match(demo, /tabIndex=\{state === item\.id \? 0 : -1\}/);
  assert.match(demo, /onKeyDown=\{/);
  assert.match(demo, /ArrowRight/);
  assert.match(demo, /ArrowLeft/);
  assert.match(demo, /buttonRefs\.current\[nextIndex\]\?\.focus\(\)/);
});
