const { database } = require("../databaseConnection");
const { StorefrontGame } = require("../models/storefrontGame");

const mongodbDatabase = process.env.MONGODB_DATABASE;

const storefrontGameCollection = database.db(mongodbDatabase).collection("storefrontGame");

async function insert(storefrontGame) {
    const result = await storefrontGameCollection.insertOne(storefrontGame);
    storefrontGame.id = result.insertedId;
    console.log(`Inserted storefront game with ID: ${storefrontGame.id}`);
    return storefrontGame;
}

async function update(storefrontGame) {
    const result = await storefrontGameCollection.updateOne({ _id: storefrontGame.id }, { $set: storefrontGame });
    console.log(`Updated ${result.modifiedCount} document(s)`);
}

async function remove(storefrontGame) {
    const result = await storefrontGameCollection.deleteOne({ _id: storefrontGame.id });
    console.log(`Deleted ${result.deletedCount} document(s)`);
}

async function removeById(storefrontGameId) {
    const result = await storefrontGameCollection.deleteOne({ _id: storefrontGameId });
    console.log(`Deleted ${result.deletedCount} document(s)`);
}

async function findByPage(pageNumber, pageSize) {
    const pageSkips = (pageNumber - 1) * pageSize;
    const cursor = storefrontGameCollection.find().skip(pageSkips).limit(pageSize);
    const results = await cursor.toArray();
    console.log(`Found ${results.length} storefront game(s) on page ${pageNumber}`);
    return results.map(result => new StorefrontGame(result));
}

async function findById(storefrontGameId) {
    const result = await storefrontGameCollection.findOne({ _id: storefrontGameId });
    if (result) {
        console.log(`Storefront game found with ID: ${storefrontGameId}`);
        return new StorefrontGame(result);
    } else {
        console.log(`No storefront game found with ID: ${storefrontGameId}`);
        return null;
    }
}

async function findByGameId(gameId) {
    const cursor = storefrontGameCollection.find({ gameID: gameId });
    const results = await cursor.toArray();
    console.log(`Found ${results.length} storefront game(s) for game ID: ${gameId}`);
    return results.map(result => new StorefrontGame(result));
}

async function findByStorefrontId(storefrontId) {
    const cursor = storefrontGameCollection.find({ storefrontID: storefrontId });
    const results = await cursor.toArray();
    console.log(`Found ${results.length} storefront game(s) for storefront ID: ${storefrontId}`);
    return results.map(result => new StorefrontGame(result));
}

async function findByMinMaxPriceUSD(min, max) {
    const cursor = storefrontGameCollection.find({priceUSD: { $gte: min, $lte: max }});
    const results = await cursor.toArray();
    console.log(`Found ${results.length} storefront game(s) between ${min} and ${max} USD`);
    return results.map(result => new StorefrontGame(result));
}

module.exports = {
    insert,
    update,
    remove,
    removeById,
    delete: remove,
    deleteById: removeById,
    findByPage,
    findById,
    findByGameId,
    findByStorefrontId,
    findByMinMaxPriceUSD
};
