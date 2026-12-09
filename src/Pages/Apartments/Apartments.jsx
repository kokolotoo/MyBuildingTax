import { useState, useEffect } from "react";
import { useAuthGuard } from '@/Hooks/useAuthGuard';
import styles from "./apartment.module.css";
import { getAllApartments, editApartment } from "../../Functions/Apartmets";
import Spinner from "@/Helpers/Spinner";
import { useSuccessModal } from "@/Hooks/ModalHook";
import { checkForRegister } from "@/Functions/FirebaseFunctions";
import Editing from "@/Component/Apartments/Editing";
import ApartmentData from "@/Component/Apartments/ApartmentData";

const Apartments = () => {
    const { user, isReady } = useAuthGuard();
    const [dataApartments, setDataApartments] = useState(null);
    const [editing, setEditing] = useState(null);
    const [ownerValue, setOwnerValue] = useState("");
    const [ownerPhone, setOwnerPhone] = useState("");
    const [peopleValue, setPeopleValue] = useState(0);
    const [pets, setPets] = useState(false);
    const { confirmModal, successMessage, contextHolder } = useSuccessModal();

    const canEdit = user?.cashier || user?.housMenager;

    // Зареждане на апартаментите и проверките за регистрация
    const loadApartmentsData = async () => {
        const apartments = await getAllApartments();

        if (apartments && apartments.length > 0) {
            const apartmentsWithRegStatus = await Promise.all(
                apartments.map(async (apt) => {
                    const isRegistered = await checkForRegister(Number(apt.apartment));
                    return {
                        ...apt,
                        isRegistered: isRegistered
                    };
                })
            );
            setDataApartments(apartmentsWithRegStatus);
        } else {
            setDataApartments([]);
        }
    };

    useEffect(() => {
        if (isReady && user) {
            loadApartmentsData();
        }
    }, [isReady, user]);

    // Функции за редакция
    const startEdit = (apt) => {
        if (!canEdit) return;

        setEditing(apt.id);
        setOwnerValue(apt.owner);
        setPeopleValue(apt.people);
        setOwnerPhone(apt.phone ? apt.phone : ownerPhone);
        setPets(apt.pets);
    };

    const saveEdit = async () => {
        if (!canEdit) return;

        if (String(peopleValue).trim() === '' || !Number.isInteger(Number(peopleValue)) || Number(peopleValue) < 0) {
            alert("Броят на жителите трябва да е цяло неотрицателно число.");
            return;
        }
        const ok = await confirmModal(Number(peopleValue) === 0
            ? "При 0 жители плащанията, подписите и резултатите от играта ще бъдат изтрити. Акаунтът и регистрацията остават. Продължи?"
            : "Потвърдете промените");
        if (!ok) return cancelEdit();

        const newPeopleCount = Number(peopleValue);
        try {
            await editApartment(editing, {
                owner: ownerValue,
                people: newPeopleCount,
                phone: ownerPhone,
                pets: pets
            });
        } catch (error) {
            console.error("Грешка при запис на апартамента:", error);
            alert(error.message || "Промените не бяха записани.");
            return;
        }

        // Презареждаме актуалните данни
        await loadApartmentsData();

        successMessage("Успешно променени данни!");
        cancelEdit();
    };

    const cancelEdit = () => {
        setEditing(null);
        setOwnerValue("");
        setPeopleValue(0);
        setOwnerPhone('');
    };

    if (!isReady || !user || !dataApartments) return <Spinner />;

    return (
        <section className={styles.page}>
            {contextHolder}

            <main className={styles.main_container}>
                <div className={styles.cards_wrapper}>
                    {dataApartments.map((apt) => {
                        const isRegistered = apt.isRegistered;

                        return (
                            <div
                                key={apt.id}
                                className={`${styles.card} ${apt.people === 0 ? styles.free : ""}`}
                            >
                                <p className={styles.numberBox}>№ {apt.apartment}</p>

                                <ApartmentData
                                    editing={editing}
                                    apt={apt}
                                    ownerValue={ownerValue}
                                    setOwnerValue={setOwnerValue}
                                    peopleValue={peopleValue}
                                    setPeopleValue={setPeopleValue}
                                    ownerPhone={ownerPhone}
                                    setOwnerPhone={setOwnerPhone}
                                    isRegistered={isRegistered}
                                    pets={pets}
                                    setPets={setPets}
                                />

                                <Editing
                                    editing={editing}
                                    apt={apt}
                                    saveEdit={saveEdit}
                                    cancelEdit={cancelEdit}
                                    startEdit={startEdit}
                                    canEdit={canEdit}
                                />
                            </div>
                        );
                    })}
                </div>
            </main>
        </section>
    );
};

export default Apartments;