import { ref, get, runTransaction } from "firebase/database";
import { doc, getDoc, updateDoc, addDoc, collection, getDocs } from "firebase/firestore";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, signInWithPopup, getAdditionalUserInfo, deleteUser } from "firebase/auth";
import { auth, googleProvider, db, realtimeDB } from "../Config/Firebase_Config";
import { completeGoogleAccountSignIn } from "./googleAccountFlow";
const winSound = new Audio('/deleteOldFile.mp3')
const errorAudio = new Audio('/error.mp3')

/**
 * Изтрива акаунта на текущо влезлия потребител от Authentication и 
 * свързания запис в Realtime DB.
 * * @param {string} apartmentNumber - Номерът на апартамента, свързан с потребителя (user.user).
 * @returns {Promise<void>}
 */



//Изтрива акаунд
export const deleteSelfAccount = async (apartmentNumber) => {
    const user = auth.currentUser;
    if (!user) {
        throw new Error("Няма влязъл потребител.");
    }

    const dbRef = ref(realtimeDB, `numbers/${apartmentNumber}`);
    const snapshot = await get(dbRef);
    if (snapshot.val()?.value !== user.uid) {
        throw new Error("Връзката с апартамента е променена. Обнови страницата и опитай отново.");
    }

    const removal = await runTransaction(dbRef, current => {
        if (current === null || current?.value === user.uid) return null;
        return undefined;
    });
    if (!removal.committed) {
        throw new Error("Firebase не потвърди изтриването на регистрацията. Обнови страницата и опитай отново.");
    }

    try {
        await deleteUser(user);
    } catch (error) {
        try {
            await get(dbRef);
            const restored = await runTransaction(dbRef, current => {
                if (current === null) return { value: user.uid };
                return current?.value === user.uid ? current : undefined;
            });
            if (!restored.committed) throw new Error("Номерът вече е зает.");
        } catch (restoreError) {
            throw new Error(`Акаунтът не беше изтрит (${error.message}), а връзката с апартамента не можа да бъде възстановена (${restoreError.message}). Свържи се с касиера.`);
        }
        throw error;
    }
    sessionStorage.removeItem('loginUser');
    localStorage.removeItem('loginUser');
    winSound.play();
};


//логване
export const signIn = async (email, password, checkBox) => {
    try {

        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const numberOfApartment = await getApartmentByUserId(userCredential.user.uid);

        if (!numberOfApartment) {
            alert('няма намерен номер на апартамент');
            return;
        }

        const data = await getTaxData();
        const cashier = data.cashier.apartment;
        const houseMenager = data.houseMenager.apartment;

        const newUser = {
            user: numberOfApartment,
            cashier: compareIsCashier(numberOfApartment, cashier),
            housMenager: compareIsCashier(numberOfApartment, houseMenager),
            uid: userCredential.user.uid
        };

        if (checkBox) {
            localStorage.setItem('loginUser', JSON.stringify(newUser));
        } else {
            sessionStorage.setItem('loginUser', JSON.stringify(newUser));
        }
        winSound.play();
        return newUser;

    } catch (err) {
        console.log("Грешка при логин:", err.message);
        const errorCode = err.code;
        const messages = {
            "auth/invalid-credential": "Invalid email or password",
            "auth/user-not-found": "No account found with this email.",
            "auth/wrong-password": "Incorrect password. Try again!",
            "auth/too-many-requests": "Too many failed attempts. Please try again later.",
        };
        const result = messages[errorCode];
        if (result) alert(result);
        errorAudio.play()
    }
};

