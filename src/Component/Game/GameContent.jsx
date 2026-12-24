import { Button } from "antd";
import QuizEditor from "@/Component/Game/QuizEditor";
import QuizPlay from "@/Component/Game/QuizPlay";
import styles from "@/Pages/Game/game.module.css";

const GameContent = ({
    contextHolder,
    monthLabel,
    error,
    canManage,
    quiz,
    quizIsCurrent,
    onDeleteQuiz,
    saving,
    questions,
    onUpdateQuestion,
    onUpdateOption,
    onPublishQuiz,
    answers,
    onChangeAnswer,
    onSubmitAnswers,
    hasPaidForCurrentMonth,
    hasSubmitted,
    correctCount,
    discount,
}) => (
    <main className={styles.page}>
        {contextHolder}
        <div className={styles.shell}>
            <header className={styles.header}>
                <span className={styles.eyebrow}>МЕСЕЧНА ИГРА · {monthLabel}</span>
                <h1>Игра на загадки</h1>
                {quiz && quizIsCurrent && (
                    <p>Ако отговориш вярно на всички 4 въпроса, получаваш €1,00 отстъпка от таксата за този месец.</p>
                )}
            </header>

            {error && <p className={styles.error} role="alert">{error}</p>}

            {canManage && quiz && (
                <section className={styles.adminBar}>
                    <div>
                        <strong>{quizIsCurrent ? "Има активен тест" : "Тестът е от предишен месец"}</strong>
                        <p>За да качиш нов тест, първо изтрий текущия.</p>
                    </div>
                    <Button danger onClick={onDeleteQuiz} loading={saving}>
                        Изтрий текущата игра
                    </Button>
                </section>
            )}

            {canManage && !quiz && (
                <QuizEditor
                    questions={questions}
                    onUpdateQuestion={onUpdateQuestion}
                    onUpdateOption={onUpdateOption}
                    onSubmit={onPublishQuiz}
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
                        onChangeAnswer={onChangeAnswer}
                        onSubmit={onSubmitAnswers}
                        saving={saving}
                        hasSubmitted={hasSubmitted}
                        correctCount={correctCount}
                        discount={discount}
                    />
                )
            )}
        </div>
    </main>
);

export default GameContent;
