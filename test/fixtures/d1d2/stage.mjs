import { mkdtempSync, copyFileSync, writeFileSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

export const CLEAN_CONTRACT = JSON.parse(readFileSync(join(HERE, 'clean-contract.json'), 'utf8'));
export const SLOPPY_CONTRACT = JSON.parse(readFileSync(join(HERE, 'sloppy-contract.json'), 'utf8'));

/** Stage a fixture HTML + contract into a temp site dir; cleaned up after the test. */
export function stageFixture(t, name, contract = CLEAN_CONTRACT) {
  const dir = mkdtempSync(join(tmpdir(), `d1d2-${name}-`));
  copyFileSync(join(HERE, `${name}.html`), join(dir, 'index.html'));
  writeFileSync(join(dir, 'visual-contract.json'), `${JSON.stringify(contract, null, 2)}\n`);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** Stage an empty temp dir (no fixture HTML); cleaned up after the test. */
export function stageEmptyDir(t, name) {
  const dir = mkdtempSync(join(tmpdir(), `d1d2-${name}-`));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

export function byId(checks, id) {
  return checks.find((c) => c.id === id);
}

export function readQa(dir, name) {
  const p = join(dir, 'qa', name);
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, 'utf8'));
}
