import {
    Timestamp,
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    writeBatch,
} from "firebase/firestore";
import { get, ref, set } from "firebase/database";
import { app, auth, db, realtimeDB } from "../Config/Firebase_Config";

const BACKUP_FORMAT = "cashier319-manual-backup";
const BACKUP_VERSION = 1;
const TYPE_KEY = "__cashier319BackupType";

const encodeValue = (value) => {
    if (value instanceof Timestamp) {
        return {
            [TYPE_KEY]: "timestamp",
            seconds: value.seconds,
            nanoseconds: value.nanoseconds,
        };
    }
    if (value instanceof Date) {
        return { [TYPE_KEY]: "date", value: value.toISOString() };
    }
    if (Array.isArray(value)) return value.map(encodeValue);
    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value).map(([key, nestedValue]) => [
                key,
                encodeValue(nestedValue),
            ])
        );
    }
    return value;
};

const decodeValue = (value) => {
    if (Array.isArray(value)) return value.map(decodeValue);
    if (!value || typeof value !== "object") return value;

    if (value[TYPE_KEY] === "timestamp") {
        return new Timestamp(value.seconds, value.nanoseconds);
    }
    if (value[TYPE_KEY] === "date") {
        return new Date(value.value);
    }
    return Object.fromEntries(
        Object.entries(value).map(([key, nestedValue]) => [
            key,
            decodeValue(nestedValue),
        ])
    );
};

const collectDocuments = (snapshot) =>
    snapshot.docs.map(document => ({
        id: document.id,
        data: encodeValue(document.data()),
    }));

const readFirebaseData = async (description, operation) => {
    try {
        return await operation();
    } catch (error) {
        throw new Error(`${description}: ${error.code || error.message}`);
    }
};

export const createBackup = async () => {
    const settingsRef = doc(db, "DataTax", "settings");
    const quizRef = doc(db, "Quiz", "current");

    const [
        settingsSnapshot,
        apartmentSnapshot,
        expensesSnapshot,
        topicsSnapshot,
        quizSnapshot,
        realtimeSnapshot,
    ] = await Promise.all([
        readFirebaseData("Firestore DataTax/settings", () => getDoc(settingsRef)),
        readFirebaseData("Firestore Apartments", () => getDocs(collection(db, "Apartments"))),
        readFirebaseData("Firestore Expenses", () => getDocs(collection(db, "Expenses"))),
        readFirebaseData("Firestore Topics", () => getDocs(collection(db, "Topics"))),
        readFirebaseData("Firestore Quiz/current", () => getDoc(quizRef)),
        readFirebaseData("Firebase Realtime Database numbers", () => get(ref(realtimeDB, "numbers"))),
    ]);

    const topics = await Promise.all(topicsSnapshot.docs.map(async (topic) => {
        const commentsSnapshot = await readFirebaseData(
            `Firestore Topics/${topic.id}/Comments`,
            () => getDocs(collection(db, "Topics", topic.id, "Comments"))
        );
        return {
            id: topic.id,
            data: encodeValue(topic.data()),
            comments: collectDocuments(commentsSnapshot),
        };
    }));

    return {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        projectId: app.options.projectId,
        createdAt: new Date().toISOString(),
        firestore: {
            settings: settingsSnapshot.exists()
                ? encodeValue(settingsSnapshot.data())
                : null,
            apartments: collectDocuments(apartmentSnapshot),
            expenses: collectDocuments(expensesSnapshot),
            topics,
            quiz: quizSnapshot.exists() ? encodeValue(quizSnapshot.data()) : null,
        },
        realtimeNumbers: realtimeSnapshot.val(),
    };
};

export const validateBackup = (backup) => {
    if (
        !backup ||
        backup.format !== BACKUP_FORMAT ||
        backup.version !== BACKUP_VERSION ||
        backup.projectId !== app.options.projectId ||
        !backup.firestore ||
        !Array.isArray(backup.firestore.apartments) ||
        !Array.isArray(backup.firestore.expenses) ||
        !Array.isArray(backup.firestore.topics) ||
        !Object.prototype.hasOwnProperty.call(backup, "realtimeNumbers")
    ) {
        throw new Error("Файлът не е валиден бекъп за този Firebase проект.");
    }

    const validDocuments = documents =>
        Array.isArray(documents) &&
        documents.every(document =>
            typeof document?.id === "string" &&
            document.data !== null &&
            typeof document.data === "object" &&
            !Array.isArray(document.data)
        );

    if (
        !validDocuments(backup.firestore.apartments) ||
        !validDocuments(backup.firestore.expenses) ||
        !backup.firestore.topics.every(topic =>
            typeof topic?.id === "string" &&
            topic.data !== null &&
            typeof topic.data === "object" &&
            !Array.isArray(topic.data) &&
            validDocuments(topic.comments)
        )
    ) {
        throw new Error("Бекъпът съдържа невалидни записи и няма да бъде възстановен.");
    }
};

