// Rule gate for docs/frontend-architecture.md. No dependencies.
// Run from anywhere: node frontend/scripts/check-rules.mjs
// A genuine exception gets a trailing comment on the same line: // rules-allow: <reason>
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCAN_DIRS = ['app', 'components', 'lib'];
const EXTENSIONS = ['.ts', '.tsx', '.css'];

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return walk(full);
    return EXTENSIONS.some((ext) => name.endsWith(ext)) ? [full] : [];
  });
}

/** Blank out comments but keep line numbers, so a rule quoted in a comment is not a hit. */
function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`])\/\/.*$/gm, (line, lead) => lead);
}

const RULES = [
  {
    name: 'no-web-storage',
    why: 'Tokens and user data never go in localStorage or sessionStorage (httpOnly cookies only).',
    pattern: /\b(localStorage|sessionStorage)\b/,
  },
  {
    name: 'single-refresh',
    why: 'Only lib/api.ts may call /auth/refresh; a second refresh revokes the session.',
    pattern: /auth\/refresh/,
    skip: (file) => file === 'lib/api.ts',
  },
  {
    name: 'no-direct-fetch',
    why: 'Call the backend through lib/api.ts or lib/api.server.ts, not fetch().',
    pattern: /(^|[^.\w])fetch\s*\(/,
    skip: (file) => file.startsWith('lib/'),
  },
  {
    name: 'no-raw-hex',
    why: 'Use the design tokens from the shell theme, not raw hex colours.',
    pattern: /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/,
    skip: (file) => file === 'app/globals.css',
  },
  {
    name: 'no-arbitrary-size',
    why: 'Use the spacing and size scale, not arbitrary pixel values like w-[437px].',
    pattern: /\b[a-z-]+-\[\d+px\]/,
  },
];

const failures = [];

for (const dir of SCAN_DIRS) {
  for (const full of walk(join(root, dir))) {
    const file = relative(root, full).split(sep).join('/');
    const raw = readFileSync(full, 'utf8');
    const rawLines = raw.split('\n');
    const lines = stripComments(raw).split('\n');

    if (file.startsWith('app/api/')) {
      failures.push({
        file,
        line: 1,
        rule: 'no-route-handlers',
        why: 'No route handlers under app/api/: the backend owns /api.',
      });
    }

    if (/^app\/.*\/?page\.tsx$/.test(file)) {
      const first = lines.find((l) => l.trim() !== '') ?? '';
      if (/^\s*['"]use client['"]/.test(first)) {
        failures.push({
          file,
          line: 1,
          rule: 'server-page',
          why: "A page.tsx is a server component: move 'use client' down into a component.",
        });
      }
    }

    lines.forEach((text, index) => {
      if (/rules-allow:/.test(rawLines[index])) return;
      for (const rule of RULES) {
        if (rule.skip?.(file)) continue;
        if (rule.pattern.test(text)) {
          failures.push({ file, line: index + 1, rule: rule.name, why: rule.why });
        }
      }
    });
  }
}

if (failures.length === 0) {
  console.log('check-rules: ok');
} else {
  for (const f of failures) {
    console.error(`${f.file}:${f.line}  [${f.rule}]  ${f.why}`);
  }
  console.error(`\ncheck-rules: ${failures.length} problem(s). See docs/frontend-architecture.md.`);
  process.exit(1);
}
