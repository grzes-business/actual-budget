import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { expect, it } from 'vitest';

it('gets report colors from theme tokens instead of hex or RGB literals', () => {
  const reportsDir = resolve('src/components/reports');
  const violations = readdirSync(reportsDir, {
    withFileTypes: true,
    recursive: true,
  })
    .filter(
      entry =>
        entry.isFile() &&
        /\.(tsx?|s?css)$/.test(entry.name) &&
        !entry.name.endsWith('.test.ts') &&
        !entry.name.endsWith('.test.tsx'),
    )
    .map(entry => join(entry.parentPath, entry.name))
    .filter(path =>
      /#[\da-f]{3,4}\b|#[\da-f]{6}\b|#[\da-f]{8}\b|\brgba?\(/i.test(
        readFileSync(path, 'utf8'),
      ),
    );

  expect(violations).toEqual([]);
});
