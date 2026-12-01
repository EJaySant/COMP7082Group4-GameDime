import { describe, it, expect, vi, beforeEach } from "vitest";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const dealRepository = require("../../repositories/dealRepository");
const gameManager = require("../../managers/gameManager");
const storefrontManager = require("../../managers/storefrontManager");
const dealManager = require("../../managers/dealManager");

describe("dealManager", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    describe("pickCheapestDeal", () => {
        it("returns null for empty or non-numeric deals", () => {
            expect(dealManager.pickCheapestDeal([])).toBeNull();
            expect(dealManager.pickCheapestDeal([{ discountedPriceUSD: "N/A" }])).toBeNull();
        });

        it("selects the lowest discountedPriceUSD across plain deals and { deal } wrappers", () => {
            const deals = [
                { id: "d1", discountedPriceUSD: 19.99 },
                { deal: { id: "d2", discountedPriceUSD: "7.87" } },
                { id: "d3", discountedPriceUSD: 12.5 }
            ];

            const cheapest = dealManager.pickCheapestDeal(deals);
            expect(cheapest).toEqual({ id: "d2", discountedPriceUSD: "7.87" });
        });
    });

    describe("getDealsForGame", () => {
        it("pairs each deal with its matching storefront or null", async () => {
            vi.spyOn(dealRepository, "findByGameId").mockResolvedValue([
                { id: "deal-1", gameID: "game-1", storefrontID: "sf-1", discountedPriceUSD: 9.99 },
                { id: "deal-2", gameID: "game-1", storefrontID: "sf-missing", discountedPriceUSD: 4.99 }
            ]);
            vi.spyOn(storefrontManager, "getAllStorefronts").mockResolvedValue([
                { id: "sf-1", name: "Steam" }
            ]);

            const result = await dealManager.getDealsForGame("game-1");
            expect(result).toEqual([
                {
                    deal: { id: "deal-1", gameID: "game-1", storefrontID: "sf-1", discountedPriceUSD: 9.99 },
                    storefront: { id: "sf-1", name: "Steam" }
                },
                {
                    deal: { id: "deal-2", gameID: "game-1", storefrontID: "sf-missing", discountedPriceUSD: 4.99 },
                    storefront: null
                }
            ]);
        });
    });

    describe("getDiscoverDeals", () => {
        it("returns empty array for unsupported tab names", async () => {
            const result = await dealManager.getDiscoverDeals("invalid-tab");
            expect(result).toEqual([]);
        });

        it("formats free tab deals with price 0.00 and matching game/storefront metadata", async () => {
            vi.spyOn(dealRepository, "findByPage").mockResolvedValue([
                {
                    gameID: "g1",
                    storefrontID: "s1",
                    discountedPriceUSD: 0,
                    discountPercent: 100,
                    cheapSharkDealID: "cs-deal-1",
                    cheapSharkThumbnailURL: "https://example.com/thumb.jpg"
                }
            ]);
            vi.spyOn(gameManager, "getGames").mockResolvedValue([
                { id: "g1", cheapSharkGameID: "cs-1", title: "Free Quest", igdbCoverURL: "https://example.com/igdb.jpg" }
            ]);
            vi.spyOn(storefrontManager, "getAllStorefronts").mockResolvedValue([
                { id: "s1", cheapSharkStorefrontID: "1", name: "Steam" }
            ]);

            const items = await dealManager.getDiscoverDeals("free", 10);
            expect(items).toEqual([
                {
                    gameID: "cs-1",
                    title: "Free Quest",
                    thumbnail: "https://example.com/thumb.jpg",
                    cheapestPrice: "0.00",
                    storeID: "1",
                    storeName: "Steam",
                    dealID: "cs-deal-1",
                    dealUrl: "https://www.cheapshark.com/redirect?dealID=cs-deal-1"
                }
            ]);
        });
    });
});