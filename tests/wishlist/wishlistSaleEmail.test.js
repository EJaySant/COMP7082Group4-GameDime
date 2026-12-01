const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const wishlistManager = require("../../managers/wishlistManager");
const userRepository = require("../../repositories/userRepository");
const emailManager = require("../../managers/emailManager");

describe("WishlistManager - sale email notifications", () => {
    let originalIsGameInWishlist;
    let originalAddWishlistItem;
    let originalGetWishlistByUserId;
    let originalGetUsersWithWishlists;
    let originalSendWishlistSaleEmail;

    beforeEach(() => {
        originalIsGameInWishlist = userRepository.isGameInWishlist;
        originalAddWishlistItem = userRepository.addWishlistItem;
        originalGetWishlistByUserId = userRepository.getWishlistByUserId;
        originalGetUsersWithWishlists = userRepository.getUsersWithWishlists;
        originalSendWishlistSaleEmail = emailManager.sendWishlistSaleEmail;
    });

    afterEach(() => {
        userRepository.isGameInWishlist = originalIsGameInWishlist;
        userRepository.addWishlistItem = originalAddWishlistItem;
        userRepository.getWishlistByUserId = originalGetWishlistByUserId;
        userRepository.getUsersWithWishlists = originalGetUsersWithWishlists;
        emailManager.sendWishlistSaleEmail = originalSendWishlistSaleEmail;
    });

    it("notifies users with wishlisted games on sale during a passive background scan", async () => {
        const calls = [];

        userRepository.getUsersWithWishlists = async () => [
            {
                userId: "user-passive-1",
                wishlist: [
                    {
                        id: "game-101",
                        title: "Steamworld Dig 2 + Steamworld Dig",
                        price: 1.99,
                        originalPrice: 19.99,
                        discount: "-90%"
                    },
                    {
                        id: "game-102",
                        title: "Full Price Game",
                        price: 39.99,
                        originalPrice: 39.99,
                        discount: null
                    }
                ]
            },
            {
                userId: "user-passive-2",
                wishlist: [
                    {
                        id: "game-103",
                        title: "No Sale Game",
                        price: 24.99,
                        originalPrice: 24.99,
                        discount: null
                    }
                ]
            }
        ];

        emailManager.sendWishlistSaleEmail = async (userId, gameIds) => {
            calls.push({ userId, gameIds });
            return { messageId: "passive-msg-1" };
        };

        const results = await wishlistManager.notifyAllUsersOnSale();

        assert.deepEqual(calls, [
            { userId: "user-passive-1", gameIds: ["game-101"] }
        ]);
        assert.equal(results.length, 2);
        assert.equal(results[0].sent, true);
        assert.equal(results[1].sent, false);
    });

    it("sends a sale email when toggling on a discounted game and avoids duplicate emails for the same sale", async () => {
        let sendCount = 0;
        let lastCall = null;

        const discountedWishlist = [
            {
                id: "game-202",
                title: "Flotsam",
                price: 0,
                originalPrice: 19.99,
                discount: "-100%"
            }
        ];

        userRepository.isGameInWishlist = async () => false;
        userRepository.addWishlistItem = async () => {};
        userRepository.getWishlistByUserId = async () => discountedWishlist;
        emailManager.sendWishlistSaleEmail = async (userId, gameIds) => {
            sendCount += 1;
            lastCall = { userId, gameIds };
            return { messageId: `msg-${sendCount}` };
        };

        await wishlistManager.toggleItem("user-db-id-2", discountedWishlist[0]);
        assert.equal(sendCount, 1);
        assert.deepEqual(lastCall, {
            userId: "user-db-id-2",
            gameIds: ["game-202"]
        });

        await wishlistManager.getWishlist("user-db-id-2");
        assert.equal(sendCount, 1);
    });

    it("does not fail wishlist retrieval if sendWishlistSaleEmail throws an error", async () => {
        const items = [
            {
                id: "game-404",
                title: "Discounted Game",
                price: 9.99,
                originalPrice: 29.99,
                discount: "-67%"
            }
        ];

        userRepository.getWishlistByUserId = async () => items;
        emailManager.sendWishlistSaleEmail = async () => {
            throw new Error("SMTP connection failed");
        };

        const result = await wishlistManager.getWishlist("user-db-id-4");
        assert.deepEqual(result, items);
    });
});