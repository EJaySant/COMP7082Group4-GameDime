const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const wishlistManager = require("../../managers/wishlistManager");
const userRepository = require("../../repositories/userRepository");

describe("WishlistManager - database input & normalization", () => {
    let originalIsGameInWishlist;
    let originalAddWishlistItem;
    let originalRemoveWishlistItem;
    let originalGetWishlistByUserId;

    beforeEach(() => {
        originalIsGameInWishlist = userRepository.isGameInWishlist;
        originalAddWishlistItem = userRepository.addWishlistItem;
        originalRemoveWishlistItem = userRepository.removeWishlistItem;
        originalGetWishlistByUserId = userRepository.getWishlistByUserId;
    });

    afterEach(() => {
        userRepository.isGameInWishlist = originalIsGameInWishlist;
        userRepository.addWishlistItem = originalAddWishlistItem;
        userRepository.removeWishlistItem = originalRemoveWishlistItem;
        userRepository.getWishlistByUserId = originalGetWishlistByUserId;
    });

    describe("normalizeGame", () => {
        it("normalizes game fields, discount string, price 0, and imageText fallback", () => {
            const normalized = wishlistManager.normalizeGame({
                id: "135944",
                title: "Flotsam",
                store: "Storefront",
                price: 0,
                originalPrice: 0,
                highestDiscountPercent: 100,
                dealUrl: "/game-deals/135944",
                igdbCoverURL: "https://images.igdb.com/igdb/image/upload/t_1080p/co2du0.jpg"
            });

            assert.equal(normalized.id, "135944");
            assert.equal(normalized.title, "Flotsam");
            assert.equal(normalized.platform, "PC game");
            assert.equal(normalized.store, "Storefront");
            assert.equal(normalized.price, 0);
            assert.equal(normalized.originalPrice, 0);
            assert.equal(normalized.discount, "-100%");
            assert.equal(normalized.dealUrl, "/game-deals/135944");
            assert.equal(
                normalized.igdbCoverURL,
                "https://images.igdb.com/igdb/image/upload/t_1080p/co2du0.jpg"
            );
            assert.equal(normalized.imageText, "FLOT");
            assert.match(normalized.dateAdded, /^\d{4}-\d{2}-\d{2}$/);
        });

        it("throws when no game ID is provided", () => {
            assert.throws(
                () => wishlistManager.normalizeGame({ title: "Missing ID" }),
                { message: "Game ID is required." }
            );
        });
    });

    describe("toggleItem", () => {
        it("adds a normalized item when not already in the user's wishlist", async () => {
            const updatedList = [{ id: "205625", title: "Steamworld Dig 2 + Steamworld Dig" }];
            let capturedUserId = null;
            let capturedItem = null;

            userRepository.isGameInWishlist = async () => false;
            userRepository.addWishlistItem = async (userId, item) => {
                capturedUserId = userId;
                capturedItem = item;
            };
            userRepository.getWishlistByUserId = async () => updatedList;

            const result = await wishlistManager.toggleItem("user-1", {
                id: "205625",
                title: "Steamworld Dig 2 + Steamworld Dig",
                store: "GOG",
                price: 1.99,
                originalPrice: 19.99,
                discount: "-90%"
            });

            assert.equal(capturedUserId, "user-1");
            assert.equal(capturedItem.id, "205625");
            assert.equal(capturedItem.title, "Steamworld Dig 2 + Steamworld Dig");
            assert.equal(capturedItem.store, "GOG");
            assert.equal(capturedItem.price, 1.99);
            assert.equal(capturedItem.originalPrice, 19.99);
            assert.equal(capturedItem.discount, "-90%");
            assert.equal(capturedItem.dealUrl, "/game-deals/205625");
            assert.deepEqual(result, {
                wishlisted: true,
                wishlist: updatedList
            });
        });

        it("removes the item when it is already in the user's wishlist", async () => {
            let removedArgs = null;

            userRepository.isGameInWishlist = async () => true;
            userRepository.removeWishlistItem = async (userId, gameId) => {
                removedArgs = { userId, gameId };
            };
            userRepository.getWishlistByUserId = async () => [];

            const result = await wishlistManager.toggleItem("user-1", { id: "205625" });

            assert.deepEqual(removedArgs, { userId: "user-1", gameId: "205625" });
            assert.deepEqual(result, {
                wishlisted: false,
                wishlist: []
            });
        });

        it("rejects when userId or game payload is invalid", async () => {
            await assert.rejects(
                () => wishlistManager.toggleItem("", { id: "205625" }),
                { message: "User ID is required." }
            );

            await assert.rejects(
                () => wishlistManager.toggleItem("user-1", null),
                { message: "Valid game data is required." }
            );
        });
    });
});