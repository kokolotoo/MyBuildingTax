import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { onAuthStateChanged, signInWithEmailAndPassword } from "firebase/auth";
import { auth, app } from "../Config/Firebase_Config";
import {
    createBackup,
    downloadBackupFile,
    getBackupCounts,
    restoreBackup,
    validateBackup,
} from "./backupData";
import "./backup.css";

const BackupTool = () => {
    const fileInput = useRef(null);
    const [user, setUser] = useState(null);
    const [authReady, setAuthReady] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [backupFile, setBackupFile] = useState(null);
    const [safetyCopySaved, setSafetyCopySaved] = useState(false);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => onAuthStateChanged(auth, currentUser => {
        setUser(currentUser);
        setAuthReady(true);
    }, authError => {
        setError(`Неуспешна проверка на входа: ${authError.message}`);
        setAuthReady(true);
    }), []);

    const signIn = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            await signInWithEmailAndPassword(auth, email.trim(), password);
            setPassword("");
        } catch (signInError) {
            setError(`Входът не беше успешен: ${signInError.message}`);
        } finally {
            setBusy(false);
        }
    };

    const createAndDownloadBackup = async () => {
        setBusy(true);
        setError("");
        setMessage("");
        try {
            const backup = await createBackup();
            downloadBackupFile(backup);
            setMessage("Бекъпът е изтеглен. Премести JSON файла в папката backup и го запази отделно от проекта.");
            return backup;
        } catch (backupError) {
            setError(`Неуспешно създаване на бекъп: ${backupError.message}`);
            return null;
        } finally {
            setBusy(false);
        }
    };

    const selectBackup = async (event) => {
        const file = event.target.files?.[0];
        setBackupFile(null);
        setSafetyCopySaved(false);
        setError("");
        setMessage("");
        if (!file) return;

        try {
            const parsed = JSON.parse(await file.text());
            validateBackup(parsed);
            setBackupFile(parsed);
            setMessage(`Избран бекъп от ${new Date(parsed.createdAt).toLocaleString("bg-BG")}.`);
        } catch (fileError) {
            setError(`Файлът не може да бъде използван: ${fileError.message}`);
        } finally {
            event.target.value = "";
        }
    };

    const saveSafetyCopy = async () => {
        const backup = await createAndDownloadBackup();
        if (backup) {
            setSafetyCopySaved(true);
            setMessage("Копието на текущите данни е изтеглено. Провери, че файлът е записан, преди да продължиш.");
        }
    };

    const restoreSelectedBackup = async () => {
        if (!backupFile || !safetyCopySaved) return;

        const confirmation = window.prompt(
            `Ще бъдат заменени данните в Firestore и Realtime Database на ${app.options.projectId}. Напиши RESTORE ${app.options.projectId}, за да продължиш:`
        );
        if (confirmation !== `RESTORE ${app.options.projectId}`) {
            setMessage("Възстановяването е отказано. Базата не е променена.");
            return;
        }

        setBusy(true);
        setError("");
        setMessage("Възстановяването започна. Не затваряй тази страница.");
        try {
            await restoreBackup(backupFile);
            setMessage("Възстановяването приключи успешно.");
        } catch (restoreError) {
            setError(`Възстановяването не завърши: ${restoreError.message}. Запази копието преди възстановяване и не опитвай повторно, докато не проверим проблема.`);
        } finally {
            setBusy(false);
        }
    };

    if (!authReady) {
        return <main className="backup-card"><p>Проверява се Firebase входът…</p></main>;
    }

    if (!user) {
        return (
            <main className="backup-card">
                <h1>Ръчен бекъп</h1>
                <p>Влез с потребителския си Firebase акаунт, за да продължиш.</p>
                <form className="backup-login" onSubmit={signIn}>
                    <label>
                        Имейл
                        <input
                            type="email"
                            value={email}
                            onChange={event => setEmail(event.target.value)}
                            autoComplete="username"
                            required
                        />
                    </label>
                    <label>
                        Парола
                        <input
                            type="password"
                            value={password}
                            onChange={event => setPassword(event.target.value)}
                            autoComplete="current-password"
                            required
                        />
                    </label>
                    <button type="submit" disabled={busy}>
                        {busy ? "Влизане…" : "Вход"}
                    </button>
                </form>
                {error && <p className="backup-error">{error}</p>}
            </main>
        );
    }

    const counts = backupFile ? getBackupCounts(backupFile) : null;

    return (
        <main className="backup-card">
            <header>
                <p className="backup-eyebrow">MYBUILDINGTAX</p>
                <h1>Ръчен бекъп</h1>
                <p>Влязъл си като {user.email || "Firebase потребител"}.</p>
            </header>

            <section>
                <h2>Създай бекъп</h2>
                <p>Сваля настройките, апартаментите, разходите, темите и коментарите, въпросите от играта и регистрациите от Realtime Database.</p>
                <button type="button" onClick={createAndDownloadBackup} disabled={busy}>
                    {busy ? "Работи…" : "Свали бекъп"}
                </button>
            </section>

            <section>
                <h2>Възстанови от файл</h2>
                <p className="backup-warning">
                    Възстановяването заменя текущите записи в тези Firebase бази. Избери правилния файл и запази копие на текущото състояние, преди да продължиш.
                </p>
                <input
                    ref={fileInput}
                    className="backup-file-input"
                    type="file"
                    accept="application/json,.json"
                    onChange={selectBackup}
                />
                <button
                    type="button"
                    className="backup-secondary"
                    onClick={() => fileInput.current?.click()}
                    disabled={busy}
                >
                    Избери JSON бекъп
                </button>

                {backupFile && counts && (
                    <div className="backup-details">
                        <p><strong>Дата:</strong> {new Date(backupFile.createdAt).toLocaleString("bg-BG")}</p>
                        <p><strong>Апартаменти:</strong> {counts.apartments}</p>
                        <p><strong>Разходи:</strong> {counts.expenses}</p>
                        <p><strong>Теми / коментари:</strong> {counts.topics} / {counts.comments}</p>

                        <button
                            type="button"
                            className="backup-secondary"
                            onClick={saveSafetyCopy}
                            disabled={busy}
                        >
                            1. Свали копие на текущите данни
                        </button>

                        {safetyCopySaved && (
                            <label className="backup-confirmation">
                                <input
                                    type="checkbox"
                                    checked={safetyCopySaved}
                                    onChange={event => setSafetyCopySaved(event.target.checked)}
                                />
                                Проверих, че копието на текущите данни е изтеглено.
                            </label>
                        )}

                        <button
                            type="button"
                            className="backup-restore"
                            onClick={restoreSelectedBackup}
                            disabled={busy || !safetyCopySaved}
                        >
                            2. Възстанови избрания бекъп
                        </button>
                    </div>
                )}
            </section>

            <aside>
                Архивът съдържа лични и финансови данни. Пази го поверително. Снимките в Supabase не се включват — запазват се само адресите им.
            </aside>

            {message && <p className="backup-message" role="status">{message}</p>}
            {error && <p className="backup-error" role="alert">{error}</p>}
        </main>
    );
};

createRoot(document.getElementById("backup-root")).render(<BackupTool />);
