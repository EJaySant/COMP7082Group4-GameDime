/**
 * Manager for normalizing wishlist items, querying/toggling wishlists, and triggering sale notifications.
 *
 * Responsibilities:
 * - Normalizes incoming game payloads into consistent wishlist entries with pricing, platform, store, and deal URL fields.
 * - Retrieves user wishlists and toggles items on/off via `userRepository`.
 * - Detects discounted items, deduplicates sent sale signatures per user in memory, triggers `emailManager`, and schedules periodic checks.
 *
 * Dependencies: ../repositories/userRepository, ./emailManager
 * Used by: ../controllers/wishlistController, ../server.js, ../tests/wishlist/
 */
const userRepository = require("../repositories/userRepository");
const emailManager = require("./emailManager");

const notifiedSalesByUser = new Map();

function isGameOnSale(item) {
    if (!item || typeof item !== "object") return false;

    const price = Number(item.price);
    const originalPrice = Number(item.originalPrice);
    const hasPriceDrop =
        !Number.isNaN(price) &&
        !Number.isNaN(originalPrice) &&
        originalPrice > 0 &&
        price < originalPrice;

    const hasDiscountLabel =
        typeof item.discount === "string" &&
        item.discount.trim() !== "" &&
        item.discount.trim() !== "0%" &&
        item.discount.trim() !== "-0%";

    const hasHighestDiscount =
        item.highestDiscountPercent != null &&
        Number(item.highestDiscountPercent) > 0;

    return hasPriceDrop || hasDiscountLabel || hasHighestDiscount;
}

function getSaleSignature(item) {
    return `${item.discount || ""}|${item.price ?? ""}|${item.originalPrice ?? ""}`;
}

class WishlistManager {
    normalizeGame(game) {
        const gameId = String(game.id ?? game.gameID ?? game.gameId ?? game._id ?? "").trim();
        if (!gameId) {
            throw new Error("Game ID is required.");
        }

        const dealUrl = typeof game.dealUrl === "string" && game.dealUrl.startsWith("/game-deals/")
            ? game.dealUrl
            : `/game-deals/${encodeURIComponent(gameId)}`;

        const rawCurrentPrice = game.lowestDiscountedPriceUSD ?? game.price ?? game.lowestRegularPriceUSD ?? 0;
        const rawOriginalPrice = game.lowestRegularPriceUSD ?? game.originalPrice ?? rawCurrentPrice;

        const price = Number(rawCurrentPrice);
        const originalPrice = Number(rawOriginalPrice);

        let discount = game.discount ?? null;
        if (!discount && game.highestDiscountPercent != null && Number(game.highestDiscountPercent) > 0) {
            const pct = Math.round(Number(game.highestDiscountPercent));
            discount = `-${pct}%`;
        }

        const platform = Array.isArray(game.platforms)
            ? (game.platforms[0] || "PC game")
            : (game.platform || "PC game");

        const store = String(game.store ?? game.hdpStorefrontID ?? game.lrpStorefrontID ?? "Storefront");

        return {
            id: gameId,
            title: game.title || "Untitled Game",
            platform,
            store,
            price: Number.isNaN(price) ? 0 : price,
            originalPrice: Number.isNaN(originalPrice) ? 0 : originalPrice,
            discount,
            dealUrl,
            igdbCoverURL: game.igdbCoverURL || null,
            imageText:
                game.imageText ||
                (game.title ? game.title.slice(0, 4).toUpperCase() : "GAME"),
            dateAdded: game.dateAdded || new Date().toISOString().slice(0, 10)
        };
    }

    async notifyOnSaleGames(userId, wishlistItems = []) {
        if (!userId || !Array.isArray(wishlistItems) || wishlistItems.length === 0) {
            return null;
        }

        const userKey = String(userId);
        let userSentMap = notifiedSalesByUser.get(userKey);
        if (!userSentMap) {
            userSentMap = new Map();
            notifiedSalesByUser.set(userKey, userSentMap);
        }

        const newlyDiscountedIds = [];
        for (const item of wishlistItems) {
            if (!item || !item.id || !isGameOnSale(item)) continue;

            const id = String(item.id);
            const sig = getSaleSignature(item);
            if (userSentMap.get(id) !== sig) {
                newlyDiscountedIds.push(id);
                userSentMap.set(id, sig);
            }
        }

        if (newlyDiscountedIds.length === 0) {
            return null;
        }

        try {
            return await emailManager.sendWishlistSaleEmail(userId, newlyDiscountedIds);
        } catch (err) {
            console.error("Failed to send wishlist sale email:", err.message);
            return null;
        }
    }

    async checkAndNotifyWishlistSales(userId) {
        if (!userId) {
            throw new Error("User ID is required.");
        }
        const wishlist = await userRepository.getWishlistByUserId(userId);
        return await this.notifyOnSaleGames(userId, wishlist);
    }

    async notifyAllUsersOnSale() {
        if (typeof userRepository.getUsersWithWishlists !== "function") {
            return [];
        }

        const users = await userRepository.getUsersWithWishlists();
        const results = [];

        for (const entry of users) {
            const info = await this.notifyOnSaleGames(entry.userId, entry.wishlist);
            results.push({ userId: entry.userId, sent: Boolean(info), info });
        }

        return results;
    }

    notifyPeriodicallyHours(hours = 24) {
        const intervalMs = Math.max(1, Number(hours) || 24) * 60 * 60 * 1000;
        const timer = setInterval(() => {
            this.notifyAllUsersOnSale().catch((err) => {
                console.error("Error in periodic wishlist sale scan:", err);
            });
        }, intervalMs);

        if (typeof timer.unref === "function") {
            timer.unref();
        }

        return timer;
    }

    async getWishlist(userId) {
        if (!userId) {
            throw new Error("User ID is required.");
        }
        const wishlist = await userRepository.getWishlistByUserId(userId);
        await this.notifyOnSaleGames(userId, wishlist);
        return wishlist;
    }

    async toggleItem(userId, rawGame) {
        if (!userId) {
            throw new Error("User ID is required.");
        }
        if (!rawGame || typeof rawGame !== "object") {
            throw new Error("Valid game data is required.");
        }

        const normalizedGame = this.normalizeGame(rawGame);
        const alreadySaved = await userRepository.isGameInWishlist(userId, normalizedGame.id);

        if (alreadySaved) {
            await userRepository.removeWishlistItem(userId, normalizedGame.id);
            const wishlist = await userRepository.getWishlistByUserId(userId);
            return { wishlisted: false, wishlist };
        } else {
            await userRepository.addWishlistItem(userId, normalizedGame);
            const wishlist = await userRepository.getWishlistByUserId(userId);
            await this.notifyOnSaleGames(userId, wishlist);
            return { wishlisted: true, wishlist };
        }
    }
}

module.exports = new WishlistManager();