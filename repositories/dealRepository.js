/**
 * MongoDB repository for persisting, querying, deduplicating, and aggregating `Deal` documents in the `Deal` collection.
 *
 * Responsibilities:
 * - Performs CRUD operations (`insert`, `update`, `remove`, `removeById`) and paginated, ID, game, storefront, price-range, and discount-sorted queries mapped to `Deal` models.
 * - Normalizes string and `ObjectId` game ID lookups and cleans up duplicate `(gameID, storefrontID)` deal entries via aggregation.
 * - Computes minimum discounted prices and joins cheapest deal details with `Storefront` records across batches of game IDs.
 *
 * Dependencies: ../databaseConnection, ../models/deal, mongodb (ObjectId)
 * Used by: ../managers/dealManager, ../managers/gameManager
 */
const { database } = require("../databaseConnection");
const { Deal } = require("../models/deal");
const { ObjectId } = require("mongodb");

const mongodbDatabase = process.env.MONGODB_DATABASE;

const dealCollection = database.db(mongodbDatabase).collection("Deal");

async function insert(deal) {
    const dealDocument = {
        storefrontID: deal.storefrontID,
        gameID: deal.gameID,
        regularPriceUSD: deal.regularPriceUSD,
        discountedPriceUSD: deal.discountedPriceUSD,
        discountPercent: deal.discountPercent,
        cheapSharkDealID: deal.cheapSharkDealID,
        cheapSharkStorefrontID: deal.cheapSharkStorefrontID,
        cheapSharkThumbnailURL: deal.cheapSharkThumbnailURL,
        itadGameID: deal.itadGameID,
        itadDealID: deal.itadDealID,
        dealUrl: deal.dealUrl
    };
    const result = await dealCollection.insertOne(dealDocument);
    deal.id = result.insertedId;
    console.log(`Inserted storefront game with ID: ${deal.id}`);
    return deal;
}

async function update(deal) {
    const dealDocument = {
        storefrontID: deal.storefrontID,
        gameID: deal.gameID,
        regularPriceUSD: deal.regularPriceUSD,
        discountedPriceUSD: deal.discountedPriceUSD,
        discountPercent: deal.discountPercent,
        cheapSharkDealID: deal.cheapSharkDealID,
        cheapSharkStorefrontID: deal.cheapSharkStorefrontID,
        cheapSharkThumbnailURL: deal.cheapSharkThumbnailURL,
        itadGameID: deal.itadGameID,
        itadDealID: deal.itadDealID,
        dealUrl: deal.dealUrl
    };
    const result = await dealCollection.updateOne({ _id: deal.id }, { $set: dealDocument });
    console.log(`Updated ${result.modifiedCount} document(s)`);
}

async function remove(deal) {
    const result = await dealCollection.deleteOne({ _id: deal.id });
    console.log(`Deleted ${result.deletedCount} document(s)`);
}

async function removeById(dealId) {
    const result = await dealCollection.deleteOne({ _id: dealId });
    console.log(`Deleted ${result.deletedCount} document(s)`);
}

async function findByPage(pageNumber, pageSize) {
    const pageSkips = (Math.max(pageNumber, 1) - 1) * pageSize;
    const cursor = dealCollection.find().skip(pageSkips).limit(pageSize);
    const results = await cursor.toArray();
    console.log(`Found ${results.length} storefront game(s) on page ${pageNumber}`);
    return results.map(result => new Deal({
        ...result,
        id: result._id
    }));
}

async function findById(dealId) {
    const result = await dealCollection.findOne({ _id: dealId });
    if (result) {
        console.log(`Storefront game found with ID: ${dealId}`);
        return new Deal({
            ...result,
            id: result._id
        });
    } else {
        console.log(`No storefront game found with ID: ${dealId}`);
        return null;
    }
}

async function findByGameId(gameId) {
    const id = ObjectId.isValid(gameId) ? new ObjectId(gameId) : gameId;
    const cursor = dealCollection.find({ gameID: id });
    const results = await cursor.toArray();
    console.log(`Found ${results.length} storefront game(s) for game ID: ${gameId}`);
    return results.map(result => new Deal({
        ...result,
        id: result._id
    }));
}

async function findByStorefrontId(storefrontId) {
    const cursor = dealCollection.find({ storefrontID: storefrontId });
    const results = await cursor.toArray();
    console.log(`Found ${results.length} storefront game(s) for storefront ID: ${storefrontId}`);
    return results.map(result => new Deal({
        ...result,
        id: result._id
    }));
}

async function findByMinMaxDiscountedPriceUSD(min, max) {
    const cursor = dealCollection.find({ discountedPriceUSD: { $gte: min, $lte: max } });
    const results = await cursor.toArray();
    console.log(`Found ${results.length} storefront game(s) between ${min} and ${max} USD`);
    return results.map(result => new Deal({
        ...result,
        id: result._id
    }));
}

