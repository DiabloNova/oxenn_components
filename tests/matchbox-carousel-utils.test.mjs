import assert from "node:assert/strict";
import test from "node:test";
import { hasWrapped, normalizeTint, queueNavigation, readable, shade, shouldRunNavigation, signedOffset } from "../components/ui/matchbox-carousel-utils.mjs";

test("normalizes supported short and long hex tint values", () => {
  assert.equal(normalizeTint("#fff", "#C8553D"), "#FFFFFF");
  assert.equal(normalizeTint("#aBc", "#C8553D"), "#AABBCC");
  assert.equal(normalizeTint("#12abEF", "#C8553D"), "#12ABEF");
});

test("uses a deterministic palette fallback for unsupported CSS color formats", () => {
  assert.equal(normalizeTint("wheat", "#C8553D"), "#C8553D");
  assert.equal(normalizeTint("rgb(255, 255, 255)", "#2F4B7C"), "#2F4B7C");
  assert.equal(normalizeTint("#12", "#2F4B7C"), "#2F4B7C");
});

test("chooses the higher-contrast sleeve foreground", () => {
  assert.equal(readable("#FFFFFF"), "#1E1B18");
  assert.equal(readable("#000000"), "#FBF8F3");
  assert.equal(readable("#777777"), "#FBF8F3");
  assert.equal(readable("#808080"), "#1E1B18");
});

test("shades normalized colors without changing their input", () => {
  assert.equal(shade("#FFFFFF", -0.5), "rgb(128, 128, 128)");
  assert.equal(shade("#000000", 0.5), "rgb(128, 128, 128)");
});

test("uses one consistent signed offset range for even and odd item counts", () => {
  assert.deepEqual(Array.from({ length: 6 }, (_, index) => signedOffset(index, 0, 6)), [0, 1, 2, 3, -2, -1]);
  assert.deepEqual(Array.from({ length: 5 }, (_, index) => signedOffset(index, 0, 5)), [0, 1, 2, -2, -1]);
});

test("keeps ordinary one-step movement across offset zero animated", () => {
  assert.equal(hasWrapped(0, 0, 1, 6), false);
  assert.equal(hasWrapped(1, 0, 1, 6), false);
  assert.equal(hasWrapped(5, 0, 1, 6), false);
  assert.equal(hasWrapped(4, 0, 1, 6), true);
});

test("distinguishes a two-position move from the items that actually cross the seam", () => {
  const wrapped = Array.from({ length: 6 }, (_, index) => index).filter((index) => hasWrapped(index, 0, 2, 6, 2));
  assert.deepEqual(wrapped, [4, 5]);
  assert.equal(hasWrapped(3, 0, 2, 6, 2), false);
  assert.equal(hasWrapped(0, 0, 2, 6, 2), false);
});

test("uses the shortest representable animation for accumulated moves longer than half a cycle", () => {
  const forwardIntent = Array.from({ length: 6 }, (_, index) => index).filter((index) => hasWrapped(index, 1, 5, 6, 4));
  const backwardIntent = Array.from({ length: 6 }, (_, index) => index).filter((index) => hasWrapped(index, 1, 5, 6, -2));
  assert.deepEqual(forwardIntent, [3, 4]);
  assert.deepEqual(backwardIntent, [3, 4]);
});

test("keeps selected boxes animated when accumulated moves wrap past half a cycle", () => {
  let pending = queueNavigation(null, 1, 1, undefined, "user", 3);
  pending = queueNavigation(pending, 1, 1, undefined, "user", 3);
  assert.deepEqual(pending, { target: 0, steps: 2, source: "user" });

  const wrapped = Array.from({ length: 3 }, (_, index) => index).filter((index) => hasWrapped(index, 1, pending.target, 3, pending.steps));
  assert.deepEqual(wrapped, [2]);
  assert.equal(hasWrapped(0, 1, pending.target, 3, pending.steps), false);
  assert.equal(hasWrapped(1, 1, pending.target, 3, pending.steps), false);
});

test("uses accumulated direction only to break an exact half-cycle tie", () => {
  const forwardTie = Array.from({ length: 4 }, (_, index) => index).filter((index) => hasWrapped(index, 0, 2, 4, 2));
  const backwardTie = Array.from({ length: 4 }, (_, index) => index).filter((index) => hasWrapped(index, 0, 2, 4, -2));
  assert.deepEqual(forwardTie, [0, 3]);
  assert.deepEqual(backwardTie, [1, 2]);
});

test("detects true seam crossings in both directions and for odd item counts", () => {
  assert.equal(hasWrapped(4, 0, 1, 6, 1), true);
  assert.equal(hasWrapped(3, 0, 5, 6, -1), true);
  assert.equal(hasWrapped(3, 0, 2, 5, 2), true);
  assert.equal(hasWrapped(2, 0, 2, 5, 2), false);
  assert.equal(hasWrapped(2, 1, 1, 6), false);
});

test("coalesces repeated relative user input into one pending destination", () => {
  let pending = null;
  for (let i = 0; i < 3; i += 1) pending = queueNavigation(pending, 1, 1, undefined, "user", 6);
  assert.deepEqual(pending, { target: 4, steps: 3, source: "user" });
  for (let i = 0; i < 3; i += 1) pending = queueNavigation(pending, 1, 1, undefined, "user", 6);
  assert.deepEqual(pending, { target: 1, steps: 0, source: "user" });
});

test("does not let autoplay replace pending user navigation", () => {
  const userPending = { target: 5, steps: -2, source: "user" };
  assert.equal(queueNavigation(userPending, 1, 1, undefined, "autoplay", 6), userPending);
});

test("user input supersedes a pending autoplay move without inheriting its step", () => {
  const autoPending = { target: 2, steps: 1, source: "autoplay" };
  assert.deepEqual(queueNavigation(autoPending, 1, -1, undefined, "user", 6), { target: 0, steps: -1, source: "user" });
});

test("builds later relative input on a pending direct user selection", () => {
  const selected = queueNavigation(null, 0, -1, 4, "user", 6);
  assert.deepEqual(queueNavigation(selected, 0, 1, undefined, "user", 6), { target: 5, steps: -1, source: "user" });
});

test("allows user navigation while dropping autoplay requests when rotation is paused", () => {
  assert.equal(shouldRunNavigation({ target: 2, steps: 1, source: "autoplay" }, false), false);
  assert.equal(shouldRunNavigation({ target: 2, steps: 1, source: "autoplay" }, true), true);
  assert.equal(shouldRunNavigation({ target: 2, steps: 1, source: "user" }, false), true);
  assert.equal(shouldRunNavigation(null, false), false);
});