export const signInWithGoogle = async (apartmentNumber = null, remember = false) => {
    try {
        const credential = await signInWithPopup(auth, googleProvider);
        const user = credential.user;
        const number = await completeGoogleAccountSignIn({
            user,
            isNewUser: getAdditionalUserInfo(credential)?.isNewUser === true,
            apartmentNumber,
        }, {
            currentUid: () => auth.currentUser?.uid,
            getNumbers: async () => (await get(ref(realtimeDB, 'numbers'))).val(),
            deleteUser,
            signOut: () => signOut(auth),
            apartmentExists: async number => (await getDoc(doc(db, 'Apartments', `apart${number}`))).exists(),
            settingsExist: async () => (await getDoc(doc(db, 'DataTax', 'settings'))).exists(),
            claimApartment: async (number, uid) => {
                const result = await runTransaction(ref(realtimeDB, `numbers/${number}`), current =>
                    current === null ? { value: uid } : undefined
                );
                return result.committed;
            },
        });

        const settings = await getTaxData();
        if (!settings?.cashier || !settings?.houseMenager) {
            throw new Error("Акаунтът е свързан с апартамент, но настройките на профила не се заредиха. Опитай отново.");
        }
        const profile = {
            user: number,
            cashier: compareIsCashier(number, settings.cashier.apartment),
            housMenager: compareIsCashier(number, settings.houseMenager.apartment),
            uid: user.uid,
        };
        (remember ? localStorage : sessionStorage).setItem('loginUser', JSON.stringify(profile));
        return profile;
    } catch (error) {
        if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') return;
        console.error("Грешка при вход с Google:", error);
        alert(error.message || "Входът с Google не беше успешен.");
    }
};

export const exit = async () => {
    await signOut(auth);
    sessionStorage.removeItem('loginUser')
    localStorage.removeItem('loginUser')
}



//Регистрация2
const registerUser = async (email, password) => {

    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        return userCredential.user;

    } catch (error) {
        if (error.code === "auth/email-already-in-use") {
            alert("❌ Вече съществува регистрация с този имейл!");
            return false;
        }

        if (error.code === "auth/invalid-email") {
            alert("⚠️ Имейл адресът не е валиден!");
            return false;
        }

        if (error.code === "auth/weak-password") {
            alert("⚠️ Паролата трябва да е поне 6 символа!");
            return false;
        }

        console.error("❌ Грешка при регистрация:", error.message);
        alert("⚠️ Възникна неочаквана грешка при регистрация!");
        return false;
    }
};



//Регистрация1
export const sumbmit = async (formdata) => {
    const validEmailDomains = ["gmail.com", "abv.bg", "yahoo.com", "outlook.com", "icloud.com", "mail.bg"];
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!regex.test(formdata.mail)) {
        alert("❌ Моля, въведи валиден имейл адрес!");
        return;
    }

    // Проверка за реален домейн
    const domain = formdata.mail.split("@")[1]?.toLowerCase();
    if (!validEmailDomains.includes(domain)) {
        alert("⚠️ Моля, въведи имейл от реален доставчик (gmail, abv, mail.bg, и т.н.)!");
        return;
    }

    if (formdata.password !== formdata.confirmPassword) {
        alert("⚠️ Паролите не съвпадат!");
        return;
    }
    if (!Number.isInteger(formdata.apartment) || formdata.apartment < 1 || formdata.apartment > 24) {
        alert("Избери номер на апартамент от 1 до 24.");
        return;
    }
    let registeredUser = null;
    let apartmentSaved = false;
    let claimAttempted = false;

    try {
        registeredUser = await registerUser(formdata.mail, formdata.password);
        if (!registeredUser) return;

        const isApartmentRegister = await checkApartment(formdata.apartment);
        if (isApartmentRegister) {
            throw new Error(`Апартамент ${formdata.apartment} вече има регистрация.`);
        }

        const data = await getTaxData();
        if (!data) {
            throw new Error("Не успяхме да заредим настройките за регистрацията.");
        }

        const apartment = await getDoc(doc(db, 'Apartments', `apart${formdata.apartment}`));
        if (!apartment.exists()) throw new Error(`Не са намерени данни за апартамент ${formdata.apartment}.`);
        claimAttempted = true;
        const saved = await saveApartment(formdata.apartment, registeredUser.uid);
        if (!saved) {
            claimAttempted = false;
            throw new Error(`Апартамент ${formdata.apartment} вече има регистрация.`);
        }
        apartmentSaved = true;

        const isCashier = data.cashier.apartment == formdata.apartment;
        const isHouseMenager = data.houseMenager.apartment == formdata.apartment;

        return {
            user: formdata.apartment,
            cashier: isCashier,
            housMenager: isHouseMenager,
            uid: registeredUser.uid
        };

    } catch (error) {
        if (registeredUser && !apartmentSaved && !claimAttempted && auth.currentUser?.uid === registeredUser.uid) {
            try {
                await deleteUser(registeredUser);
            } catch (cleanupError) {
                console.error("Неуспешно почистване на новия Auth акаунт:", cleanupError);
                alert("Акаунтът е създаден, но регистрацията на апартамента не завърши. Свържи се с касиера.");
            }
            if (registeredUser && !apartmentSaved && claimAttempted) {
                alert("Не е потвърден записът на апартамента. Не изтривай акаунта автоматично; провери регистрацията и се свържи с касиера.");
                try {
                    await signOut(auth);
                } catch (signOutError) {
                    alert(`Изходът не беше успешен: ${signOutError.message}`);
                }
            }
        }

        console.error("Грешка при регистрация:", error);
        if (error.code === "PERMISSION_DENIED" || error.code === "PERMISSION_DENIED: Permission denied") {
            alert("Нямаш разрешение за регистрация. Провери правилата на Firebase Realtime Database.");
        } else {
            alert(error.message || "Възникна грешка при регистрация.");
        }

    }

};


