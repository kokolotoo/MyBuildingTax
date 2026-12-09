import React, { useRef, useState } from "react";
import SignatureCanvas from "react-signature-canvas";
import style from './canvas.module.css';
import { uploadImg, supabase } from "../Config/SupaBase_Config";
import { base64ToFile } from "../Functions/BaseToFile64";
import { updateData } from "../Functions/FirebaseFunctions";
import { addApartmentPicUrl } from "../Functions/Apartmets";
import Spinner from '../Helpers/Spinner'
import { getSingleApartment } from "../Functions/Apartmets";
import { MONTHS_BG } from "../Helpers/GenerateMonths";
import { isApartmentChargeable } from "../Helpers/occupancy";


const SignaturePad = ({
    apartNumber, monthName, year,
    onClose, apartmentId, money,
    dataSettings, setDataSettings, user,
    onSuccess
}) => {
    const winSound = new Audio('/deleteOldFile.mp3')
    const sigCanvas = useRef(null);
    const [isSigned, setIsSigned] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const handleEnd = () => {
        setIsSigned(true);
    };

    const clear = () => {
        sigCanvas.current.clear();
        setIsSigned(false);
    };

    const save = async (isFree) => {
        if (!user?.cashier) {
            alert("Нямате права да регистрирате плащане.");
            return;
        }

        if (!isSigned) {
            alert("Моля, направете подпис преди да запазите.");
            return;
        }

        setIsLoading(true);

        try {
            const apartment = await getSingleApartment(apartNumber);
            if (!apartment) throw new Error("Данните за апартамента не са налични.");
            if (!isApartmentChargeable(apartment, year, MONTHS_BG.indexOf(monthName))) {
                throw new Error("За този месец няма начислена такса за апартамента.");
            }
            const dataURL = sigCanvas.current.getCanvas().toDataURL("image/png");

            const fileName = `${year}_${monthName}_${apartNumber}_${Date.now()}_${Math.random().toString(36).slice(2)}.png`;

            const file = base64ToFile(dataURL, fileName);

            const uploadedUrl = await uploadImg(file, fileName);
            if (!uploadedUrl) throw new Error("Подписът не беше качен.");
            try {
                await addApartmentPicUrl(apartmentId, uploadedUrl, year, monthName, apartment.vacancyVersion ?? null);
            } catch (error) {
                const { error: cleanupError } = await supabase.storage.from('signatures').remove([fileName]);
                if (cleanupError) {
                    throw new Error(`${error.message} Каченият подпис не беше изтрит: ${cleanupError.message}`);
                }
                throw error;
            }

            const curMoney = isFree ? Number(dataSettings.money) : Number(dataSettings.money) + Number(money);


            const newData = {
                ...dataSettings, money: curMoney
            }

            await updateData(newData);

            if (typeof setDataSettings === 'function') {
                setDataSettings(newData);
            }

            if (onSuccess) onSuccess();

            onClose();
            winSound.play();
        } catch (error) {
            console.error("Грешка при запазване на подписа:", error);
            alert(error.message || "Възникна грешка при запазване. Моля, опитайте отново.");

        } finally {
            setIsLoading(false);
        }
    };



    return (
        <div className={style.signature_container}>


            <div className={style.canvas_wrapper}>
                <SignatureCanvas
                    ref={sigCanvas}
                    penColor="red"
                    onEnd={handleEnd}
                    canvasProps={{
                        className: `${style.signature_canvas}`,
                    }}
                />

                {isLoading && (
                    <div className={style.spinner_overlay}>
                        <Spinner />
                    </div>
                )}
            </div>

            <div className={style.buttons}>
                <button onClick={clear} className={style.clearBtn} disabled={isLoading}>Изчисти</button>
                <button className={style.rejectBtn} onClick={onClose} disabled={isLoading}>Отказ</button>
                <button onClick={() => save(false)} className={style.payBtn} disabled={isLoading || !isSigned}>Плати</button>
                <button onClick={() => save(true)} className={style.freeBtn} disabled={isLoading || !isSigned}>Free</button>
            </div>
        </div>
    );
};

export default SignaturePad;

