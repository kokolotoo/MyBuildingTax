import test from 'node:test';
import assert from 'node:assert/strict';
import { getVacancyFileNames } from './vacancyFileNames.js';

const origin = 'https://storage.example';
const base = `${origin}/storage/v1/object/public/signatures/`;

test('accepts only payment files for the apartment', () => {
    assert.deepEqual(getVacancyFileNames([
        `${base}2026_December_5.png`,
        `${base}2027_January_5_123.svg`,
    ], 5, origin), ['2026_December_5.png', '2027_January_5_123.svg']);
    assert.throws(() => getVacancyFileNames([`${base}2026_December_50.png`], 5, origin));
    assert.throws(() => getVacancyFileNames([`${base}2026_December_5_%2Fother.png`], 5, origin));
    assert.throws(() => getVacancyFileNames(['https://other.example/file'], 5, origin));
});
