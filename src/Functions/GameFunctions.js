import {
    collection,
    deleteField,
    doc,
    getDoc,
    getDocs,
    runTransaction,
    serverTimestamp,
    updateDoc,
    writeBatch,
} from "firebase/firestore";
import { db } from "../Config/Firebase_Config";
import {
    getCurrentMonthKey,
    getMonthKey,
    isApartmentPaidForMonth,
} from "../Helpers/GenerateMonths";

const QUIZ_DOCUMENT = doc(db, "Quiz", "current");

export const getGameDiscount = (apartment, year, monthIndex) => {
    const discount = Number(apartment?.game?.[getMonthKey(year, monthIndex)]);
    return Number.isFinite(discount) && discount > 0 ? Math.min(discount, 2) : 0;
};

const validateQuestions = (questions) => {
    if (!Array.isArray(questions) || questions.length !== 4) {
        throw new Error("Тестът трябва да съдържа точно 4 въпроса.");
    }

    questions.forEach((question, index) => {
        if (
            typeof question.text !== "string" ||
            !question.text.trim() ||
            !Array.isArray(question.options) ||
            question.options.length !== 4 ||
            question.options.some(option => typeof option !== "string" || !option.trim()) ||
            !Number.isInteger(Number(question.correctIndex)) ||
            Number(question.correctIndex) < 0 ||
            Number(question.correctIndex) > 3
        ) {
            throw new Error(`Провери въпрос ${index + 1}: въпросът и четирите отговора са задължителни.`);
        }
    });
};

export const getCurrentQuiz = async () => {
    const snapshot = await getDoc(QUIZ_DOCUMENT);
    return snapshot.exists() ? snapshot.data() : null;
};

export const getApartmentGameData = async (apartmentNumber) => {
    const apartmentRef = doc(db, "Apartments", `apart${apartmentNumber}`);
    const snapshot = await getDoc(apartmentRef);

    if (!snapshot.exists()) {
        throw new Error(`Не е намерен документът за апартамент ${apartmentNumber}.`);
    }

    return snapshot.data();
};

export const publishQuiz = async (questions) => {
    validateQuestions(questions);

    const monthKey = getCurrentMonthKey();
    const quizId = `${monthKey}-${Date.now()}`;
    const cleanQuestions = questions.map(question => ({
        text: question.text.trim(),
        options: question.options.map(option => option.trim()),
        correctIndex: Number(question.correctIndex),
    }));

    await runTransaction(db, async (transaction) => {
        const currentQuiz = await transaction.get(QUIZ_DOCUMENT);
        if (currentQuiz.exists()) {
            throw new Error("Вече има активни въпроси. Изтрий първо текущата игра.");
        }

        transaction.set(QUIZ_DOCUMENT, {
            quizId,
            monthKey,
            questions: cleanQuestions,
            createdAt: serverTimestamp(),
        });
    });

    return { quizId, monthKey, questions: cleanQuestions };
};

export const submitQuizAnswers = async (apartmentNumber, answers) => {
    if (!Array.isArray(answers) || answers.length !== 4 || answers.some(answer => !Number.isInteger(answer))) {
        throw new Error("Избери отговор на всеки въпрос.");
    }

    const apartmentRef = doc(db, "Apartments", `apart${apartmentNumber}`);
    let result;

    await runTransaction(db, async (transaction) => {
        const [quizSnapshot, apartmentSnapshot] = await Promise.all([
            transaction.get(QUIZ_DOCUMENT),
            transaction.get(apartmentRef),
        ]);

        if (!quizSnapshot.exists()) {
            throw new Error("В момента няма активна игра.");
        }

        if (!apartmentSnapshot.exists()) {
            throw new Error(`Не е намерен документът за апартамент ${apartmentNumber}.`);
        }

        const quiz = quizSnapshot.data();
        if (quiz.monthKey !== getCurrentMonthKey()) {
            throw new Error("Този тест не е за текущия месец.");
        }

        if (answers.some((answer, index) => answer < 0 || answer > 3 || index >= quiz.questions.length)) {
            throw new Error("Избран е невалиден отговор.");
        }

        const apartment = apartmentSnapshot.data();
        if (Number(apartment.people) <= 0 || apartment.vacancyCleanup) {
            throw new Error("Апартаментът е свободен или се почиства и не може да участва в играта.");
        }
        if (apartment.gameQuizId === quiz.quizId) {
            throw new Error("Вече си отговорил на този тест.");
        }

        const correctCount = quiz.questions.reduce(
            (total, question, index) => total + (answers[index] === question.correctIndex ? 1 : 0),
            0
        );
        const discount = correctCount * 0.5;

        transaction.update(apartmentRef, {
            game: { ...(apartment.game || {}), [quiz.monthKey]: discount },
            gameQuizId: quiz.quizId,
            gameAnswers: answers,
            gameCorrectCount: correctCount,
            gameSubmittedAt: new Date().toISOString(),
        });

        result = { quizId: quiz.quizId, monthKey: quiz.monthKey, correctCount, discount };
    });

    return result;
};

