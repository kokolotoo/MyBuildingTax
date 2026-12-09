import { Button, Radio } from "antd";
import styles from "@/Pages/Game/game.module.css";

const QuizPlay = ({
    quiz,
    answers,
    onChangeAnswer,
    onSubmit,
    saving,
    hasSubmitted,
    correctCount,
    discount,
}) => (
    <section className={styles.quizCard}>
        {hasSubmitted ? (
            <div className={styles.result}>
                <span className={styles.resultIcon} aria-hidden="true">
                    {!Number.isInteger(correctCount) || correctCount === quiz.questions.length ? "✓" : "!"}
                </span>
                <h2>
                    {!Number.isInteger(correctCount)
                        ? "Вече отговори на този тест"
                        : correctCount === quiz.questions.length
                            ? "Поздравления! Всички отговори са верни!"
                            : "Има грешен отговор. Успех следващия месец!"}
                </h2>
                <p>Верни отговори: <strong>{Number.isInteger(correctCount) ? `${correctCount} от 4` : "няма данни"}</strong></p>
                <p>Спечелена отстъпка: <strong>€{discount.toFixed(2)}</strong></p>
            </div>
        ) : (
            <form onSubmit={onSubmit}>
                <div className={styles.sectionHeading}>
                    <h2>Твоите въпроси</h2>
                    <p>Избери по един отговор за всеки въпрос. Имаш един опит за този тест.</p>
                </div>

                <div className={styles.playQuestions}>
                    {quiz.questions.map((question, questionIndex) => (
                        <fieldset className={styles.playQuestion} key={`${quiz.quizId}-${questionIndex}`}>
                            <legend>{questionIndex + 1}. {question.text}</legend>
                            <Radio.Group
                                value={answers[questionIndex]}
                                onChange={event => onChangeAnswer(questionIndex, event.target.value)}
                            >
                                {question.options.map((option, optionIndex) => (
                                    <Radio value={optionIndex} key={optionIndex}>
                                        {option}
                                    </Radio>
                                ))}
                            </Radio.Group>
                        </fieldset>
                    ))}
                </div>

                <Button type="primary" htmlType="submit" loading={saving} className={styles.primaryButton}>
                    Провери отговорите
                </Button>
            </form>
        )}
    </section>
);

export default QuizPlay;
