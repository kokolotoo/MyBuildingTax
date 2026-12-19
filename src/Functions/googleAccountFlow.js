function findApartment(numbers, uid) {
    return Object.entries(numbers || {}).find(([, registration]) => registration?.value === uid);
}

export async function completeGoogleAccountSignIn({ user, isNewUser, apartmentNumber }, services) {
    let safeToDelete = false;
    try {
        const numbers = await services.getNumbers();
        const existing = findApartment(numbers, user.uid);
        if (existing) return existing[0];

        safeToDelete = true;
        if (apartmentNumber === null) {
            throw new Error("Този Google акаунт няма регистрация. Избери „Регистрация“ и апартамент.");
        }
        if (!isNewUser) {
            throw new Error("Този акаунт вече съществува, но няма свързан апартамент. Свържи се с касиера.");
        }
        if (!Number.isInteger(apartmentNumber) || apartmentNumber < 1 || apartmentNumber > 24) {
            throw new Error("Избери номер на апартамент от 1 до 24.");
        }
        if (numbers?.[apartmentNumber] != null) {
            throw new Error(`Апартамент ${apartmentNumber} вече има регистрация.`);
        }
        const [apartmentExists, settingsExist] = await Promise.all([
            services.apartmentExists(apartmentNumber),
            services.settingsExist(),
        ]);
        if (!apartmentExists) throw new Error(`Не са намерени данни за апартамент ${apartmentNumber}.`);
        if (!settingsExist) throw new Error("Не са намерени настройките за регистрация.");

        safeToDelete = false;
        const committed = await services.claimApartment(apartmentNumber, user.uid);
        if (!committed) {
            safeToDelete = true;
            throw new Error(`Апартамент ${apartmentNumber} вече има регистрация.`);
        }
        return String(apartmentNumber);
    } catch (error) {
        if (services.currentUid() !== user.uid) {
            throw new Error(`${error.message} Състоянието на акаунта се промени. Свържи се с касиера.`);
        }
        if (isNewUser && safeToDelete) {
            try {
                const numbers = await services.getNumbers();
                if (!findApartment(numbers, user.uid)) {
                    await services.deleteUser(user);
                    throw error;
                }
            } catch (cleanupError) {
                if (cleanupError === error) throw error;
                try {
                    await services.signOut();
                } catch (signOutError) {
                    throw new Error(`${error.message} Неуспешно почистване: ${cleanupError.message}. Изходът също е неуспешен: ${signOutError.message}`);
                }
                throw new Error(`${error.message} Неуспешно почистване на новия акаунт: ${cleanupError.message}. Свържи се с касиера.`);
            }
        }
        try {
            await services.signOut();
        } catch (signOutError) {
            throw new Error(`${error.message} Изходът е неуспешен: ${signOutError.message}`);
        }
        if (isNewUser) {
            throw new Error(`${error.message} Новият акаунт не беше изтрит автоматично. Свържи се с касиера.`);
        }
        throw error;
    }
}