//взема стойността на таксата
export const getTaxData = async () => {
    try {
        const docRef = doc(db, "DataTax", "settings");
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            return docSnap.data();
        } else {
            console.log("❌ Документът не съществува!");
            return false;
        }
    } catch (err) {
        console.error("Грешка при четене:", err);
    }
};



//проверява дали логнатия потребител е касиер
const compareIsCashier = (loginUser, cashier) => {
    if (Number(loginUser) == Number(cashier)) {
        return true
    } else {
        return false
    }
}



//промяна на данните за цени или управители
export const updateData = async (data) => {
    try {
        const productRef = doc(db, "DataTax", 'settings');
        const { annualIncome: _annualIncome, ...otherSettings } = data;
        await updateDoc(productRef, otherSettings);
    } catch (err) {
        console.error(err);
        throw err;
    }
};




//Добавя нов разход
export const addNewExpense = async (data) => {
    try {
        const expensesRef = collection(db, "Expenses"); // <-- колекция
        await addDoc(expensesRef, data); // <-- нов документ в колекцията
        console.log("Добавено успешно");
        errorAudio.play()
    } catch (err) {
        console.error("Грешка:", err);
    }
};



//Взема всички разходи
export const getAllExpenses = async () => {
    try {
        const expensesRef = collection(db, "Expenses");
        const snapshot = await getDocs(expensesRef);

        const expenses = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        return expenses;
    } catch (err) {
        console.error("Грешка при взимане на разходи:", err);
        return [];
    }
};



//запазва номер на регистриран апартамент
const saveApartment = async (number, userID) => {
    const numberRef = ref(realtimeDB, `numbers/${number}`);
    const result = await runTransaction(numberRef, current =>
        current === null ? { value: userID } : undefined
    );
    return result.committed;
};



//проверява дали има регистриран апартамент
const checkApartment = async (number) => {
    const snapshot = await get(ref(realtimeDB, `numbers/${number}`));
    return snapshot.exists();
};


export const checkForRegister = async (number) => {
    const snapshot = await get(ref(realtimeDB, `numbers/${number}`));
    if (snapshot.exists()) {
        return true
    } else {
        return false
    }
};



//взема номера на апартамент по ИД на логина
export const getApartmentByUserId = async (userId) => {
    try {
        const numbersRef = ref(realtimeDB, "numbers");
        const snapshot = await get(numbersRef);

        if (snapshot.exists()) {
            const data = snapshot.val();

            // Обхождаме всички апартаменти
            for (const [apartment, info] of Object.entries(data)) {
                if (info.value === userId) {
                    return apartment;
                }
            }
            return null;
        } else {
            return null;
        }
    } catch (error) {
        return null;
    }
};

