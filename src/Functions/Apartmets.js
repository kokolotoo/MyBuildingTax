import { doc, getDocs, getDoc, collection, runTransaction } from "firebase/firestore"
import { db } from "../Config/Firebase_Config"
import { getOccupancyStartUpdate } from "../Helpers/occupancy"
import { finishVacancyCleanup } from "./vacancyCleanup"
import { isApartmentChargeable } from "../Helpers/occupancy"
import { MONTHS_BG, isApartmentPaidForMonth } from "../Helpers/GenerateMonths"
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




export const addApartmentPicUrl = async (apartmentId, picUrl, year, monthName, expectedVersion) => {
    const apartmentRef = doc(db, "Apartments", apartmentId);
    await runTransaction(db, async transaction => {
        const snapshot = await transaction.get(apartmentRef);
        if (!snapshot.exists()) throw new Error("Апартаментът не съществува.");
        const apartment = snapshot.data();
        const monthIndex = MONTHS_BG.indexOf(monthName);
        if (monthIndex < 0 || apartment.vacancyCleanup ||
            (apartment.vacancyVersion ?? null) !== expectedVersion ||
            !isApartmentChargeable(apartment, year, monthIndex)) {
            throw new Error("За този месец няма начислена такса за апартамента.");
        }
        if (isApartmentPaidForMonth(apartment, year, monthIndex)) {
            throw new Error("Плащането за този месец вече е отчетено.");
        }
        transaction.update(apartmentRef, { year: [...(Array.isArray(apartment.year) ? apartment.year : []), picUrl] });
    });
};
