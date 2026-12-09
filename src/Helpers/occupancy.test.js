import test from 'node:test';
import assert from 'node:assert/strict';
import { getOccupancyStartUpdate, isApartmentChargeable } from './occupancy.js';

test('moving into a vacant apartment starts fees in the current month', () => {
    const update = getOccupancyStartUpdate({ people: 0 }, 2, new Date(2026, 11, 15));
    assert.deepEqual(update, { occupancyStart: '2026-12' });
    const apartment = { people: 2, ...update };
    assert.equal(isApartmentChargeable(apartment, 2026, 10), false);
    assert.equal(isApartmentChargeable(apartment, 2026, 11), true);
    assert.equal(isApartmentChargeable(apartment, 2027, 0), true);
});

test('existing and vacant records keep their previous meaning', () => {
    assert.deepEqual(getOccupancyStartUpdate({ people: 1 }, 2), {});
    assert.deepEqual(getOccupancyStartUpdate({ people: 1 }, 0), {});
    assert.equal(isApartmentChargeable({ people: 2 }, 2025, 0), true);
    assert.equal(isApartmentChargeable({ people: 0 }, 2026, 11), false);
    assert.throws(() => getOccupancyStartUpdate({}, 1));
    assert.throws(() => isApartmentChargeable({ people: 1, occupancyStart: '2026-13' }, 2026, 11));
});
