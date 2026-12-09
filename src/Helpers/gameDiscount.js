import { getMonthKey } from "./GenerateMonths.js";

const MAX_GAME_DISCOUNT = 1;

export const getQuizDiscount = correctCount =>
    correctCount === 4 ? MAX_GAME_DISCOUNT : 0;

export const getGameDiscount = (apartment, year, monthIndex) => {
    const discount = Number(apartment?.game?.[getMonthKey(year, monthIndex)]);
    return Number.isFinite(discount) && discount > 0 ? Math.min(discount, MAX_GAME_DISCOUNT) : 0;
};
