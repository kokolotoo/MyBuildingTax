import { doc, getDocs, getDoc, collection, runTransaction } from "firebase/firestore"
import { db } from "../Config/Firebase_Config"
import { getOccupancyStartUpdate } from "../Helpers/occupancy"
import { finishVacancyCleanup } from "./vacancyCleanup"
import { isApartmentChargeable } from "../Helpers/occupancy"
import { MONTHS_BG, isApartmentPaidForMonth } from "../Helpers/GenerateMonths"
import { getGameDiscount } from "../Helpers/gameDiscount"
const winSound = new Audio('/deleteOldFile.mp3')


//взема конкретен апартамент подаден като аргумент
export const getSingleApartment = async (apartment) => {
    try {
        const productRef = doc(db, "Apartments", `apart${apartment}`);
        const snapshot = await getDoc(productRef);

        if (snapshot.exists()) {

            return snapshot.data()

        } else {
            console.log("⚠️ Документът не съществува!");
        }

    } catch (err) {
        console.error("❌ Грешка при четене:", err);
    }
}



//взема всички апартаменти
export const getAllApartments = async () => {
    try {
        const querySnapshot = await getDocs(collection(db, "Apartments"));

        const apartments = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        // Сортиране по apartment (нарастващо)
        apartments.sort((a, b) => a.apartment - b.apartment);
        return apartments;

    } catch (err) {
        console.error("Грешка при четене на Apartments:", err);
        return [];
    }
};




//Ъпдейтва инфото за конкретен апартамент
export const editApartment = async (apartmentId, updatedFields) => {
    const people = Number(updatedFields.people);
    if (!Number.isInteger(people) || people < 0) {
        throw new Error("Броят на жителите трябва да е цяло неотрицателно число.");
    }
    const apartmentRef = doc(db, "Apartments", apartmentId);
    const pending = await runTransaction(db, async transaction => {
        const snapshot = await transaction.get(apartmentRef);
        if (!snapshot.exists()) throw new Error("Апартаментът не съществува.");
        const apartment = snapshot.data();
        if (apartment.vacancyCleanup && people !== 0) {
            throw new Error("Първо завърши почистването: запази апартамента с 0 жители.");
        }
        const cleanup = people === 0 ? apartment.vacancyCleanup || {
            token: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            apartmentNumber: Number(apartment.apartment),
            urls: apartment.year ?? [],
        } : null;
        transaction.update(apartmentRef, cleanup ? {
            owner: '', phone: '', pets: false, people: 0, vacancyCleanup: cleanup, vacancyVersion: cleanup.token,
        } : {
            ...updatedFields,
            people,
            ...getOccupancyStartUpdate(apartment, people),
        });
        return cleanup;
    });
    if (pending) {
        try {
            await finishVacancyCleanup(apartmentRef, pending);
        } catch (error) {
            throw new Error(`Апартаментът е освободен, но почистването не завърши. Запази го отново с 0 жители. ${error.message}`);
        }
    }
    winSound.play().catch(error => console.warn("Неуспешно възпроизвеждане на звук:", error));
};




export const addApartmentPicUrl = async (apartmentId, picUrl, year, monthName, expectedVersion, amount, isFree, cashierApartment) => {
    const apartmentRef = doc(db, "Apartments", apartmentId);
    const settingsRef = doc(db, "DataTax", "settings");
    const incomeYear = new Date().getFullYear();
    return runTransaction(db, async transaction => {
        const [snapshot, settingsSnapshot] = await Promise.all([
            transaction.get(apartmentRef),
            transaction.get(settingsRef),
        ]);
        if (!snapshot.exists()) throw new Error("Апартаментът не съществува.");
        if (!settingsSnapshot.exists()) throw new Error("Настройките на входа не са намерени.");
        const apartment = snapshot.data();
        const settings = settingsSnapshot.data();
        const monthIndex = MONTHS_BG.indexOf(monthName);
        if (monthIndex < 0 || apartment.vacancyCleanup ||
            (apartment.vacancyVersion ?? null) !== expectedVersion ||
            !isApartmentChargeable(apartment, year, monthIndex)) {
            throw new Error("За този месец няма начислена такса за апартамента.");
        }
        if (isApartmentPaidForMonth(apartment, year, monthIndex)) {
            throw new Error("Плащането за този месец вече е отчетено.");
        }
        if (Number(settings.cashier?.apartment) !== Number(cashierApartment)) {
            throw new Error("Правото за регистриране на плащания вече не е активно.");
        }
        const baseTax = Number(apartment.people) * Number(
            Number(apartment.apartment) <= 6 ? settings.lowTax ?? 3.5 : settings.hightTax ?? 7.5
        ) + (apartment.pets ? Number(settings.petTax ?? 5) : 0);
        const currentTax = Math.max(0, Number((baseTax - getGameDiscount(apartment, year, monthIndex)).toFixed(2)));
        if (!Number.isFinite(amount) || !Number.isFinite(currentTax) || Math.abs(currentTax - amount) >= 0.01) {
            throw new Error("Таксата се е променила. Презареди отчета и опитай отново.");
        }
        const settingsUpdate = {};
        if (!isFree) {
            const funds = Number(settings.money);
            if (settings.money == null || !Number.isFinite(funds)) {
                throw new Error("Няма валидна наличност в настройките на входа.");
            }
            settingsUpdate.money = Number((funds + amount).toFixed(2));
        }
        if (incomeYear >= 2027) {
            const annualIncome = settings.annualIncome;
            if (annualIncome != null && (typeof annualIncome !== "object" || Array.isArray(annualIncome))) {
                throw new Error("Годишните приходи съдържат невалидни данни.");
            }
            const previousIncome = annualIncome?.[incomeYear];
            if (previousIncome !== undefined && (typeof previousIncome !== "number" || !Number.isFinite(previousIncome) || previousIncome < 0)) {
                throw new Error("Годишният приход съдържа невалидна сума.");
            }
            settingsUpdate[`annualIncome.${incomeYear}`] = Number(((previousIncome ?? 0) + (isFree ? 0 : amount)).toFixed(2));
        }
        transaction.update(apartmentRef, { year: [...(Array.isArray(apartment.year) ? apartment.year : []), picUrl] });
        if (Object.keys(settingsUpdate).length) transaction.update(settingsRef, settingsUpdate);
        return { ...settings, ...(settingsUpdate.money !== undefined ? { money: settingsUpdate.money } : {}),
            ...(incomeYear >= 2027 ? { annualIncome: { ...settings.annualIncome, [incomeYear]: settingsUpdate[`annualIncome.${incomeYear}`] } } : {}) };
    });
};
