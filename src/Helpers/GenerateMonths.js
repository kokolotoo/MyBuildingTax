export const MONTHS_BG = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

export const getMonthKey = (year, monthIndex) =>
    `${year}-${String(monthIndex + 1).padStart(2, "0")}`;

export const getCurrentMonthKey = (date = new Date()) =>
    getMonthKey(date.getFullYear(), date.getMonth());

export const getCurrentMonthInfo = (date = new Date()) => {
    const year = date.getFullYear();
    const monthIndex = date.getMonth();

    return {
        year,
        monthIndex,
        monthKey: getMonthKey(year, monthIndex),
        monthName: MONTHS_BG[monthIndex],
        monthLabel: date.toLocaleDateString("bg-BG", { month: "long" }),
    };
};

export const isApartmentPaidForMonth = (apartment, year, monthIndex) => {
    if (!Array.isArray(apartment?.year)) return false;

    const monthName = MONTHS_BG[monthIndex];
    return apartment.year.some(url =>
        typeof url === "string" &&
        url.includes(`${year}_${monthName}_${apartment.apartment}`)
    );
};
