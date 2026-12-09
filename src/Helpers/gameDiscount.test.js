import test from 'node:test';
import assert from 'node:assert/strict';
import { getGameDiscount, getQuizDiscount } from './gameDiscount.js';

test('awards one euro only for four correct answers', () => {
    for (const count of [0, 1, 2, 3]) {
        assert.equal(getQuizDiscount(count), 0);
    }
    assert.equal(getQuizDiscount(4), 1);
});

test('uses saved discounts up to one euro for the selected month', () => {
    const apartment = { game: { '2026-11': 0.5, '2026-12': 2 } };
    assert.equal(getGameDiscount(apartment, 2026, 10), 0.5);
    assert.equal(getGameDiscount(apartment, 2026, 11), 1);
    assert.equal(getGameDiscount(apartment, 2027, 0), 0);
});
