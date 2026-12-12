import styles from '@/Pages/About/about.module.css'
import Spinner from '@/Helpers/Spinner'
import { deleteOldFiles, deleteOldUrlsFromFirestore, deleteOldExpenses, deleteOldAnnualIncome } from '@/Functions/DeleteOldData';
import { useSuccessModal } from '@/Hooks/ModalHook';


const DeleteData = ({ user, isEditing, isLoading, setIsLoading }) => {
    const { confirmModal, contextHolder, successMessage } = useSuccessModal()

    const handleDeleteOldData = async () => {
        const cutoffYear = new Date().getFullYear() - 2;
        if (!await confirmModal(`Сигурни ли сте, че искате да изтриете старите данни и годишните приходи от ${cutoffYear} г. и по-рано?`)) {
            return;
        }

        setIsLoading(true);
        try {
            await deleteOldFiles();
            await deleteOldUrlsFromFirestore();
            await deleteOldExpenses();
            await deleteOldAnnualIncome(cutoffYear);
            successMessage('Изтриването на стари данни приключи успешно!');
        } catch (error) {
            alert(`Почистването прекъсна и някои данни може вече да са изтрити: ${error.message}`);
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <>
            {contextHolder}
            {user?.cashier && !isEditing && (
                <button
                    className={styles.deleteOldButton}
                    onClick={handleDeleteOldData}
                    disabled={isLoading}
                >
                    {isLoading ? <Spinner /> : `🗑️ Изтрии данни от ${new Date().getFullYear() - 2} г.`}
                </button>
            )}
        </>
    )
}

export default DeleteData
