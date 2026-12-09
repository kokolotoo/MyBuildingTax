export function getVacancyFileNames(urls, apartmentNumber, origin) {
    if (!Array.isArray(urls)) throw new Error('Невалидни записи за плащанията.');
    if (!Number.isInteger(apartmentNumber) || apartmentNumber < 0) {
        throw new Error('Невалиден номер на апартамент.');
    }
    return urls.map(value => {
        if (typeof value !== 'string') throw new Error('Невалиден адрес на подпис.');
        const url = new URL(value);
        const prefix = '/storage/v1/object/public/signatures/';
        if (url.origin !== origin || !url.pathname.startsWith(prefix)) {
            throw new Error('Непознат адрес на подпис. Почистването е спряно.');
        }
        const name = decodeURIComponent(url.pathname.slice(prefix.length));
        const pattern = new RegExp(`^\\d{4}_(January|February|March|April|May|June|July|August|September|October|November|December)_${apartmentNumber}(?:_|\\.)`);
        if (!pattern.test(name) || name.includes('/') || name.includes('\\')) {
            throw new Error('Подписът не съответства на апартамента. Почистването е спряно.');
        }
        return name;
    });
}
