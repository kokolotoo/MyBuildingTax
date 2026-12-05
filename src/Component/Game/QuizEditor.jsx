import { Button, Radio } from "antd";
import styles from "@/Pages/Game/game.module.css";

const QuizEditor = ({ questions, onUpdateQuestion, onUpdateOption, onSubmit, saving }) => (
    <form className={styles.editor} onSubmit={onSubmit}>
        <div className={styles.sectionHeading}>
            <h2>Създай играта за този месец</h2>
            <p>Попълни точно 4 въпроса и маркирай верния отговор на всеки.</p>
        </div>

        <div className={styles.questionGrid}>
            {questions.map((question, questionIndex) => (
                <fieldset className={styles.questionEditor} key={questionIndex}>
                    <legend>Въпрос {questionIndex + 1}</legend>
                    <label className={styles.fieldLabel} htmlFor={`question-${questionIndex}`}>
                        Текст на въпроса
                    </label>
                    <textarea
                        id={`question-${questionIndex}`}
                        value={question.text}
                        onChange={event => onUpdateQuestion(questionIndex, { text: event.target.value })}
                        placeholder="Напиши загадката..."
                        rows={2}
                        maxLength={300}
                        required
                    />

                    <div className={styles.optionsEditor}>
                        {question.options.map((option, optionIndex) => (
                            <div className={styles.optionEditor} key={optionIndex}>
                                <Radio
                                    checked={question.correctIndex === optionIndex}
                                    onChange={() => onUpdateQuestion(questionIndex, { correctIndex: optionIndex })}
                                    aria-label={`Маркирай отговор ${optionIndex + 1} като верен`}
                                />
                                <input
                                    value={option}
                                    onChange={event => onUpdateOption(questionIndex, optionIndex, event.target.value)}
                                    placeholder={`Възможен отговор ${optionIndex + 1}`}
                                    aria-label={`Текст на отговор ${optionIndex + 1}`}
                                    maxLength={160}
                                    required
                                />
                            </div>
                        ))}
                    </div>
                    <p className={styles.hint}>Избраният отговор се счита за верен.</p>
                </fieldset>
            ))}
        </div>

        <Button type="primary" htmlType="submit" loading={saving} className={styles.primaryButton}>
            Публикувай 4-те въпроса
        </Button>
    </form>
);

export default QuizEditor;
