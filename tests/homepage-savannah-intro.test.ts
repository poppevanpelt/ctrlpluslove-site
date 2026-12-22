import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";

const page = readFileSync("src/app/page.tsx", "utf8");
const intro = readFileSync("src/app/SavannahIntro.tsx", "utf8");
const mnemonic = readFileSync("src/app/HeroMnemonic.tsx", "utf8");

test("homepage includes the original Savannah opening on every direct visit", () => {
  assert.match(page, /import SavannahIntro from "\.\/SavannahIntro"/);
  assert.match(page, /<SavannahIntro\s*\/>/);
  for (const asset of ["entrance-mobile-v4.mp4", "entrance-desktop-v4.mp4", "entrance-poster-v4.jpg"]) {
    assert.ok(intro.includes("/savannah-intro/" + asset));
    assert.ok(statSync("public/savannah-intro/" + asset).size > 0);
  }
  assert.match(intro, /muted playsInline preload="auto"/);
});

test("entrance has one navigation CTA and keeps a playback recovery option", () => {
  assert.match(intro, /onClick=\{finish\} aria-label="Come inside"/);
  assert.doesNotMatch(intro, /skip intro/i);
  assert.match(intro, /manualPlay && !ready && <button type="button" onClick=\{tryPlay\}/);
  assert.match(intro, /!manualPlayRef\.current/);
  assert.match(mnemonic, /savannah-intro-complete/);
});
