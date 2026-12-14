import { deleteField, runTransaction } from 'firebase/firestore';
import { db } from '../Config/Firebase_Config';
import { supabase, supabaseUrl } from '../Config/SupaBase_Config';
import { getVacancyFileNames } from './vacancyFileNames';

export async function finishVacancyCleanup(apartmentRef, pending) {
    const names = getVacancyFileNames(pending.urls, pending.apartmentNumber, new URL(supabaseUrl).origin);
    if (names.length) {
        const { data, error } = await supabase.storage.from('signatures').remove(names);
        if (error) throw new Error(`Подписите не бяха изтрити: ${error.message}`);
        if (!Array.isArray(data)) throw new Error('Supabase не потвърди изтриването на подписите.');
        const missing = names.filter(name => !data.some(file => file.name === name));
        for (const name of missing) {
            const check = await fetch(`${supabaseUrl}/storage/v1/object/public/signatures/${encodeURIComponent(name)}?check=${Date.now()}`, {
                method: 'GET', headers: { Range: 'bytes=0-0' }, cache: 'no-store',
            });
            if (check.status === 404) continue;
            if (check.status === 400) {
                const body = await check.json();
                if (String(body.statusCode) === '404') continue;
            }
            throw new Error('Supabase не потвърди изтриването на всички подписи.');
        }
    }
    await runTransaction(db, async transaction => {
        const snapshot = await transaction.get(apartmentRef);
        if (!snapshot.exists()) throw new Error('Апартаментът не съществува.');
        const current = snapshot.data();
        if (!current.vacancyCleanup) return;
        if (current.vacancyCleanup.token !== pending.token || Number(current.people) !== 0) {
            throw new Error('Данните на апартамента са променени. Почистването е спряно.');
        }
        transaction.update(apartmentRef, {
            year: [], game: deleteField(), gameQuizId: deleteField(),
            gameAnswers: deleteField(), gameCorrectCount: deleteField(),
            gameSubmittedAt: deleteField(), occupancyStart: deleteField(),
            avatarColor: 'green',
            vacancyCleanup: deleteField(),
        });
    });
}
