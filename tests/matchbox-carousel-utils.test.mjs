import assert from "node:assert/strict";
import test from "node:test";
import { hasWrapped, normalizeTint, readable, shade } from "../components/ui/matchbox-carousel-utils.mjs";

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

test("distinguishes actual circular wrapping from ordinary multi-step movement", () => {
  assert.equal(hasWrapped(3, 0, 2, 6), false);
  assert.equal(hasWrapped(4, 0, 2, 6), true);
  assert.equal(hasWrapped(1, 0, 2, 3), true);
  assert.equal(hasWrapped(2, 1, 1, 6), false);
});
