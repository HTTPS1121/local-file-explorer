#!/usr/bin/env node
/**
 * Bundles rebuild sources into a single self-contained index.html (file:// safe).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const jsParts = ['rebuild/src/app.js'];

const html = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>סייר קבצים מקומי</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%231a1a2e'/%3E%3Cpath d='M12 22a4 4 0 0 1 4-4h12l5 6h19a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z' fill='%23c45d3e'/%3E%3C/svg%3E">
<style>
${read('rebuild/styles.css')}

${read('rebuild/stitch-deep-overrides.css')}

${read('rebuild/stitch-deep-overrides.css')}
</style>
</head>
<body>
${read('rebuild/template.html')}
<script>
'use strict';
${jsParts.map(read).join('\n\n')}
</script>
</body>
</html>
`;

writeFileSync(join(root, 'index.html'), html);
console.log('Wrote index.html (' + Math.round(html.length / 1024) + ' KB)');