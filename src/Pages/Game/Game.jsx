import { useContext, useEffect, useState } from "react";
import { Button } from "antd";
import DataContext from "@/Context/DataContext";
import Spinner from "@/Helpers/Spinner";
import { getCurrentMonthInfo, isApartmentPaidForMonth } from "@/Helpers/GenerateMonths";
import { useSuccessModal } from "@/Hooks/ModalHook";
import QuizEditor from "@/Component/Game/QuizEditor";
import QuizPlay from "@/Component/Game/QuizPlay";
import {
    deleteCurrentQuizAndResetScores,
    getApartmentGameData,
    getCurrentQuiz,
    publishQuiz,
    submitQuizAnswers,
} from "@/Functions/GameFunctions";
import styles from "./game.module.css";

const createEmptyQuestions = () => Array.from({ length: 4 }, () => ({
    text: "",
    options: ["", "", "", ""],
    correctIndex: 0,
}));

const Game = () => {
    const { user, isReady } = useContext(DataContext);
    const { confirmModal, successMessage, contextHolder } = useSuccessModal();
    const [quiz, setQuiz] = useState(null);
    const [apartment, setApartment] = useState(null);
    const [questions, setQuestions] = useState(createEmptyQuestions);
    const [answers, setAnswers] = useState([null, null, null, null]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const canManage = Boolean(user?.cashier || user?.housMenager);
    const currentMonth = getCurrentMonthInfo();
    const currentMonthKey = currentMonth.monthKey;
    const quizIsCurrent = quiz?.monthKey === currentMonthKey;
    const hasSubmitted = quizIsCurrent && apartment?.gameQuizId === quiz?.quizId;
    const hasPaidForCurrentMonth = isApartmentPaidForMonth(
        apartment,
        currentMonth.year,
        currentMonth.monthIndex
    );

    useEffect(() => {
        if (!isReady || !user) return undefined;

        let isMounted = true;
        setLoading(true);
        setError("");

        Promise.all([
            getCurrentQuiz(),
            getApartmentGameData(user.user),
        ])
            .then(([currentQuiz, apartmentData]) => {
                if (!isMounted) return;
                setQuiz(currentQuiz);
                setApartment(apartmentData);
            })
            .catch((loadError) => {
                if (isMounted) setError(loadError.message || "Неуспешно зареждане на играта.");
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [isReady, user]);

    const updateQuestion = (questionIndex, changes) => {
        setQuestions(current => current.map((question, index) =>
            index === questionIndex ? { ...question, ...changes } : question
        ));
    };

    const updateOption = (questionIndex, optionIndex, value) => {
        setQuestions(current => current.map((question, index) => {
            if (index !== questionIndex) return question;
            const options = question.options.map((option, currentOptionIndex) =>
                currentOptionIndex === optionIndex ? value : option
            );
            return { ...question, options };
        }));
    };

    const updateAnswer = (questionIndex, answerIndex) => {
        setAnswers(current => current.map((answer, index) =>
            index === questionIndex ? answerIndex : answer
        ));
    };

    const handlePublish = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");

        try {
            const publishedQuiz = await publishQuiz(questions);
            setQuiz(publishedQuiz);
            setAnswers([null, null, null, null]);
            successMessage("Новата игра е публикувана.");
        } catch (publishError) {
            setError(publishError.message || "Неуспешно публикуване на играта.");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        const confirmed = await confirmModal(
            "Това ще изтрие текущите въпроси и ще нулира отстъпките за този месец във всички апартаменти. Историята за предишни месеци ще се запази. Продължаваме ли?"
        );
        if (!confirmed) return;

        setSaving(true);
        setError("");
        try {
            const resetMonthKey = await deleteCurrentQuizAndResetScores();
            setQuiz(null);
            setQuestions(createEmptyQuestions());
            setAnswers([null, null, null, null]);
            setApartment(current => ({
                ...current,
                game: resetMonthKey
                    ? { ...(current?.game || {}), [resetMonthKey]: 0 }
                    : current?.game,
                gameQuizId: undefined,
                gameAnswers: undefined,
                gameCorrectCount: undefined,
                gameSubmittedAt: undefined,
            }));
            successMessage("Текущата игра е изтрита и отстъпките за този месец са нулирани.");
        } catch (deleteError) {
            setError(deleteError.message || "Неуспешно изтриване на играта.");
        } finally {
            setSaving(false);
        }
    };

    const handleSubmitAnswers = async (event) => {
        event.preventDefault();
        if (answers.some(answer => answer === null)) {
            setError("Отговори на всичките четири въпроса.");
            return;
        }

        setSaving(true);
        setError("");
        try {
            const result = await submitQuizAnswers(user.user, answers);
            setApartment(current => ({
                ...current,
                game: { ...(current?.game || {}), [result.monthKey]: result.discount },
                gameQuizId: result.quizId,
                gameAnswers: answers,
                gameCorrectCount: result.correctCount,
            }));
        } catch (submitError) {
            setError(submitError.message || "Неуспешно записване на отговорите.");
        } finally {
            setSaving(false);
        }
    };

    if (!isReady || !user || loading) return <Spinner />;

    const currentDiscount = Number(apartment?.game?.[currentMonthKey] || 0);

    return (
        <main className={styles.page}>
            {contextHolder}
            <div className={styles.shell}>
                <header className={styles.header}>
                    <span className={styles.eyebrow}>МЕСЕЧНА ИГРА · {currentMonth.monthLabel}</span>
                    <h1>Игра на загадки</h1>
                    <p>Отговори на четирите въпроса и спечели по €0,50 отстъпка за всеки верен отговор.</p>
                </header>

                {error && <p className={styles.error} role="alert">{error}</p>}

                {canManage && quiz && (
                    <section className={styles.adminBar}>
                        <div>
                            <strong>{quizIsCurrent ? "Има активен тест" : "Тестът е от предишен месец"}</strong>
                            <p>За да качиш нов тест, първо изтрий текущия.</p>
                        </div>
                        <Button danger onClick={handleDelete} loading={saving}>
                            Изтрий текущата игра
                        </Button>
                    </section>
                )}

                {canManage && !quiz && (
                    <QuizEditor
                        questions={questions}
                        onUpdateQuestion={updateQuestion}
                        onUpdateOption={updateOption}
                        onSubmit={handlePublish}
                        saving={saving}
                    />
                )}

                {!quiz && !canManage && (
                    <section className={styles.emptyState}>
                        <span className={styles.emptyIcon} aria-hidden="true">?</span>
                        <h2>Все още няма игра за този месец</h2>
                        <p>Провери отново, когато бъдат публикувани новите въпроси.</p>
                    </section>
                )}

                {quiz && !quizIsCurrent && !canManage && (
                    <section className={styles.emptyState}>
                        <h2>Новите въпроси още не са публикувани</h2>
                        <p>Текущите въпроси са за предишен месец.</p>
                    </section>
                )}

                {quizIsCurrent && (
                    hasPaidForCurrentMonth && !hasSubmitted ? (
                        <section className={styles.emptyState}>
                            <h2>Таксата за този месец вече е отчетена</h2>
                            <p>За да не се променя вече записаното плащане, този месец не може да се участва в играта.</p>
                        </section>
                    ) : (
                        <QuizPlay
                            quiz={quiz}
                            answers={answers}
                            onChangeAnswer={updateAnswer}
                            onSubmit={handleSubmitAnswers}
                            saving={saving}
                            hasSubmitted={hasSubmitted}
                            correctCount={apartment.gameCorrectCount}
                            discount={currentDiscount}
                        />
                    )
                )}
            </div>
        </main>
    );
};

export default Game;
