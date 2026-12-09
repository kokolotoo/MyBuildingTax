import React from 'react'
import styles from '@/Pages/Mont Tax/monthTax.module.css'
import PrintExpenses from './PrintExpenses'
import { MONTHS_BG } from '@/Helpers/GenerateMonths'
import { getGameDiscount } from '@/Functions/GameFunctions'
import { isApartmentChargeable } from '@/Helpers/occupancy'

const CurrentMonth = ({
    selectedMonth, signatureFor, setSelectedMonth,
    apartments, monthTax, hasPayment, setSignatureFor, user, selectedYear
}) => {
    const printRowHeight = Math.max(12, Math.floor(660 / Math.max(apartments.length, 1)));

    return (
        <>
            {selectedMonth && !signatureFor && (
                <section className={styles.monthDetails}>
                    <div className={styles.monthActions}>
                        <button
                            className={styles.backBtn}
                            onClick={() => setSelectedMonth(null)}
                        >
                            ← Назад
                        </button>
                        <button
                            type="button"
                            className={styles.printBtn}
                            onClick={() => window.print()}
                        >
                            Принтирай отчета
                        </button>
                    </div>

                    <h2 className={styles.selectedMonth}>{selectedMonth} – {selectedYear} – Отчет</h2>

                    <table
                        className={styles.table}
                        style={{ '--print-row-height': `${printRowHeight}pt` }}
                    >
                        <thead>
                            <tr>
                                <th>№</th>
                                <th>Титуляр</th>
                                <th>Такса</th>
                                <th className={styles.statusColumn}>Статус</th>
                                <th className={styles.printHidden}>Плати</th>
                                <th className={styles.printOnly}>Подпис на платеца</th>
                            </tr>
                        </thead>

                        <tbody>
                            {apartments.map(apt => {
                                const paid = hasPayment(apt, selectedMonth);
                                const monthIndex = MONTHS_BG.indexOf(selectedMonth);
                                const chargeable = isApartmentChargeable(apt, selectedYear, monthIndex);
                                const baseTax = chargeable ? monthTax(apt.apartment, apt.people, apt.pets) : 0;
                                const discount = chargeable ? getGameDiscount(apt, selectedYear, monthIndex) : 0;
                                const tax = Math.max(0, Number((baseTax - discount).toFixed(2)));
                                const signatureMark = paid || !chargeable || (!apt.owner?.trim() && tax === 0);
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
                                            ) : chargeable ? (
                                                <span className={styles.unpaid}>❌</span>
                                            ) : null}
                                        </td>

                                        <td className={styles.printHidden}>
                                            {user?.cashier && (chargeable && !paid) ? (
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
                                        <td className={styles.printOnly}>
                                            {signatureMark && (
                                                <span className={styles.signatureMark}>------</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    <PrintExpenses />
                </section>
            )}
        </>
    )
}

export default CurrentMonth
