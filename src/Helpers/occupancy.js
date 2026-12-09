import { getCurrentMonthKey, getMonthKey } from './GenerateMonths.js';

export function getOccupancyStartUpdate(apartment, people, date = new Date()) {
    const previous = apartment.people;
    if (previous == null || String(previous).trim() === '' || !Number.isInteger(Number(previous)) || Number(previous) < 0) {
        throw new Error('Невалиден брой жители в данните на апартамента.');
    }
    return Number(previous) === 0 && people > 0
        ? { occupancyStart: getCurrentMonthKey(date) }
        : {};
}

export function isApartmentChargeable(apartment, year, monthIndex) {
    const start = apartment.occupancyStart;
    if (start !== undefined && start !== null && !/^\d{4}-(0[1-9]|1[0-2])$/.test(start)) {
        throw new Error('Невалиден месец на нанасяне за апартамента.');
    }
    return Number(apartment.people) > 0 && (!start || getMonthKey(year, monthIndex) >= start);
}
