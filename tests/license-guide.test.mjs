import assert from 'node:assert/strict';
import test from 'node:test';
import { licenseGuide } from '../src/lib/license-guide.ts';

test('shows terms for exact recognized licenses in both languages', () => {
  assert.match(licenseGuide('MIT', 'ko').conditions, /저작권과 허가 고지/);
  assert.equal(licenseGuide('MIT', 'en').source, 'https://spdx.org/licenses/MIT.html');
  assert.match(licenseGuide('GPL-3.0', 'en').conditions, /distributing/);
  assert.match(licenseGuide('AGPL-3.0-only', 'en').conditions, /over a network/);
  assert.match(licenseGuide('MPL-2.0', 'en').conditions, /Separate files/);
});

test('missing, custom, and compound license labels require checking the upstream terms', () => {
  const fallback = licenseGuide(null, 'en');
  assert.equal(fallback.commercial, 'Check the original terms');
  assert.match(fallback.conditions, /unavailable/);
  for (const license of ['LicenseRef-Project', 'MIT OR Apache-2.0', '__proto__']) {
    const result = licenseGuide(license, 'en');
    assert.equal(result.commercial, fallback.commercial);
    assert.equal(result.source, null);
  }
});
