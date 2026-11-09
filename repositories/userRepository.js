require("dotenv").config();
const { getDatabase } = require("../databaseConnection.js");
const { User } = require("../models/user.js");
const { ObjectId } = require("mongodb");

const mongodbDatabase = process.env.MONGODB_DATABASE;

// the logs are good for now while we test, but should be removed later

async function createUser(userData) {
    const db = await getDatabase();
    const userCollection = db.collection("User");

    const result = await userCollection.insertOne(userData);
    userData.id = result.insertedId;
    console.log(`Inserted user with ID: ${userData.id}`);
    return new User(userData);
}

async function findByEmail(email) {
    const db = await getDatabase();
    const userCollection = db.collection("User");

    const result = await userCollection.findOne({ email });
    if (result) {
        console.log(`User found with email: ${email}`);
        return new User(result);
    } else {
        console.log(`No user found with email: ${email}`);
        return null;
    }
}

async function findById(userId) {
    const db = await getDatabase();
    const userCollection = db.collection("User");

    const objectId = typeof userId === 'string' ? new ObjectId(userId) : userId;
    const result = await userCollection.findOne({ _id: objectId });
    if (result) {
        console.log(`User found with ID: ${userId}`);
        return new User(result);
    } else {
        console.log(`No user found with ID: ${userId}`);
        return null;
    }
}

module.exports = {
    createUser,
    findByEmail,
    findById
};