import { mkdtempSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

export const CLEAN_CONTRACT = {
  brief: 'Jasa pembuatan landing page untuk usaha kecil',
  hero: { copy: { kind: 'mood', promisesAttested: false } },
  motion: {
    heroIntro: { type: 'fade', durationMs: 550 },
    heroLoadInMs: 550,
    moment: { id: 'demo-live' },
    revealCount: 2,
    revealDurationMs: 400,
    frequencyPerDay: 10,
    parallaxPct: 0,
  },
  colorRoles: {
    signalHex: '#1A5C38',
    signalMaxElements: 6,
    signalPlacements: ['header a.cta', 'hero a.cta'],
  },
};

export const SLOPPY_CONTRACT = {
  brief: 'Jasa pembuatan landing page untuk usaha kecil',
  hero: { copy: { kind: 'mood', promisesAttested: false } },
  motion: {
    heroIntro: null,
    heroLoadInMs: 900,
    moment: null,
    revealCount: 34,
    parallaxPct: 0,
  },
  colorRoles: {
    signalHex: '#F4600C',
    signalMaxElements: 6,
    signalPlacements: ['header a.cta', 'hero a.cta'],
  },
};

/** Stage a fixture HTML + contract into a temp site dir; cleaned up after the test. */
export function stageFixture(t, name, contract) {
  const dir = mkdtempSync(join(tmpdir(), `d3d6-${name}-`));
  copyFileSync(join(HERE, `${name}.html`), join(dir, 'index.html'));
  writeFileSync(join(dir, 'visual-contract.json'), `${JSON.stringify(contract, null, 2)}\n`);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

export function byId(checks, id) {
  return checks.find((c) => c.id === id);
}
