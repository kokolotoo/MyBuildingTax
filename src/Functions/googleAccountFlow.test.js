import test from 'node:test';
import assert from 'node:assert/strict';
import { completeGoogleAccountSignIn } from './googleAccountFlow.js';

const user = { uid: 'user-1' };

function makeServices(overrides = {}) {
    const calls = [];
    return {
        calls,
        currentUid: () => user.uid,
        getNumbers: async () => ({}),
        deleteUser: async () => calls.push('delete'),
        signOut: async () => calls.push('signOut'),
        apartmentExists: async () => true,
        settingsExist: async () => true,
        claimApartment: async (number, uid) => {
            calls.push(['claim', number, uid]);
            return true;
        },
        ...overrides,
    };
}

test('existing account uses its apartment without claiming another', async () => {
    const services = makeServices({ getNumbers: async () => ({ 3: { value: user.uid } }) });
    assert.equal(await completeGoogleAccountSignIn({ user, isNewUser: false, apartmentNumber: 8 }, services), '3');
    assert.deepEqual(services.calls, []);
});

test('new account claims a free apartment', async () => {
    const services = makeServices();
    assert.equal(await completeGoogleAccountSignIn({ user, isNewUser: true, apartmentNumber: 8 }, services), '8');
    assert.deepEqual(services.calls, [['claim', 8, user.uid]]);
});

test('occupied apartment rejects and deletes only the new account', async () => {
    const services = makeServices({ getNumbers: async () => ({ 8: { value: 'other' } }) });
    await assert.rejects(completeGoogleAccountSignIn({ user, isNewUser: true, apartmentNumber: 8 }, services), /вече има регистрация/);
    assert.deepEqual(services.calls, ['delete']);
});

test('existing unlinked account is signed out but not deleted', async () => {
    const services = makeServices();
    await assert.rejects(completeGoogleAccountSignIn({ user, isNewUser: false, apartmentNumber: 8 }, services), /вече съществува/);
    assert.deepEqual(services.calls, ['signOut']);
});

test('a concurrent registration rejects and cleans up the new account', async () => {
    const services = makeServices({ claimApartment: async () => false });
    await assert.rejects(completeGoogleAccountSignIn({ user, isNewUser: true, apartmentNumber: 8 }, services), /вече има регистрация/);
    assert.deepEqual(services.calls, ['delete']);
});

test('an uncertain transaction does not delete the account', async () => {
    const services = makeServices({ claimApartment: async () => { throw new Error('Връзката е прекъсната.'); } });
    await assert.rejects(completeGoogleAccountSignIn({ user, isNewUser: true, apartmentNumber: 8 }, services), /не беше изтрит автоматично/);
    assert.deepEqual(services.calls, ['signOut']);
});

test('failure to delete is reported and the account is signed out', async () => {
    const services = makeServices({
        getNumbers: async () => ({ 8: { value: 'other' } }),
        deleteUser: async () => { throw new Error('Няма връзка.'); },
    });
    await assert.rejects(completeGoogleAccountSignIn({ user, isNewUser: true, apartmentNumber: 8 }, services), /Неуспешно почистване/);
    assert.deepEqual(services.calls, ['signOut']);
});
