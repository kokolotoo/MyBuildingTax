import { useCallback, useContext } from "react";
import DataContext from "../Context/DataContext";

export const useCalculateMonthTax = () => {

    const { dataSettings } = useContext(DataContext);

    const monthTax = useCallback((apartment, people, pets) => {
        const lowTax = dataSettings?.lowTax ?? 3.5;
        const highTax = dataSettings?.hightTax ?? 7.5;
        const petTax = dataSettings?.petTax ?? 5;

        const taxPerPerson = apartment <= 6 ? lowTax : highTax;
        const result = (taxPerPerson * people) + (pets ? Number(petTax) : 0);

        return result;
    }, [dataSettings]);

    return { monthTax };
};
