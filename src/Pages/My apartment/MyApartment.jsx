import styles from './myApartment.module.css'
import { useState, useEffect } from 'react'
import { useAuthGuard } from '@/Hooks/useAuthGuard';
import { MONTHS_BG } from '@/Helpers/GenerateMonths'
import { getSingleApartment } from '@/Functions/Apartmets'
import Spinner from '../../Helpers/Spinner'
import { useCalculateMonthTax } from '@/Hooks/CalculateMothTax'
import SelectYear from '@/Component/Month check/SelectYear'
import { getGameDiscount } from '@/Functions/GameFunctions'
import { isApartmentChargeable } from '@/Helpers/occupancy'

const MyApartment = () => {

  const { user, isReady, dataSettings } = useAuthGuard();
  const [dataApartment, setDataApartment] = useState(null);
  const [taxPerMonth, setTaxPerMonth] = useState(null);
  const [gameDiscount, setGameDiscount] = useState(0);
  const { monthTax } = useCalculateMonthTax();
  const currentYear = new Date().getFullYear();
  const [choiceYear, setChoiceYear] = useState(currentYear);


  useEffect(() => {

    if (isReady && user && dataSettings) {

      const getData = async () => {

        const data = await getSingleApartment(user.user);

        const baseTax = monthTax(data?.apartment, data?.people, data?.pets);
        const now = new Date();
        const discount = getGameDiscount(data, now.getFullYear(), now.getMonth());
        const totalTax = Math.max(0, Number((baseTax - discount).toFixed(2)));

        setDataApartment(data);
        setTaxPerMonth(totalTax);
        setGameDiscount(discount);
      }

      getData();
      
      
    }
  }, [isReady, user, dataSettings, monthTax]);

  if (!isReady || !user || !dataApartment) return <Spinner />;


  const renderMonthPayment = (month) => {

    const records = dataApartment?.year;
    const paymentUrl = Array.isArray(records) && records.find(url =>
      typeof url === 'string' &&
      url.includes(`${choiceYear}_${month}_${dataApartment.apartment}`)
    )

    if (paymentUrl) {
      return <a href={paymentUrl} target="_blank" rel="noreferrer" className={styles.paid}>✔ Платено</a>
    } else if (!isApartmentChargeable(dataApartment, choiceYear, MONTHS_BG.indexOf(month))) {
      return <span>Без начислена такса</span>
    } else if (!Array.isArray(records)) {
      return <span className={styles.unpaid}>❌ Грешка: Няма данни за плащания</span>
    } else {
      return <span className={styles.unpaid}>❌ Неплатено</span>
    }
  }


  return (
    <section className={styles.apartment_data}>

      <section className={styles.bg_box}>
        <div>
          <h2>Данни за апартамент: {dataApartment.apartment}</h2>
          <p>Титуляр : <span>{dataApartment.owner}</span></p>
          <p>Телефон : <span>{dataApartment.phone ? dataApartment.phone : 'Няма  номер'}</span></p>
          <p>Таксувани жители: <span>{dataApartment.people}</span></p>
          <p>Такса за текущия месец: <span> € {taxPerMonth?.toFixed(2)}</span></p>
          {gameDiscount > 0 && (
            <p>Отстъпка от играта: <span>− € {gameDiscount.toFixed(2)}</span></p>
          )}
          <p>Такса домашен любимец : <b>{dataApartment.pets ? "✔" : "❌"}</b> </p>
         
        </div>
      </section>

      <SelectYear setChoisentYear={setChoiceYear} currentYear={currentYear} />

      <h3>Плащания за {choiceYear}</h3>

      <div className={styles.monthList}>
        {MONTHS_BG.map(month => (
          <div key={month} className={styles.monthRow}>
            <span className={styles.monthName}>{month}</span>
            <span className={styles.monthStatus}>{renderMonthPayment(month)}</span>
          </div>
        ))}
      </div>

     
    </section>
  );
}

export default MyApartment
