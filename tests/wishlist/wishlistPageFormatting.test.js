const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const wishlistController = require("../../controllers/wishlistController");
const wishlistManager = require("../../managers/wishlistManager");

function createMockRes() {
    const res = {
        statusCode: 200,
        renderedView: null,
        renderedLocals: null,
        jsonBody: null,
        status(code) {
            res.statusCode = code;
            return res;
        },
        render(view, locals) {
            res.renderedView = view;
            res.renderedLocals = locals;
            return res;
        },
        json(payload) {
            res.jsonBody = payload;
            return res;
        }
    };
    return res;
}

describe("WishlistController - page & API formatting", () => {
    let originalGetWishlist;
    let originalToggleItem;

    beforeEach(() => {
        originalGetWishlist = wishlistManager.getWishlist;
        originalToggleItem = wishlistManager.toggleItem;
    });

    afterEach(() => {
        wishlistManager.getWishlist = originalGetWishlist;
        wishlistManager.toggleItem = originalToggleItem;
    });

    describe("getWishlistPage", () => {
        it("passes isLoggedIn: false and signedin: false when session has no user", () => {
            const req = { session: {} };
            const res = createMockRes();

            wishlistController.getWishlistPage(req, res);

            assert.equal(res.renderedView, "wishlist");
            assert.deepEqual(res.renderedLocals, {
                isLoggedIn: false,
                signedin: false
            });
        });

        it("passes isLoggedIn: true and signedin: true when userId or username is in session", () => {
            const req = { session: { userId: "user-1", username: "DotComma" } };
            const res = createMockRes();

            wishlistController.getWishlistPage(req, res);

            assert.equal(res.renderedView, "wishlist");
            assert.deepEqual(res.renderedLocals, {
                isLoggedIn: true,
                signedin: true
            });
        });
    });

    describe("getWishlist", () => {
        it("returns 401 when unauthenticated", async () => {
            const req = { session: {} };
            const res = createMockRes();

            await wishlistController.getWishlist(req, res);

            assert.equal(res.statusCode, 401);
            assert.deepEqual(res.jsonBody, {
                message: "You need to log in to view your wishlist."
            });
        });

        it("returns 200 with formatted wishlist items for an authenticated user", async () => {
            const wishlistItems = [
                {
                    id: "135944",
                    title: "Flotsam",
                    platform: "PC game",
                    store: "Storefront",
                    price: 0,
                    originalPrice: 0,
                    discount: "-100%",
                    dealUrl: "/game-deals/135944",
                    igdbCoverURL: "https://images.igdb.com/igdb/image/upload/t_1080p/co2du0.jpg",
                    imageText: "FLOT",
                    dateAdded: "2026-11-29"
                }
            ];

            wishlistManager.getWishlist = async () => wishlistItems;

            const req = { session: { userId: "user-1" } };
            const res = createMockRes();

            await wishlistController.getWishlist(req, res);

            assert.equal(res.statusCode, 200);
            assert.deepEqual(res.jsonBody, { wishlist: wishlistItems });
        });
    });

    describe("toggleWishlistItem", () => {
        it("returns 401 when unauthenticated", async () => {
            const req = { session: {}, body: { id: "135944" } };
            const res = createMockRes();

            await wishlistController.toggleWishlistItem(req, res);

            assert.equal(res.statusCode, 401);
            assert.deepEqual(res.jsonBody, {
                message: "You need to log in to manage your wishlist."
            });
        });

        it("returns 400 when toggleItem throws a validation error", async () => {
            wishlistManager.toggleItem = async () => {
                throw new Error("Game ID is required.");
            };

            const req = { session: { userId: "user-1" }, body: {} };
            const res = createMockRes();

            await wishlistController.toggleWishlistItem(req, res);

            assert.equal(res.statusCode, 400);
            assert.deepEqual(res.jsonBody, { message: "Game ID is required." });
        });

        it("returns 200 with toggle result when valid", async () => {
            const mockResult = {
                wishlisted: true,
                wishlist: [{ id: "135944", title: "Flotsam" }]
            };
            wishlistManager.toggleItem = async () => mockResult;

            const req = {
                session: { userId: "user-1" },
                body: { id: "135944", title: "Flotsam" }
            };
            const res = createMockRes();

            await wishlistController.toggleWishlistItem(req, res);

            assert.equal(res.statusCode, 200);
            assert.deepEqual(res.jsonBody, mockResult);
        });
    });
});