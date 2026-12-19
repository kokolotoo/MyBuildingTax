// DataContext.jsx
import { createContext, useState, useEffect, useRef, useCallback } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../Config/Firebase_Config";
import { getTaxData, getApartmentByUserId } from "../Functions/FirebaseFunctions";
import Spinner from "../Helpers/Spinner";

const DataContext = createContext({});

export const DataProvider = ({ children }) => {
    const [login, setLogin] = useState(false);
    const [user, setUserState] = useState(null);
    const userRef = useRef(null);
    const setUser = useCallback((value) => {
        userRef.current = value;
        setUserState(value);
    }, []);
    const [dataSettings, setDataSettings] = useState(null);
    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        let generation = 0;
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            const currentGeneration = ++generation;
            if (!firebaseUser) {
                sessionStorage.removeItem("loginUser");
                localStorage.removeItem("loginUser");
                setUser(null);
                setLogin(false);
                setDataSettings({});
                setIsReady(true);
                return;
            }

            try {
                const [apartment, settings] = await Promise.all([
                    getApartmentByUserId(firebaseUser.uid),
                    getTaxData(),
                ]);

                if (currentGeneration !== generation) return;
                if (!apartment || !settings) {
                    if (userRef.current?.uid !== firebaseUser.uid) {
                        setUser(null);
                        setLogin(false);
                    }
                    setDataSettings(settings || {});
                    setIsReady(true);
                    return;
                }

                const currentUser = {
                    user: apartment,
                    cashier: Number(apartment) === Number(settings.cashier.apartment),
                    housMenager: Number(apartment) === Number(settings.houseMenager.apartment),
                    uid: firebaseUser.uid,
                };

                setUser(currentUser);
                setLogin(true);
                setDataSettings(settings);
            } catch (err) {
                if (currentGeneration !== generation) return;
                console.error("Грешка при инициализация на потребителя:", err);
                setUser(null);
                setLogin(false);
                setDataSettings({});
            } finally {
                if (currentGeneration === generation) setIsReady(true);
            }
        });

        return () => {
            generation++;
            unsubscribe();
        };
    }, [setUser]);

 
    if (!isReady) {
        return <Spinner />;
    }

    return (
        <DataContext.Provider value={{
            login, setLogin, user, setUser, dataSettings, setDataSettings, isReady
        }}>
            {children}
        </DataContext.Provider>
    );
};

export default DataContext;