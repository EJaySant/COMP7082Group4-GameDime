import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "module";
import { ObjectId } from "mongodb";

const require = createRequire(import.meta.url);
const { database } = require("../../databaseConnection");

const dealCollection = {
    insertOne: vi.fn(),
    updateOne: vi.fn(),
    deleteOne: vi.fn(),
    deleteMany: vi.fn(),
    find: vi.fn(),
    findOne: vi.fn(),
    aggregate: vi.fn()
};

vi.spyOn(database, "db").mockImplementation(() => ({
    collection: vi.fn(collectionName => {
        if (collectionName === "Deal") {
            return dealCollection;
        }
        throw new Error(`Unexpected collection: ${collectionName}`);
    })
}));

const dealRepository = require("../../repositories/dealRepository");
const { Deal } = require("../../models/deal");

function cursorWith(results) {
    return {
        skip: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        toArray: vi.fn().mockResolvedValue(results)
    };
}

function dealData(overrides = {}) {
    return {
        storefrontID: "storefront-id",
        gameID: "game-id",
        regularPriceUSD: 29.99,
        discountedPriceUSD: 9.99,
        discountPercent: 67,
        cheapSharkDealID: "deal-id",
        cheapSharkStorefrontID: "1",
        cheapSharkThumbnailURL: "https://example.com/thumb.jpg",
        itadGameID: "itad-game-id",
        itadDealID: "itad-deal-id",
        dealUrl: "https://example.com/deal",
        ...overrides
    };
}

