const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const userManager = require('../../managers/userManager');
const userRepository = require('../../repositories/userRepository');
const { User } = require('../../models/user');

describe('UserManager', () => {
    let originalFindByEmail;
    let originalCreateUser;

    beforeEach(() => {
        originalFindByEmail = userRepository.findByEmail;
        originalCreateUser = userRepository.createUser;
    });

    afterEach(() => {
        userRepository.findByEmail = originalFindByEmail;
        userRepository.createUser = originalCreateUser;
    });

    describe('Password Hashing & Verification', () => {
        it('hashes a password in salt:hash format and verifies it accurately', () => {
            const plainPassword = 'SuperSecretPassword123!';
            const hashed = userManager.createHashedPassword(plainPassword);

            assert.notEqual(hashed, plainPassword);
            const [salt, key] = hashed.split(':');
            assert.equal(salt.length, 32); // 16 random bytes in hex
            assert.equal(key.length, 128); // 64-byte scrypt hash in hex

            assert.equal(userManager.verifyPassword(plainPassword, hashed), true);
            assert.equal(userManager.verifyPassword('WrongPassword', hashed), false);
        });
    });

    describe('createUser (Registration)', () => {
        it('formats user data with a hashed password and saves a new user', async () => {
            let capturedUserData = null;

            userRepository.findByEmail = async () => null;
            userRepository.createUser = async (userData) => {
                capturedUserData = userData;
                return new User({ id: 'mock-id-123', ...userData });
            };

            const dto = {
                username: 'GamerOne',
                email: 'gamer1@example.com',
                password: 'MyPassword123'
            };

            const createdUser = await userManager.createUser(dto);

            assert.ok(capturedUserData);
            assert.equal(capturedUserData.username, 'GamerOne');
            assert.equal(capturedUserData.email, 'gamer1@example.com');
            assert.equal(capturedUserData.password, undefined); // Plaintext password must not be stored
            assert.equal(userManager.verifyPassword('MyPassword123', capturedUserData.hashedPassword), true);

            assert.ok(createdUser instanceof User);
            assert.equal(createdUser.id, 'mock-id-123');
            assert.equal(createdUser.username, 'GamerOne');
        });

        it('throws an error if a user with the email already exists', async () => {
            let createCalled = false;

            userRepository.findByEmail = async (email) => new User({
                id: 'existing-id',
                username: 'ExistingUser',
                email,
                hashedPassword: 'salt:hash'
            });
            userRepository.createUser = async () => {
                createCalled = true;
            };

            await assert.rejects(
                () => userManager.createUser({
                    username: 'NewUser',
                    email: 'taken@example.com',
                    password: 'Password123'
                }),
                { message: 'User with this email already exists.' }
            );

            assert.equal(createCalled, false);
        });
    });

    describe('login (Authentication)', () => {
        it('returns the User when email exists and password matches', async () => {
            const hashedPassword = userManager.createHashedPassword('ValidPass99');
            const mockUser = new User({
                id: 'user-id-456',
                username: 'ValidGamer',
                email: 'valid@example.com',
                hashedPassword
            });

            userRepository.findByEmail = async (email) =>
                email === 'valid@example.com' ? mockUser : null;

            const result = await userManager.login('valid@example.com', 'ValidPass99');

            assert.equal(result, mockUser);
            assert.equal(result.username, 'ValidGamer');
        });

        it('throws "User not found" when email does not exist', async () => {
            userRepository.findByEmail = async () => null;

            await assert.rejects(
                () => userManager.login('nobody@example.com', 'AnyPass'),
                { message: 'User not found' }
            );
        });

        it('throws "Invalid password" when password does not match', async () => {
            const hashedPassword = userManager.createHashedPassword('CorrectPass');
            userRepository.findByEmail = async () => new User({
                id: 'user-id-789',
                username: 'ValidGamer',
                email: 'valid@example.com',
                hashedPassword
            });

            await assert.rejects(
                () => userManager.login('valid@example.com', 'WrongPass'),
                { message: 'Invalid password' }
            );
        });
    });
});