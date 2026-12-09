import { doc, getDocs, getDoc, collection, updateDoc, runTransaction } from "firebase/firestore"
import { db } from "../Config/Firebase_Config"
import { getOccupancyStartUpdate } from "../Helpers/occupancy"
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
    await runTransaction(db, async transaction => {
        const snapshot = await transaction.get(apartmentRef);
        if (!snapshot.exists()) throw new Error("Апартаментът не съществува.");
        transaction.update(apartmentRef, {
            ...updatedFields,
            people,
            ...getOccupancyStartUpdate(snapshot.data(), people),
        });
    });
    winSound.play().catch(error => console.warn("Неуспешно възпроизвеждане на звук:", error));
};




export const addApartmentPicUrl = async (apartmentId, picUrl) => {
    try {
        const apartmentRef = doc(db, "Apartments", apartmentId);

        const snapshot = await getDoc(apartmentRef);

        if (!snapshot.exists()) {
            console.log("❌ Апартаментът не съществува!");
            return;
        }

        const currentData = snapshot.data();
        const currentYearArray = currentData.year || []; // ← ако няма масив, ползваме празен

        const updatedYearArray = [...currentYearArray, picUrl];

        await updateDoc(apartmentRef, {
            year: updatedYearArray
        });

        console.log("✔ Успешно добавен подпис към апартамент:", apartmentId);

    } catch (err) {
        console.error("❌ Грешка при обновяване:", err);
    }
};