export const deleteGameResultFor = async (apartmentNumber) => {
    const apartmentRef = doc(db, "Apartments", `apart${apartmentNumber}`);
    const snapshot = await getDoc(apartmentRef);
    if (!snapshot.exists()) {
        throw new Error(`Не е намерен документът за апартамент ${apartmentNumber}.`);
    }

    const apartment = snapshot.data();
    const now = new Date();
    const monthKey = getCurrentMonthKey(now);
    const alreadyPaid = isApartmentPaidForMonth(apartment, now.getFullYear(), now.getMonth());

    if (alreadyPaid) {
        throw new Error("Нулирането е спряно: плащането за този месец вече е записано.");
    }

    const remainingGameResults = { ...(apartment.game || {}) };
    delete remainingGameResults[monthKey];

    await updateDoc(apartmentRef, {
        game: Object.keys(remainingGameResults).length ? remainingGameResults : deleteField(),
        gameQuizId: deleteField(),
        gameAnswers: deleteField(),
        gameCorrectCount: deleteField(),
        gameSubmittedAt: deleteField(),
    });
};

export const deleteCurrentQuizAndResetScores = async () => {
    const quizSnapshot = await getDoc(QUIZ_DOCUMENT);
    if (!quizSnapshot.exists()) {
        throw new Error("Няма текущи въпроси за изтриване.");
    }

    const quiz = quizSnapshot.data();
    const currentMonthKey = getCurrentMonthKey();
    const resetMonthKey = quiz.monthKey === currentMonthKey ? currentMonthKey : null;
    const apartmentsSnapshot = await getDocs(collection(db, "Apartments"));
    const batch = writeBatch(db);

    batch.delete(QUIZ_DOCUMENT);

    apartmentsSnapshot.docs.forEach((apartmentSnapshot) => {
        const apartment = apartmentSnapshot.data();
        const update = {
            gameQuizId: deleteField(),
            gameAnswers: deleteField(),
            gameCorrectCount: deleteField(),
            gameSubmittedAt: deleteField(),
        };
        if (resetMonthKey) {
            update.game = { ...(apartment.game || {}), [resetMonthKey]: 0 };
        }
        batch.update(apartmentSnapshot.ref, update);
    });

    await batch.commit();
    return resetMonthKey;
};




//One-time test reset: uncomment, open /game, then comment this block again.
/*
            if (import.meta.env.DEV) {
                deleteGameResultFor(9)
                    .then(() => console.info("Game result reset for apartment 9"))
                    .catch(error => console.error("Game test reset failed:", error));
            }


*/





//One-time full game cleanup: uncomment this block, open /game, then comment it again.
/*
const deleteAllGameDataFromApartments = async () => {
    const apartmentsSnapshot = await getDocs(collection(db, "Apartments"));
    const apartmentsWithGameData = apartmentsSnapshot.docs.filter((apartmentSnapshot) => {
        const apartment = apartmentSnapshot.data();
        return [
            "game",
            "gameQuizId",
            "gameAnswers",
            "gameCorrectCount",
            "gameSubmittedAt",
        ].some(field => Object.prototype.hasOwnProperty.call(apartment, field));
    });

    for (let index = 0; index < apartmentsWithGameData.length; index += 500) {
        const batch = writeBatch(db);
        apartmentsWithGameData.slice(index, index + 500).forEach((apartmentSnapshot) => {
            batch.update(apartmentSnapshot.ref, {
                game: deleteField(),
                gameQuizId: deleteField(),
                gameAnswers: deleteField(),
                gameCorrectCount: deleteField(),
                gameSubmittedAt: deleteField(),
            });
        });
        await batch.commit();
    }

    return apartmentsWithGameData.length;
};


            if (import.meta.env.DEV) {
                deleteAllGameDataFromApartments()
                    .then(count => console.info(`Game data removed from ${count} apartment(s).`))
                    .catch(error => console.error("Full game data cleanup failed:", error));
            }
*/
