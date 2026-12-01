/**
 * MongoDB repository for persisting and querying `Storefront` documents and game-storefront mappings.
 *
 * Responsibilities:
 * - Performs CRUD operations (`insert`, `update`, `remove`, `removeById`) on the `Storefront` collection and maps results to `Storefront` models.
 * - Queries storefronts by all records, ID, case-insensitive name, platform, ISO country code, or associated game IDs via `StorefrontGame`.
 *
 * Dependencies: ../databaseConnection, ../models/storefront
 * Used by: ../managers/storefrontManager
 */
const { database } = require("../databaseConnection");
const { Storefront } = require("../models/storefront");

const mongodbDatabase = process.env.MONGODB_DATABASE;

const storefrontCollection = database.db(mongodbDatabase).collection("Storefront");
const storefrontGameCollection = database.db(mongodbDatabase).collection("StorefrontGame");

async function insert(storefront) {
    const storefrontDocument = {
        name: storefront.name,
        cheapSharkStorefrontID: storefront.cheapSharkStorefrontID
    };
    const result = await storefrontCollection.insertOne(storefrontDocument);
    storefront.id = result.insertedId;
    console.log(`Inserted storefront with ID: ${storefront.id}`);
    return storefront;
}

async function update(storefront) {
    const storefrontDocument = {
        name: storefront.name,
        cheapSharkStorefrontID: storefront.cheapSharkStorefrontID
    };
    const result = await storefrontCollection.updateOne({ _id: storefront.id }, { $set: storefrontDocument });
    console.log(`Updated ${result.modifiedCount} document(s)`);
}

async function remove(storefront) {
    const result = await storefrontCollection.deleteOne({ _id: storefront.id });
    console.log(`Deleted ${result.deletedCount} document(s)`);
}

async function removeById(storefrontId) {
    const result = await storefrontCollection.deleteOne({ _id: storefrontId });
    console.log(`Deleted ${result.deletedCount} document(s)`);
}

async function findAll() {
    const results = await storefrontCollection.find().toArray();
    console.log(`Found ${results.length} storefront(s)`);
    return results.map(result => new Storefront({
        ...result,
        id: result._id
    }));
}

async function findById(storefrontId) {
    const result = await storefrontCollection.findOne({ _id: storefrontId });
    if (result) {
        console.log(`Storefront found with ID: ${storefrontId}`);
        return new Storefront({
            ...result,
            id: result._id
        });
    } else {
        console.log(`No storefront found with ID: ${storefrontId}`);
        return null;
    }
}

async function findByName(name) {
    const cursor = storefrontCollection.find({ name: { $regex: name, $options: "i" } });
    const results = await cursor.toArray();
    console.log(`Found ${results.length} storefront(s) with name: ${name}`);
    return results.map(result => new Storefront({
        ...result,
        id: result._id
    }));
}

async function findByPlatform(platform) {
    const cursor = storefrontCollection.find({ platforms: platform });
    const results = await cursor.toArray();
    console.log(`Found ${results.length} storefront(s) with platform: ${platform}`);
    return results.map(result => new Storefront({
        ...result,
        id: result._id
    }));
}

async function findByIsoCountryCode(isoCountryCode) {
    const cursor = storefrontCollection.find({
        isoCountryCode: { $regex: isoCountryCode, $options: "i" }
    });
    const results = await cursor.toArray();
    console.log(`Found ${results.length} storefront(s) with ISO country code: ${isoCountryCode}`);
    return results.map(result => new Storefront({
        ...result,
        id: result._id
    }));
}

async function findByGameId(id) {
    const cursor = storefrontGameCollection.find({ gameId: id });
    const results = await cursor.toArray();
    console.log(`Found ${results.length} storefront(s) for game ID: ${id}`);
    const storefrontIds = results.map(result => result.storefrontId);
    const storefronts = await storefrontCollection.find({ _id: { $in: storefrontIds } }).toArray();
    return storefronts.map(result => new Storefront({
        ...result,
        id: result._id
    }));
}

module.exports = {
    insert,
    remove,
    removeById,
    update,
    findAll,
    findById,
    findByName,
    findByPlatform,
    findByIsoCountryCode,
    findByGameId
};