async function removeDuplicateDeals() {
    const dealCollection = database.db(mongodbDatabase).collection("Deal");

    try {
        const duplicates = await dealCollection.aggregate([
            {
                $group: {
                    _id: { gameID: "$gameID", storefrontID: "$storefrontID" },
                    count: { $sum: 1 },
                    docs: { $push: "$_id" }
                }
            },
            {
                $match: {
                    count: { $gt: 1 }
                }
            }
        ]).toArray();

        let totalRemoved = 0;

        for (const group of duplicates) {
            const sortedDocs = group.docs.sort();

            const keepId = sortedDocs.pop();
            const duplicateIds = sortedDocs;

            if (duplicateIds.length > 0) {
                const result = await dealCollection.deleteMany({
                    _id: { $in: duplicateIds }
                });
                totalRemoved += result.deletedCount;
            }
        }
    } catch (error) {
        console.error("Error cleaning up duplicate deals:", error);
    }
}

function getGameIdLookupValues(gameIds) {
    const lookupValues = [];
    const seenLookup = new Set();

    if (!Array.isArray(gameIds)) {
        return lookupValues;
    }

    for (const rawId of gameIds) {
        if (!rawId) continue;
        const strId = String(rawId);

        if (!seenLookup.has(`str:${strId}`)) {
            seenLookup.add(`str:${strId}`);
            lookupValues.push(strId);
        }

        if (ObjectId.isValid(strId)) {
            const oid = new ObjectId(strId);
            const oidStr = oid.toString();
            if (!seenLookup.has(`oid:${oidStr}`)) {
                seenLookup.add(`oid:${oidStr}`);
                lookupValues.push(oid);
            }
        }
    }

    return lookupValues;
}

async function findMinDiscountedPriceByGameIds(gameIds) {
    console.log("Inside findMinDiscountedPriceByGameIds, db:", mongodbDatabase, "ids:", Array.isArray(gameIds) ? gameIds.length : 0);
    const lookupValues = getGameIdLookupValues(gameIds);
    if (lookupValues.length === 0) {
        return new Map();
    }

    const docs = await dealCollection.find(
        { gameID: { $in: lookupValues } },
        { projection: { gameID: 1, discountedPriceUSD: 1 } }
    ).toArray();
    console.log("Deal docs found in batch:", docs.length);

    const priceMap = new Map();
    for (const doc of docs) {
        if (doc.gameID == null || doc.discountedPriceUSD == null) continue;
        const priceNum = Number(doc.discountedPriceUSD);
        if (Number.isNaN(priceNum) || priceNum < 0) continue;

        const key = String(doc.gameID);
        const existing = priceMap.get(key);
        if (existing === undefined || priceNum < existing) {
            priceMap.set(key, priceNum);
        }
    }

    return priceMap;
}

async function findCheapestDealDetailsByGameIds(gameIds) {
    const lookupValues = getGameIdLookupValues(gameIds);
    if (lookupValues.length === 0) {
        return new Map();
    }

    const deals = await dealCollection.aggregate([
        { $match: { gameID: { $in: lookupValues } } },
        {
            $addFields: {
                _gameKey: { $toString: "$gameID" },
                _discountedPrice: {
                    $convert: {
                        input: "$discountedPriceUSD",
                        to: "double",
                        onError: null,
                        onNull: null
                    }
                }
            }
        },
        { $match: { _discountedPrice: { $ne: null } } },
        { $sort: { _gameKey: 1, _discountedPrice: 1, _id: 1 } },
        {
            $group: {
                _id: "$_gameKey",
                deal: { $first: "$$ROOT" }
            }
        },
        {
            $lookup: {
                from: "Storefront",
                localField: "deal.storefrontID",
                foreignField: "_id",
                as: "storefront"
            }
        },
        {
            $unwind: {
                path: "$storefront",
                preserveNullAndEmptyArrays: true
            }
        },
        {
            $project: {
                _id: 0,
                gameID: "$_id",
                discountedPriceUSD: "$deal._discountedPrice",
                regularPriceUSD: "$deal.regularPriceUSD",
                discountPercent: "$deal.discountPercent",
                cheapSharkDealID: "$deal.cheapSharkDealID",
                cheapSharkThumbnailURL: "$deal.cheapSharkThumbnailURL",
                dealUrl: "$deal.dealUrl",
                storeName: "$storefront.name"
            }
        }
    ]).toArray();

    return new Map(deals.map(deal => [String(deal.gameID), deal]));
}

async function findByPageSortedByDiscountPercent(pageNumber, pageSize) {
    const pageSkips = (Math.max(pageNumber, 1) - 1) * pageSize;
    const results = await dealCollection
        .find()
        .sort({ discountPercent: -1 })
        .skip(pageSkips)
        .limit(pageSize)
        .toArray();

    console.log(`Found ${results.length} storefront game(s) on page ${pageNumber} sorted by discount percent`);
    return results.map(result => new Deal({
        ...result,
        id: result._id
    }));
}

module.exports = {
    insert,
    update,
    remove,
    removeById,
    findByPage,
    findById,
    findByGameId,
    findByStorefrontId,
    findByMinMaxDiscountedPriceUSD,
    findMinDiscountedPriceByGameIds,
    findCheapestDealDetailsByGameIds,
    findByPageSortedByDiscountPercent,
    removeDuplicateDeals
};
