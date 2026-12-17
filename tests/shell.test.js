/* Cohérence des fichiers : tout ce que l'app charge doit exister et être mis en cache pour le hors-ligne. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const rel = (p) => relative(ROOT, p).split('\\').join('/');

const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
const shell = JSON.parse(`[${sw.match(/const SHELL = \[([\s\S]*?)\];/)[1].replace(/'/g, '"').replace(/,\s*$/, '')}]`);

test('le service worker met en cache tous les fichiers CSS et JS', () => {
  const files = [...walk(join(ROOT, 'css')), ...walk(join(ROOT, 'js'))].map(rel);
  const missing = files.filter((f) => !shell.includes(f));
  assert.deepEqual(missing, [], 'fichiers absents de SHELL dans sw.js');
});

test('chaque fichier listé dans SHELL existe', () => {
  const absent = shell.filter((f) => f !== './' && !existsSync(join(ROOT, f)));
  assert.deepEqual(absent, []);
});

test('chaque import JS pointe vers un fichier existant', () => {
  for (const f of walk(join(ROOT, 'js'))) {
    const src = readFileSync(f, 'utf8');
    for (const [, spec] of src.matchAll(/from '(\.[^']+)'/g)) {
      assert.ok(existsSync(resolve(dirname(f), spec)), `${rel(f)} importe ${spec} introuvable`);
    }
  }
});

test('index.html charge des fichiers qui existent', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  for (const [, href] of html.matchAll(/(?:href|src)="((?:css|js)\/[^"]+)"/g)) {
    assert.ok(existsSync(join(ROOT, href)), `${href} introuvable`);
  }
});

test('chaque nom importé est exporté par le module visé', () => {
  const exportsOf = (file) => {
    const src = readFileSync(file, 'utf8');
    const names = new Set();
    for (const [, n] of src.matchAll(/export (?:async )?(?:function|const|let|class) ([\w$]+)/g)) names.add(n);
    return names;
  };
  for (const f of walk(join(ROOT, 'js'))) {
    const src = readFileSync(f, 'utf8');
    for (const [, list, spec] of src.matchAll(/import \{([^}]+)\} from '(\.[^']+)'/g)) {
      const ex = exportsOf(resolve(dirname(f), spec));
      for (const name of list.split(',').map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean)) {
        assert.ok(ex.has(name), `${rel(f)} importe « ${name} » que ${spec} n’exporte pas`);
      }
    }
  }
});

test('le repère de version de index.html suit js/version.js (mise à jour des anciennes installations)', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8').match(/const APP_VERSION='([^']+)'/);
  const js = readFileSync(join(ROOT, 'js/version.js'), 'utf8').match(/APP_VERSION = '([^']+)'/);
  assert.ok(html && js);
  assert.equal(html[1], js[1]);
});

test('index.html reste du HTML seul (pas de script ni de style en ligne)', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/.test(html), 'script en ligne dans index.html : le code va dans js/');
  assert.ok(!/<style[\s>]/.test(html), 'style en ligne dans index.html : le CSS va dans css/');
});
