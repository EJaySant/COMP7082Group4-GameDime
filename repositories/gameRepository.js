/**
 * MongoDB repository for persisting, querying, ranking, and updating `Game` documents in the `Game` collection.
 *
 * Responsibilities:
 * - Performs CRUD operations (`insert`, `update`, `remove`, `removeById`) and queries by ID, page, title, genre/genres, platform, country code, or filter/sort/pagination criteria.
 * - Ranks top games per genre by `cheapest`, `mostViewed`, or `trending` (daily-to-total view percentage aggregation), and retrieves distinct genres/platforms and cover game projections.
 * - Increments `viewCount` and `dailyViewCount` per game and resets `dailyViewCount` across all documents.
 *
 * Dependencies: ../databaseConnection, ../models/game, mongodb (ObjectId)
 * Used by: ../managers/gameManager, ../controllers/dealController
 */
const { database } = require("../databaseConnection");
const { Game } = require("../models/game");
const { ObjectId } = require("mongodb");

const mongodbDatabase = process.env.MONGODB_DATABASE;

const gameCollection = database.db(mongodbDatabase).collection("Game");

async function insert(game) {
    const gameDocument = {
        title: game.title,
        genres: game.genres,
        lowestRegularPriceUSD: game.lowestRegularPriceUSD,
        lowestDiscountedPriceUSD: game.lowestDiscountedPriceUSD,
        lrpStorefrontID: game.lrpStorefrontID,
        highestDiscountPercent: game.highestDiscountPercent,
        hdpStorefrontID: game.hdpStorefrontID,
        description: game.description,
        companies: game.companies,
        platforms: game.platforms,
        isoCountryCodes: game.isoCountryCodes,
        releaseDateUnixTimestamp: game.releaseDateUnixTimestamp,
        igdbGameID: game.igdbGameID,
        igdbCoverURL: game.igdbCoverURL,
        cheapSharkGameID: game.cheapSharkGameID,
        itadGameID: game.itadGameID,
        viewCount: game.viewCount,
        dailyViewCount: game.dailyViewCount
    };
    const result = await gameCollection.insertOne(gameDocument);
    game.id = result.insertedId;
    console.log(`Inserted game with ID: ${game.id}`);
    return game;
}

async function update(game) {
    const gameDocument = {
        title: game.title,
        genres: game.genres,
        lowestRegularPriceUSD: game.lowestRegularPriceUSD,
        lowestDiscountedPriceUSD: game.lowestDiscountedPriceUSD,
        lrpStorefrontID: game.lrpStorefrontID,
        highestDiscountPercent: game.highestDiscountPercent,
        hdpStorefrontID: game.hdpStorefrontID,
        description: game.description,
        companies: game.companies,
        platforms: game.platforms,
        isoCountryCodes: game.isoCountryCodes,
        releaseDateUnixTimestamp: game.releaseDateUnixTimestamp,
        igdbGameID: game.igdbGameID,
        igdbCoverURL: game.igdbCoverURL,
        cheapSharkGameID: game.cheapSharkGameID,
        itadGameID: game.itadGameID,
        viewCount: game.viewCount,
        dailyViewCount: game.dailyViewCount
    };
    const result = await gameCollection.updateOne({ _id: game.id }, { $set: gameDocument });
    console.log(`Updated ${result.modifiedCount} document(s)`);
};

async function remove(game) {
    const result = await gameCollection.deleteOne({ _id: game.id });
    console.log(`Deleted ${result.deletedCount} document(s)`);
}

async function removeById(gameId) {
    const result = await gameCollection.deleteOne({ _id: gameId });
    console.log(`Deleted ${result.deletedCount} document(s)`);
}

async function findById(gameId) {
    const id = ObjectId.isValid(gameId) ? new ObjectId(gameId) : gameId;
    const result = await gameCollection.findOne({ _id: id });
    if (result) {
        console.log(`Game found with ID: ${gameId}`);
        return new Game({
            ...result,
            id: result._id
        });
    } else {
        console.log(`No game found with ID: ${gameId}`);
        return null;
    }
}

async function findByPage(pageNumber, pageSize) {
    const pageSkips = (pageNumber - 1) * pageSize;
    const cursor = gameCollection.find().skip(pageSkips).limit(pageSize);
    const results = await cursor.toArray();
    console.log(`Found ${results.length} game(s) on page ${pageNumber}`);
    return results.map(result => new Game({
        ...result,
        id: result._id
    }));
}

async function findByTitle(title) {
    const cursor = gameCollection.find({ title: { $regex: title, $options: "i" } });
    const results = await cursor.toArray();
    console.log(`Found ${results.length} game(s) with title: ${title}`);
    return results.map(result => new Game({
        ...result,
        id: result._id
    }));
}

async function findByGenre(genre) {
    const cursor = gameCollection.find({ genres: genre });
    const results = await cursor.toArray();
    console.log(`Found ${results.length} game(s) with genre: ${genre}`);
    return results.map(result => new Game({
        ...result,
        id: result._id
    }));
}