const makeWriteOperations = async () => {
    const operations = [];
    const [
        settingsSnapshot,
        apartmentSnapshot,
        expensesSnapshot,
        topicsSnapshot,
        quizSnapshot,
    ] = await Promise.all([
        getDoc(doc(db, "DataTax", "settings")),
        getDocs(collection(db, "Apartments")),
        getDocs(collection(db, "Expenses")),
        getDocs(collection(db, "Topics")),
        getDoc(doc(db, "Quiz", "current")),
    ]);

    if (settingsSnapshot.exists()) {
        operations.push({ type: "delete", ref: settingsSnapshot.ref });
    }
    if (quizSnapshot.exists()) {
        operations.push({ type: "delete", ref: quizSnapshot.ref });
    }
    apartmentSnapshot.docs.forEach(document => {
        operations.push({ type: "delete", ref: document.ref });
    });
    expensesSnapshot.docs.forEach(document => {
        operations.push({ type: "delete", ref: document.ref });
    });

    const topicComments = await Promise.all(topicsSnapshot.docs.map(async (topic) => {
        const commentsSnapshot = await getDocs(
            collection(db, "Topics", topic.id, "Comments")
        );
        return commentsSnapshot.docs;
    }));
    topicComments.flat().forEach(comment => {
        operations.push({ type: "delete", ref: comment.ref });
    });
    topicsSnapshot.docs.forEach(topic => {
        operations.push({ type: "delete", ref: topic.ref });
    });

    return operations;
};

const commitOperations = async (operations) => {
    const batchSize = 400;
    for (let index = 0; index < operations.length; index += batchSize) {
        const batch = writeBatch(db);
        operations.slice(index, index + batchSize).forEach(operation => {
            if (operation.type === "delete") {
                batch.delete(operation.ref);
            } else {
                batch.set(operation.ref, operation.data);
            }
        });
        await batch.commit();
    }
};

export const restoreBackup = async (backup) => {
    validateBackup(backup);
    const deleteOperations = await makeWriteOperations();
    await commitOperations(deleteOperations);

    const writeOperations = [];
    const { firestore } = backup;

    if (firestore.settings !== null) {
        writeOperations.push({
            type: "set",
            ref: doc(db, "DataTax", "settings"),
            data: decodeValue(firestore.settings),
        });
    }
    if (firestore.quiz !== null) {
        writeOperations.push({
            type: "set",
            ref: doc(db, "Quiz", "current"),
            data: decodeValue(firestore.quiz),
        });
    }
    firestore.apartments.forEach(apartment => {
        writeOperations.push({
            type: "set",
            ref: doc(db, "Apartments", apartment.id),
            data: decodeValue(apartment.data),
        });
    });
    firestore.expenses.forEach(expense => {
        writeOperations.push({
            type: "set",
            ref: doc(db, "Expenses", expense.id),
            data: decodeValue(expense.data),
        });
    });
    firestore.topics.forEach(topic => {
        writeOperations.push({
            type: "set",
            ref: doc(db, "Topics", topic.id),
            data: decodeValue(topic.data),
        });
        topic.comments.forEach(comment => {
            writeOperations.push({
                type: "set",
                ref: doc(db, "Topics", topic.id, "Comments", comment.id),
                data: decodeValue(comment.data),
            });
        });
    });

    await commitOperations(writeOperations);
    await set(ref(realtimeDB, "numbers"), backup.realtimeNumbers);
};

export const downloadBackupFile = (backup) => {
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const date = backup.createdAt.replace(/[:.]/g, "-");
    link.href = url;
    link.download = `backup-${backup.projectId}-${date}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const getBackupCounts = (backup) => ({
    apartments: backup.firestore.apartments.length,
    expenses: backup.firestore.expenses.length,
    topics: backup.firestore.topics.length,
    comments: backup.firestore.topics.reduce(
        (total, topic) => total + topic.comments.length,
        0
    ),
});

export const getCurrentUser = () => auth.currentUser;
