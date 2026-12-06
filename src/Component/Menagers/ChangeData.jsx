import { useState, useContext, useEffect } from 'react'
import styles from '@/Styles/menagers.module.css'
import { Input } from 'antd';
import { updateData } from '@/Functions/FirebaseFunctions';
import DataTable from './Table/DataTable';
import { useSuccessModal } from '@/Hooks/ModalHook';

const ChangeData = ({ menager, person, dataSettings }) => {
    const [changeMenager, setChangeMenager] = useState(false)
    const [currPerson, setCurrPerson] = useState(menager)
    const { successMessage, contextHolder, confirmModal, alertMessage } = useSuccessModal()

    const abort = () => {
        setCurrPerson(menager)
        setChangeMenager(false)
    }

    useEffect(() => {
        setCurrPerson(menager);
    }, [menager]);

    const saveChange = async () => {
        if (!changeMenager) {
            setChangeMenager(true);
            return;
        }

        const confirm = await confirmModal("Потвърдете промените");

        if (confirm) {
            const newData = {
                ...dataSettings,
                [person]: currPerson
            };
            try {
                await updateData(newData);
                successMessage("Успешно променени данни!");
            } catch (error) {
                console.error("Грешка при запазване на управител:", error);
                alertMessage("Промяната не беше запазена. Опитайте отново.");
                return;
            }
        } else {
            setCurrPerson(menager);
        }

        setChangeMenager(false);
    };

    return (
        <div className={styles.data_card}>
            {contextHolder}
            <table>
                <thead>
                    <tr>
                        <th>{person == 'cashier' ? 'Касиер' : 'Управител'}</th>
                        <th>Телефон</th>
                        <th>Апартамент</th>
                    </tr>
                </thead>

                <DataTable
                    currPerson={currPerson}
                    setCurrPerson={setCurrPerson}
                    changeMenager={changeMenager}
                />

            </table>
            <div className={styles.buttons}>
                <button
                    type='button'
                    className={changeMenager ? styles.save_change_menager_but : styles.change_menager_but}
                    onClick={saveChange}
                >{changeMenager ? '💾 Запази' : '✏️ Промени'}
                </button>
                {changeMenager && <button
                    type='button'
                    className={styles.reject_but}
                    onClick={abort}
                >❌ Откажи</button>}
            </div>

        </div>
    )
}

export default ChangeData
