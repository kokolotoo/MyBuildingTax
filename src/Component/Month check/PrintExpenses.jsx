import React from 'react'
import styles from '@/Pages/Mont Tax/monthTax.module.css'

const PrintExpenses = () => (
    <div className={styles.printExpenses}>
        <div className={styles.expenseTopRow}>
            <div>
                Асансьор ток: <span className={styles.amountLine} /> €
            </div>
            <div>
                Чистач: <span className={styles.expenseAmount}>35 €</span> Подпис:{' '}
                <span className={styles.signatureLine} />
            </div>
        </div>
        <div className={styles.expenseRow}>
            Стълбище ток: <span className={styles.amountLine} /> €
        </div>
        <div className={styles.otherExpensesTitle}>Други:</div>
        <div className={styles.otherExpenses}>
            <div>
                1: Асансьор (поддръжка):{' '}
                <span className={styles.expenseAmount}>45 €</span>
            </div>
            <div>3: <span className={styles.otherExpenseLine} /></div>
            <div>
                2: Заплата на касиер:{' '}
                <span className={styles.expenseAmount}>25 €</span>
            </div>
            <div>4: <span className={styles.otherExpenseLine} /></div>
        </div>
    </div>
)

export default PrintExpenses
