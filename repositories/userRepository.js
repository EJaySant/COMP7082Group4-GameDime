require("dotenv").config();
const { database } = require("../databaseConnection.js");
const { User } = require("../models/user.js");
const { ObjectId } = require("mongodb");

const mongodbDatabase = process.env.MONGODB_DATABASE;
const userCollection = database.db(mongodbDatabase).collection("User");

// the logs are good for now while we test, but should be removed later

function toObjectId(userId) {
    return typeof userId === "string" ? new ObjectId(userId) : userId;
}

async function createUser(userData) {
    const result = await userCollection.insertOne(userData);
    userData.id = result.insertedId;
    //console.log(`Inserted user with ID: ${userData.id}`);
    return new User(userData);
}

async function findByEmail(email) {
    const result = await userCollection.findOne({ email });
    if (result) {
        //console.log(`User found with email: ${email}`);
        return new User(result);
    } else {
        console.log(`No user found with email: ${email}`);
        return null;
    }
}

async function findById(userId) {
    const objectId = typeof userId === 'string' ? new ObjectId(userId) : userId;
    const result = await userCollection.findOne({ _id: objectId });
    if (result) {
        //console.log(`User found with ID: ${userId}`);
        return new User(result);
    } else {
        //console.log(`No user found with ID: ${userId}`);
        return null;
    }
}

async function update(user) {
    const objectId = toObjectId(user.id);

    const userDocument = {
        username: user.username,
        email: user.email,
        hashedPassword: user.hashedPassword,
        wishlist: user.wishlist,
        viewedGenres: user.viewedGenres
    };

    await userCollection.updateOne(
        { _id: objectId }, 
        { $set: userDocument }
    );
}

async function getWishlistByUserId(userId) {
    const objectId = toObjectId(userId);
    const user = await userCollection.findOne(
        { _id: objectId },
        { projection: { wishlist: 1 } }
    );
    return user && Array.isArray(user.wishlist) ? user.wishlist : [];
}

async function isGameInWishlist(userId, gameId) {
    const objectId = toObjectId(userId);
    const match = await userCollection.findOne(
        { _id: objectId, "wishlist.id": String(gameId) },
        { projection: { _id: 1 } }
    );
    return Boolean(match);
}

async function addWishlistItem(userId, gameItem) {
    const objectId = toObjectId(userId);
    await userCollection.updateOne(
        { _id: objectId },
        { $push: { wishlist: gameItem } }
    );
}

async function removeWishlistItem(userId, gameId) {
    const objectId = toObjectId(userId);
    await userCollection.updateOne(
        { _id: objectId },
        { $pull: { wishlist: { id: String(gameId) } } }
    );
}

async function getUsersWithWishlists() {
    const users = await userCollection
        .find(
            { "wishlist.0": { $exists: true } },
            { projection: { _id: 1, wishlist: 1 } }
        )
        .toArray();

    return users.map((user) => ({
        userId: String(user._id),
        wishlist: Array.isArray(user.wishlist) ? user.wishlist : []
    }));
}

module.exports = {
    createUser,
    findByEmail,
    findById,
    update,
    getWishlistByUserId,
    isGameInWishlist,
    addWishlistItem,
    removeWishlistItem,
    getUsersWithWishlists
};