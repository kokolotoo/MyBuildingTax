import React from 'react'
import styles from '@/Pages/Mont Tax/monthTax.module.css'
import { MONTHS_BG } from '@/Helpers/GenerateMonths'
import { getGameDiscount } from '@/Functions/GameFunctions'

const CurrentMonth = ({
    selectedMonth, signatureFor, setSelectedMonth,
    apartments, monthTax, hasPayment, setSignatureFor, user, selectedYear
}) => {



    return (
        <>
            {selectedMonth && !signatureFor && (
                <section className={styles.monthDetails}>
                    <button
                        className={styles.backBtn}
                        onClick={() => setSelectedMonth(null)}
                    >
                        ← Назад
                    </button>

                    <h2 className={styles.selectedMonth}>{selectedMonth} – Детайли</h2>

                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>№</th>
                                <th>Титуляр</th>
                                <th>Такса</th>
                                <th className={styles.statusColumn}>Статус</th>
                                <th>Плати</th>
                            </tr>
                        </thead>

                        <tbody>
                            {apartments.map(apt => {
                                const paid = hasPayment(apt, selectedMonth);
                                const baseTax = monthTax(apt.apartment, apt.people, apt.pets);
                                const monthIndex = MONTHS_BG.indexOf(selectedMonth);
                                const discount = getGameDiscount(apt, selectedYear, monthIndex);
                                const tax = Math.max(0, Number((baseTax - discount).toFixed(2)));
                                return (
                                    <tr key={apt.id}>
                                        <td>{apt.apartment}</td>
                                        <td>{apt.owner}</td>
                                        <td>
                                            <span className={styles.taxAmount}>
                                                € {tax.toFixed(2).replace(".", " .")}
                                            </span>
                                            {discount > 0 && (
                                                <small className={styles.gameDiscount}>
                                                    −€{discount.toFixed(2).replace(".", " . ")} игра
                                                </small>
                                            )}
                                        </td>
                                        <td className={styles.statusColumn}>
                                            {paid ? (
                                                <span className={styles.paid}>✔ </span>
                                            ) : (
                                                <span className={styles.unpaid}>❌</span>
                                            )}
                                        </td>

                                        <td>
                                            {user?.cashier && (apt.people > 0 && !paid) ? (
                                                <button
                                                    className={styles.payBtn}
                                                    onClick={() =>
                                                        setSignatureFor({
                                                            month: selectedMonth,
                                                            apartment: apt.apartment,
                                                            id: apt.id,
                                                            money: tax
                                                        })
                                                    }
                                                >
                                                    Плати
                                                </button>
                                            ) : (
                                                <span className={styles.noPayment}>—</span> // или просто оставяш празно
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </section>
            )}
        </>
    )
}

export default CurrentMonth