async function findByGenres(genres) {
    if (!Array.isArray(genres) || genres.length === 0) {
        return [];
    }

    const results = await gameCollection.find(
        { genres: { $in: genres } },
        {
            projection: {
                title: 1,
                genres: 1,
                lowestRegularPriceUSD: 1,
                lowestDiscountedPriceUSD: 1,
                highestDiscountPercent: 1,
                igdbCoverURL: 1,
                viewCount: 1,
                dailyViewCount: 1
            }
        }
    ).toArray();

    return results.map(result => new Game({
        ...result,
        id: result._id
    }));
}

async function findByPlatform(platform) {
    const cursor = gameCollection.find({ platform: { $regex: platform, $options: "i" } });
    const results = await cursor.toArray();
    console.log(`Found ${results.length} game(s) with platform: ${platform}`);
    return results.map(result => new Game({
        ...result,
        id: result._id
    }));
}

async function findByISOCountryCode(countryCode) {
    const cursor = gameCollection.find({ isoCountryCode: { $regex: countryCode, $options: "i" } });
    const results = await cursor.toArray();
    console.log(`Found ${results.length} game(s) with ISO country code: ${countryCode}`);
    return results.map(result => new Game({
        ...result,
        id: result._id
    }));
}

async function findFiltered({ query, sortCriteria, pageNum, limitNum }) {
    const pageSkips = (pageNum - 1) * limitNum;
    const cursor = gameCollection.find(query).sort(sortCriteria).skip(pageSkips).limit(limitNum);
    const results = await cursor.toArray();
    const totalMatches = await gameCollection.countDocuments(query);

    const games = results.map(result => new Game({
        ...result,
        id: result._id
    }));

    return { games, totalMatches };
}

async function findTopByGenre(genre, ranking, limit) {
    const safeLimit = Math.max(1, Math.min(limit || 10, 50));
    const filter = { genres: genre };

    if (ranking === "trending") {
        const results = await gameCollection.aggregate([
            { $match: filter },
            {
                $addFields: {
                    _totalViews: {
                        $convert: {
                            input: "$viewCount",
                            to: "double",
                            onError: 0,
                            onNull: 0
                        }
                    },
                    _dailyViews: {
                        $convert: {
                            input: "$dailyViewCount",
                            to: "double",
                            onError: 0,
                            onNull: 0
                        }
                    }
                }
            },
            {
                $addFields: {
                    _trendingScore: {
                        $cond: [
                            { $gt: ["$_totalViews", 0] },
                            {
                                $multiply: [
                                    { $divide: ["$_dailyViews", "$_totalViews"] },
                                    100
                                ]
                            },
                            0
                        ]
                    }
                }
            },
            { $sort: { _trendingScore: -1, _dailyViews: -1, title: 1 } },
            { $limit: safeLimit },
            { $project: { _totalViews: 0, _dailyViews: 0, _trendingScore: 0 } }
        ]).toArray();

        return results.map(result => new Game({
            ...result,
            id: result._id
        }));
    }

    const sortOptions = {
        cheapest: { lowestDiscountedPriceUSD: 1, title: 1 },
        mostViewed: { viewCount: -1, title: 1 }
    }

    const sort = sortOptions[ranking];
    if (!sort) {
        throw new Error(`Invalid ranking option: ${ranking}`);
    }


    if (ranking === "cheapest") {
        filter.lowestDiscountedPriceUSD = { $ne: null };
    }

    const results = await gameCollection
        .find(filter)
        .sort(sort)
        .limit(safeLimit)
        .toArray();

    return results.map(result => new Game({
        ...result,
        id: result._id
    }));
}

async function getDistinctGenres() {
    const genres = await gameCollection.distinct("genres");
    return genres.filter(Boolean).sort();
}

async function getDistinctPlatforms() {
    const platforms = await gameCollection.distinct("platforms");
    return platforms.filter(Boolean).sort();
}

async function resetDailyViewCounts() {
    const result = await gameCollection.updateMany({}, { $set: { dailyViewCount: 0 } });
    console.log(`Reset daily view counts for ${result.modifiedCount} game(s)`);
}

async function incrementViewCounts(gameId) {
    const id = ObjectId.isValid(gameId) ? new ObjectId(gameId) : gameId;
    await gameCollection.updateOne(
        { _id: id },
        { $inc: { viewCount: 1, dailyViewCount: 1 } }
    );
}

async function getGenreCoverGames() {
    return await gameCollection
        .find(
            {
                igdbCoverURL: { $nin: [null, ""] }
            },
            {
                projection: {
                    title: 1,
                    genres: 1,
                    igdbCoverURL: 1,
                    lowestDiscountedPriceUSD: 1,
                    lowestRegularPriceUSD: 1
                }
            }
        )
        .toArray();
}

module.exports = {
    insert,
    update,
    remove,
    removeById,
    findById,
    findByPage,
    findByTitle,
    findByGenre,
    findByGenres,
    findByPlatform,
    findByISOCountryCode,
    findFiltered,
    findTopByGenre,
    getDistinctGenres,
    getDistinctPlatforms,
    resetDailyViewCounts,
    incrementViewCounts,
    getGenreCoverGames
};