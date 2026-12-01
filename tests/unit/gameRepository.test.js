import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "module";
import { ObjectId } from "mongodb";

const require = createRequire(import.meta.url);
const { database } = require("../../databaseConnection");

const gameCollection = {
    insertOne: vi.fn(),
    updateOne: vi.fn(),
    deleteOne: vi.fn(),
    find: vi.fn(),
    findOne: vi.fn(),
    countDocuments: vi.fn(),
    distinct: vi.fn()
};

vi.spyOn(database, "db").mockImplementation(() => ({
    collection: vi.fn(collectionName => {
        if (collectionName === "Game") {
            return gameCollection;
        }
        throw new Error(`Unexpected collection: ${collectionName}`);
    })
}));

const gameRepository = require("../../repositories/gameRepository");
const { Game } = require("../../models/game");

function cursorWith(results) {
    return {
        sort: vi.fn().mockReturnThis(),
        skip: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        toArray: vi.fn().mockResolvedValue(results)
    };
}

function gameData(overrides = {}) {
    return {
        title: "Test Adventure",
        genres: ["Adventure"],
        lowestRegularPriceUSD: 39.99,
        lowestDiscountedPriceUSD: 19.99,
        lrpStorefrontID: "regular-storefront",
        highestDiscountPercent: 50,
        hdpStorefrontID: "discount-storefront",
        description: "A test game.",
        companies: ["Example Studio"],
        platforms: ["PC"],
        isoCountryCodes: ["US"],
        releaseDateUnixTimestamp: 1700000000,
        igdbGameID: "igdb-id",
        igdbCoverURL: "https://example.com/cover.jpg",
        cheapSharkGameID: "cheapshark-id",
        itadGameID: "itad-id",
        ...overrides
    };
}

