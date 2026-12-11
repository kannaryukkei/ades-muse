#!/usr/bin/env node
// Clean gallery screenshots: fresh load, hero at scroll 0, then 3D section.
import { chromium } from 'playwright';
const BASE = 'http://127.0.0.1:8123';
const OUT = '/home/hatch/workspace/ades-phase8/proof/renders';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);
console.log('hero scrollY:', await page.evaluate(() => Math.round(window.scrollY)));
await page.screenshot({ path: OUT + '/rp-desktop-hero.png' });
await page.evaluate(() => window.__lenis ? window.__lenis.scrollTo('#adegan-3d', { immediate: true }) : document.querySelector('#adegan-3d').scrollIntoView());
await page.waitForTimeout(1500);
await page.screenshot({ path: OUT + '/rp-desktop-3d.png' });
const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
await mob.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
await mob.waitForTimeout(2500);
await mob.screenshot({ path: OUT + '/rp-mobile-hero.png' });
await mob.evaluate(() => document.querySelector('#adegan-3d').scrollIntoView({ behavior: 'instant' }));
await mob.waitForTimeout(1200);
await mob.screenshot({ path: OUT + '/rp-mobile-3d.png' });
await browser.close();
console.log('done');