describe("dealRepository", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(console, "log").mockImplementation(() => {});
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterAll(() => {
        vi.restoreAllMocks();
    });

    it("insert stores deal fields, assigns the inserted ID, and returns the deal", async () => {
        const deal = dealData();
        dealCollection.insertOne.mockResolvedValue({ insertedId: "deal-document-id" });

        await expect(dealRepository.insert(deal)).resolves.toBe(deal);

        expect(dealCollection.insertOne).toHaveBeenCalledWith(dealData());
        expect(deal.id).toBe("deal-document-id");
    });

    it("update writes deal fields using the deal ID", async () => {
        const deal = dealData({ id: "deal-document-id" });
        dealCollection.updateOne.mockResolvedValue({ modifiedCount: 1 });

        await dealRepository.update(deal);

        expect(dealCollection.updateOne).toHaveBeenCalledWith(
            { _id: "deal-document-id" },
            { $set: dealData() }
        );
    });

    it("remove and removeById delete by their supplied IDs", async () => {
        dealCollection.deleteOne.mockResolvedValue({ deletedCount: 1 });

        await dealRepository.remove({ id: "deal-document-id" });
        await dealRepository.removeById("another-deal-id");

        expect(dealCollection.deleteOne).toHaveBeenNthCalledWith(1, { _id: "deal-document-id" });
        expect(dealCollection.deleteOne).toHaveBeenNthCalledWith(2, { _id: "another-deal-id" });
    });

    it("findByPage applies page skip and size, returning Deal instances", async () => {
        const cursor = cursorWith([{ _id: "deal-document-id", ...dealData() }]);
        dealCollection.find.mockReturnValue(cursor);

        const deals = await dealRepository.findByPage(3, 5);

        expect(dealCollection.find).toHaveBeenCalledWith();
        expect(cursor.skip).toHaveBeenCalledWith(10);
        expect(cursor.limit).toHaveBeenCalledWith(5);
        expect(deals[0]).toBeInstanceOf(Deal);
        expect(deals[0].id).toBe("deal-document-id");
    });

    it("findById returns a Deal instance when found and null otherwise", async () => {
        dealCollection.findOne
            .mockResolvedValueOnce({ _id: "deal-document-id", ...dealData() })
            .mockResolvedValueOnce(null);

        const found = await dealRepository.findById("deal-document-id");
        const missing = await dealRepository.findById("missing-id");

        expect(dealCollection.findOne).toHaveBeenNthCalledWith(1, { _id: "deal-document-id" });
        expect(dealCollection.findOne).toHaveBeenNthCalledWith(2, { _id: "missing-id" });
        expect(found).toBeInstanceOf(Deal);
        expect(found.id).toBe("deal-document-id");
        expect(missing).toBeNull();
    });

    it("findByGameId converts valid ObjectId strings and preserves other IDs", async () => {
        const objectIdString = "507f1f77bcf86cd799439011";
        dealCollection.find
            .mockReturnValueOnce(cursorWith([]))
            .mockReturnValueOnce(cursorWith([]));

        await dealRepository.findByGameId(objectIdString);
        await dealRepository.findByGameId("external-game-id");

        const objectIdQuery = dealCollection.find.mock.calls[0][0];
        expect(objectIdQuery.gameID).toBeInstanceOf(ObjectId);
        expect(objectIdQuery.gameID.toString()).toBe(objectIdString);
        expect(dealCollection.find).toHaveBeenNthCalledWith(2, { gameID: "external-game-id" });
    });

    it("findByStorefrontId filters by storefront ID and maps results", async () => {
        dealCollection.find.mockReturnValue(cursorWith([{ _id: "deal-document-id", ...dealData() }]));

        const deals = await dealRepository.findByStorefrontId("storefront-id");

        expect(dealCollection.find).toHaveBeenCalledWith({ storefrontID: "storefront-id" });
        expect(deals[0]).toBeInstanceOf(Deal);
        expect(deals[0].id).toBe("deal-document-id");
    });

    it("findByMinMaxDiscountedPriceUSD filters inclusively and maps results", async () => {
        dealCollection.find.mockReturnValue(cursorWith([{ _id: "deal-document-id", ...dealData() }]));

        const deals = await dealRepository.findByMinMaxDiscountedPriceUSD(5, 15);

        expect(dealCollection.find).toHaveBeenCalledWith({
            discountedPriceUSD: { $gte: 5, $lte: 15 }
        });
        expect(deals[0]).toBeInstanceOf(Deal);
        expect(deals[0].id).toBe("deal-document-id");
    });

    it("findMinDiscountedPriceByGameIds returns an empty map for no IDs", async () => {
        await expect(dealRepository.findMinDiscountedPriceByGameIds([])).resolves.toEqual(new Map());

        expect(dealCollection.find).not.toHaveBeenCalled();
    });

    it("findMinDiscountedPriceByGameIds deduplicates IDs and returns valid minimum prices", async () => {
        const objectIdString = "507f1f77bcf86cd799439011";
        dealCollection.find.mockReturnValue(cursorWith([
            { gameID: objectIdString, discountedPriceUSD: "8.50" },
            { gameID: objectIdString, discountedPriceUSD: 3.25 },
            { gameID: "external-game-id", discountedPriceUSD: 0 },
            { gameID: "invalid-price", discountedPriceUSD: "N/A" },
            { gameID: "negative-price", discountedPriceUSD: -1 },
            { gameID: null, discountedPriceUSD: 2 },
            { gameID: "missing-price", discountedPriceUSD: null }
        ]));

        const prices = await dealRepository.findMinDiscountedPriceByGameIds([
            objectIdString,
            objectIdString,
            "external-game-id",
            null
        ]);

        const [query, options] = dealCollection.find.mock.calls[0];
        expect(query.gameID.$in).toHaveLength(3);
        expect(query.gameID.$in[0]).toBe(objectIdString);
        expect(query.gameID.$in[1]).toBeInstanceOf(ObjectId);
        expect(query.gameID.$in[1].toString()).toBe(objectIdString);
        expect(query.gameID.$in[2]).toBe("external-game-id");
        expect(options).toEqual({ projection: { gameID: 1, discountedPriceUSD: 1 } });
        expect(prices).toEqual(new Map([
            [objectIdString, 3.25],
            ["external-game-id", 0]
        ]));
    });

    it("removeDuplicateDeals deletes all but the last sorted ID in each duplicate group", async () => {
        const cursor = {
            toArray: vi.fn().mockResolvedValue([
                { docs: ["deal-c", "deal-a", "deal-b"] },
                { docs: ["single-deal"] }
            ])
        };
        dealCollection.aggregate.mockReturnValue(cursor);
        dealCollection.deleteMany.mockResolvedValue({ deletedCount: 2 });

        await dealRepository.removeDuplicateDeals();

        expect(dealCollection.aggregate).toHaveBeenCalledWith([
            {
                $group: {
                    _id: { gameID: "$gameID", storefrontID: "$storefrontID" },
                    count: { $sum: 1 },
                    docs: { $push: "$_id" }
                }
            },
            { $match: { count: { $gt: 1 } } }
        ]);
        expect(dealCollection.deleteMany).toHaveBeenCalledTimes(1);
        expect(dealCollection.deleteMany).toHaveBeenCalledWith({
            _id: { $in: ["deal-a", "deal-b"] }
        });
    });

    it("removeDuplicateDeals logs aggregate failures", async () => {
        dealCollection.aggregate.mockImplementation(() => {
            throw new Error("aggregate failed");
        });

        await dealRepository.removeDuplicateDeals();

        expect(console.error).toHaveBeenCalledWith(
            "Error cleaning up duplicate deals:",
            expect.objectContaining({ message: "aggregate failed" })
        );
    });
});