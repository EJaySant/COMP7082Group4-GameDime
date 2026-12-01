import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { database } = require("../../databaseConnection");

const storefrontCollection = {
    insertOne: vi.fn(),
    updateOne: vi.fn(),
    deleteOne: vi.fn(),
    find: vi.fn(),
    findOne: vi.fn()
};
const storefrontGameCollection = {
    find: vi.fn()
};

vi.spyOn(database, "db").mockImplementation(() => ({
    collection: vi.fn(collectionName => {
        if (collectionName === "Storefront") {
            return storefrontCollection;
        }
        if (collectionName === "StorefrontGame") {
            return storefrontGameCollection;
        }
        throw new Error(`Unexpected collection: ${collectionName}`);
    })
}));

const storefrontRepository = require("../../repositories/storefrontRepository");
const { Storefront } = require("../../models/storefront");

function cursorWith(results) {
    return { toArray: vi.fn().mockResolvedValue(results) };
}

describe("storefrontRepository", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(console, "log").mockImplementation(() => {});
    });

    afterAll(() => {
        vi.restoreAllMocks();
    });

    it("insert stores storefront fields, assigns the inserted ID, and returns the storefront", async () => {
        const storefront = new Storefront({
            name: "Steam",
            cheapSharkStorefrontID: "1"
        });
        const insertedId = "storefront-id";
        storefrontCollection.insertOne.mockResolvedValue({ insertedId });

        await expect(storefrontRepository.insert(storefront)).resolves.toBe(storefront);

        expect(storefrontCollection.insertOne).toHaveBeenCalledWith({
            name: "Steam",
            cheapSharkStorefrontID: "1"
        });
        expect(storefront.id).toBe(insertedId);
    });

    it("update writes storefront fields using its ID", async () => {
        const storefront = new Storefront({
            id: "storefront-id",
            name: "GOG",
            cheapSharkStorefrontID: "2"
        });
        storefrontCollection.updateOne.mockResolvedValue({ modifiedCount: 1 });

        await storefrontRepository.update(storefront);

        expect(storefrontCollection.updateOne).toHaveBeenCalledWith(
            { _id: "storefront-id" },
            { $set: { name: "GOG", cheapSharkStorefrontID: "2" } }
        );
    });

    it("remove deletes the storefront by its ID", async () => {
        storefrontCollection.deleteOne.mockResolvedValue({ deletedCount: 1 });

        await storefrontRepository.remove({ id: "storefront-id" });

        expect(storefrontCollection.deleteOne).toHaveBeenCalledWith({ _id: "storefront-id" });
    });

    it("removeById deletes the storefront by the supplied ID", async () => {
        storefrontCollection.deleteOne.mockResolvedValue({ deletedCount: 1 });

        await storefrontRepository.removeById("storefront-id");

        expect(storefrontCollection.deleteOne).toHaveBeenCalledWith({ _id: "storefront-id" });
    });

    it("findAll returns Storefront instances with IDs mapped from MongoDB documents", async () => {
        storefrontCollection.find.mockReturnValue(cursorWith([
            { _id: "storefront-id", name: "Steam", cheapSharkStorefrontID: "1" }
        ]));

        const storefronts = await storefrontRepository.findAll();

        expect(storefrontCollection.find).toHaveBeenCalledWith();
        expect(storefronts).toHaveLength(1);
        expect(storefronts[0]).toBeInstanceOf(Storefront);
        expect(storefronts[0]).toMatchObject({
            id: "storefront-id",
            name: "Steam",
            cheapSharkStorefrontID: "1"
        });
    });

    it("findById returns a Storefront instance or null when no document exists", async () => {
        storefrontCollection.findOne
            .mockResolvedValueOnce({
                _id: "storefront-id",
                name: "Steam",
                cheapSharkStorefrontID: "1"
            })
            .mockResolvedValueOnce(null);

        const found = await storefrontRepository.findById("storefront-id");
        const missing = await storefrontRepository.findById("missing-id");

        expect(storefrontCollection.findOne).toHaveBeenNthCalledWith(1, { _id: "storefront-id" });
        expect(storefrontCollection.findOne).toHaveBeenNthCalledWith(2, { _id: "missing-id" });
        expect(found).toBeInstanceOf(Storefront);
        expect(found.id).toBe("storefront-id");
        expect(missing).toBeNull();
    });

    it("findByName searches case-insensitively and maps results to Storefront instances", async () => {
        storefrontCollection.find.mockReturnValue(cursorWith([
            { _id: "storefront-id", name: "Steam", cheapSharkStorefrontID: "1" }
        ]));

        const storefronts = await storefrontRepository.findByName("ste");

        expect(storefrontCollection.find).toHaveBeenCalledWith({
            name: { $regex: "ste", $options: "i" }
        });
        expect(storefronts[0]).toBeInstanceOf(Storefront);
        expect(storefronts[0].id).toBe("storefront-id");
    });

    it("findByPlatform queries by platform and maps results to Storefront instances", async () => {
        storefrontCollection.find.mockReturnValue(cursorWith([
            { _id: "storefront-id", name: "Steam", cheapSharkStorefrontID: "1" }
        ]));

        const storefronts = await storefrontRepository.findByPlatform("PC");

        expect(storefrontCollection.find).toHaveBeenCalledWith({ platforms: "PC" });
        expect(storefronts[0]).toBeInstanceOf(Storefront);
        expect(storefronts[0].id).toBe("storefront-id");
    });

    it("findByIsoCountryCode searches case-insensitively and maps results", async () => {
        storefrontCollection.find.mockReturnValue(cursorWith([
            { _id: "storefront-id", name: "Steam", cheapSharkStorefrontID: "1" }
        ]));

        const storefronts = await storefrontRepository.findByIsoCountryCode("ca");

        expect(storefrontCollection.find).toHaveBeenCalledWith({
            isoCountryCode: { $regex: "ca", $options: "i" }
        });
        expect(storefronts[0]).toBeInstanceOf(Storefront);
        expect(storefronts[0].id).toBe("storefront-id");
    });

    it("findByGameId finds linked storefronts and maps results", async () => {
        storefrontGameCollection.find.mockReturnValue(cursorWith([
            { gameId: "game-id", storefrontId: "storefront-id" },
            { gameId: "game-id", storefrontId: "another-storefront-id" }
        ]));
        storefrontCollection.find.mockReturnValue(cursorWith([
            { _id: "storefront-id", name: "Steam", cheapSharkStorefrontID: "1" }
        ]));

        const storefronts = await storefrontRepository.findByGameId("game-id");

        expect(storefrontGameCollection.find).toHaveBeenCalledWith({ gameId: "game-id" });
        expect(storefrontCollection.find).toHaveBeenCalledWith({
            _id: { $in: ["storefront-id", "another-storefront-id"] }
        });
        expect(storefronts[0]).toBeInstanceOf(Storefront);
        expect(storefronts[0].id).toBe("storefront-id");
    });
});