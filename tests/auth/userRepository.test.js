require('dotenv').config();
const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const { ObjectId } = require('mongodb');
const userRepository = require('../../repositories/userRepository');
const { User } = require('../../models/user');
const { database } = require('../../databaseConnection');

describe('UserRepository', () => {
    const testEmail = `unit_test_${Date.now()}@gamedime.test`;
    let insertedUserId = null;

    after(async () => {
        try {
            const db = database.db(process.env.MONGODB_DATABASE);
            await db.collection('User').deleteMany({ email: testEmail });
        } finally {
            await database.close();
        }
    });

    it('createUser inserts a document and returns a formatted User instance', async () => {
        const userData = {
            username: 'RepoTestUser',
            email: testEmail,
            hashedPassword: 'testsalt:testhashvalue'
        };

        const createdUser = await userRepository.createUser(userData);
        insertedUserId = createdUser.id;

        assert.ok(createdUser instanceof User);
        assert.ok(createdUser.id);
        assert.equal(createdUser.username, 'RepoTestUser');
        assert.equal(createdUser.email, testEmail);
        assert.equal(createdUser.hashedPassword, 'testsalt:testhashvalue');
    });

    it('findByEmail returns a User instance when found and null when not found', async () => {
        const foundUser = await userRepository.findByEmail(testEmail);
        assert.ok(foundUser instanceof User);
        assert.equal(foundUser.email, testEmail);
        assert.equal(foundUser.username, 'RepoTestUser');

        const missingUser = await userRepository.findByEmail('nonexistent_user@gamedime.test');
        assert.equal(missingUser, null);
    });

    it('findById finds a user by string ID or ObjectId and returns null when missing', async () => {
        const foundByString = await userRepository.findById(insertedUserId.toString());
        assert.ok(foundByString instanceof User);
        assert.equal(String(foundByString.id), String(insertedUserId));

        const foundByObjectId = await userRepository.findById(new ObjectId(insertedUserId));
        assert.ok(foundByObjectId instanceof User);
        assert.equal(foundByObjectId.email, testEmail);

        const missingById = await userRepository.findById(new ObjectId());
        assert.equal(missingById, null);
    });
});