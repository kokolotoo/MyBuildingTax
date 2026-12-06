import { useState, useEffect } from 'react'
import { useAuthGuard } from '@/Hooks/useAuthGuard' // ⬅️ НОВ ИМПОРТ

import styles from '@/Styles/menagers.module.css'
import Spinner from '@/Helpers/Spinner'
import CorectionMenagers from './CorectionMenagers'


const MenagersPage = () => {

    const { user, dataSettings, setDataSettings, isReady } = useAuthGuard()
    const [currentMenagers, setCurrentMenagers] = useState(null)

    useEffect(() => {
        if (isReady && user && dataSettings && (user.cashier || user.housMenager)) {
            setCurrentMenagers({
                houseMenager: dataSettings.houseMenager,
                cashier: dataSettings.cashier,
            })
        }
    }, [isReady, user, dataSettings])

    if (!isReady || !user || !dataSettings) return <Spinner />

    if (!user.cashier && !user.housMenager) {
        return <p className={styles.accessDenied}>Нямате право на достъп до тази страница.</p>
    }


    return (
        <main className={styles.container}>

            {currentMenagers ? (
                <CorectionMenagers
                    menagers={currentMenagers}
                    dataSettings={dataSettings}
                    setDataSettings={setDataSettings}
                />
            ) : (
                <Spinner />
            )}
        </main>
    )
}

export default MenagersPage