describe("gameRepository", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(console, "log").mockImplementation(() => {});
    });

    afterAll(() => {
        vi.restoreAllMocks();
    });

    it("insert stores game fields, assigns the inserted ID, and returns the game", async () => {
        const game = gameData();
        gameCollection.insertOne.mockResolvedValue({ insertedId: "game-document-id" });

        await expect(gameRepository.insert(game)).resolves.toBe(game);

        expect(gameCollection.insertOne).toHaveBeenCalledWith(gameData());
        expect(game.id).toBe("game-document-id");
    });

    it("update writes game fields using the game ID", async () => {
        const game = gameData({ id: "game-document-id" });
        gameCollection.updateOne.mockResolvedValue({ modifiedCount: 1 });

        await gameRepository.update(game);

        expect(gameCollection.updateOne).toHaveBeenCalledWith(
            { _id: "game-document-id" },
            { $set: gameData() }
        );
    });

    it("remove and removeById delete by their supplied IDs", async () => {
        gameCollection.deleteOne.mockResolvedValue({ deletedCount: 1 });

        await gameRepository.remove({ id: "game-document-id" });
        await gameRepository.removeById("another-game-id");

        expect(gameCollection.deleteOne).toHaveBeenNthCalledWith(1, { _id: "game-document-id" });
        expect(gameCollection.deleteOne).toHaveBeenNthCalledWith(2, { _id: "another-game-id" });
    });

    it("findById converts valid ObjectId strings and returns a Game instance", async () => {
        const objectIdString = "507f1f77bcf86cd799439011";
        gameCollection.findOne.mockResolvedValue({ _id: new ObjectId(objectIdString), ...gameData() });

        const game = await gameRepository.findById(objectIdString);

        const query = gameCollection.findOne.mock.calls[0][0];
        expect(query._id).toBeInstanceOf(ObjectId);
        expect(query._id.toString()).toBe(objectIdString);
        expect(game).toBeInstanceOf(Game);
        expect(game.id.toString()).toBe(objectIdString);
    });

    it("findById preserves non-ObjectId strings and returns null when missing", async () => {
        gameCollection.findOne.mockResolvedValue(null);

        const result = await gameRepository.findById("external-game-id");

        expect(gameCollection.findOne).toHaveBeenCalledWith({ _id: "external-game-id" });
        expect(result).toBeNull();
    });

    it("findByPage applies page offset and size, returning Game instances", async () => {
        const cursor = cursorWith([{ _id: "game-document-id", ...gameData() }]);
        gameCollection.find.mockReturnValue(cursor);

        const games = await gameRepository.findByPage(3, 5);

        expect(gameCollection.find).toHaveBeenCalledWith();
        expect(cursor.skip).toHaveBeenCalledWith(10);
        expect(cursor.limit).toHaveBeenCalledWith(5);
        expect(games[0]).toBeInstanceOf(Game);
        expect(games[0].id).toBe("game-document-id");
    });

    it.each([
        ["findByTitle", "Test", { title: { $regex: "Test", $options: "i" } }],
        ["findByGenre", "Adventure", { genres: "Adventure" }],
        ["findByPlatform", "PC", { platform: { $regex: "PC", $options: "i" } }],
        ["findByISOCountryCode", "us", { isoCountryCode: { $regex: "us", $options: "i" } }]
    ])("%s applies its search filter and maps results", async (method, value, expectedQuery) => {
        gameCollection.find.mockReturnValue(cursorWith([{ _id: "game-document-id", ...gameData() }]));

        const games = await gameRepository[method](value);

        expect(gameCollection.find).toHaveBeenCalledWith(expectedQuery);
        expect(games[0]).toBeInstanceOf(Game);
        expect(games[0].id).toBe("game-document-id");
    });

    it("findFiltered applies filtering, sorting, pagination, and returns the total match count", async () => {
        const query = { genres: "Adventure" };
        const sortCriteria = { lowestDiscountedPriceUSD: 1 };
        const cursor = cursorWith([{ _id: "game-document-id", ...gameData() }]);
        gameCollection.find.mockReturnValue(cursor);
        gameCollection.countDocuments.mockResolvedValue(7);

        const result = await gameRepository.findFiltered({
            query,
            sortCriteria,
            pageNum: 2,
            limitNum: 5
        });

        expect(gameCollection.find).toHaveBeenCalledWith(query);
        expect(cursor.sort).toHaveBeenCalledWith(sortCriteria);
        expect(cursor.skip).toHaveBeenCalledWith(5);
        expect(cursor.limit).toHaveBeenCalledWith(5);
        expect(gameCollection.countDocuments).toHaveBeenCalledWith(query);
        expect(result).toEqual({
            games: [expect.objectContaining({ id: "game-document-id", title: "Test Adventure" })],
            totalMatches: 7
        });
        expect(result.games[0]).toBeInstanceOf(Game);
    });

    it("getDistinctGenres and getDistinctPlatforms remove empty values and sort results", async () => {
        gameCollection.distinct
            .mockResolvedValueOnce(["RPG", "", "Action", null])
            .mockResolvedValueOnce(["PC", "PlayStation", "PC"]);

        await expect(gameRepository.getDistinctGenres()).resolves.toEqual(["Action", "RPG"]);
        await expect(gameRepository.getDistinctPlatforms()).resolves.toEqual([
            "PC",
            "PC",
            "PlayStation"
        ]);

        expect(gameCollection.distinct).toHaveBeenNthCalledWith(1, "genres");
        expect(gameCollection.distinct).toHaveBeenNthCalledWith(2, "platforms");
    });

    it("getGenreCoverGames returns documents matching the cover projection", async () => {
        const results = [{ _id: "game-document-id", title: "Test Adventure" }];
        const cursor = cursorWith(results);
        gameCollection.find.mockReturnValue(cursor);

        await expect(gameRepository.getGenreCoverGames()).resolves.toBe(results);

        expect(gameCollection.find).toHaveBeenCalledWith(
            { igdbCoverURL: { $nin: [null, ""] } },
            {
                projection: {
                    title: 1,
                    genres: 1,
                    igdbCoverURL: 1,
                    lowestDiscountedPriceUSD: 1,
                    lowestRegularPriceUSD: 1
                }
            }
        );
    });
});