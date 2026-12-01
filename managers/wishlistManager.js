const userRepository = require("../repositories/userRepository");
const dealManager = require("./dealManager");

class WishlistManager {
    async resolveStoreName(gameId, rawStore = "") {
        const cleaned = rawStore ? String(rawStore).trim() : "";
        if (
            cleaned &&
            cleaned.toLowerCase() !== "storefront" &&
            cleaned.toLowerCase() !== "store unavailable"
        ) {
            return cleaned;
        }

        if (!gameId) {
            return "Store unavailable";
        }

        try {
            const dealsForGame = await dealManager.getDealsForGame(gameId);
            const cheapestDeal = dealManager.pickCheapestDeal(dealsForGame);
            if (cheapestDeal) {
                const matchedEntry = dealsForGame.find(
                    entry =>
                        entry.deal === cheapestDeal ||
                        String(entry.deal?.storefrontID) === String(cheapestDeal.storefrontID)
                );
                if (matchedEntry?.storefront?.name) {
                    return matchedEntry.storefront.name;
                }
            }
        } catch (err) {
            console.error(`Failed to resolve storefront for game ${gameId}:`, err);
        }

        return "Store unavailable";
    }

    normalizeGame(game, resolvedStore = null) {
        const gameId = String(
            game.id ??
            game.gameID ??
            game.gameId ??
            game._id ??
            game.igdbGameID ??
            game.cheapSharkGameID ??
            game.itadGameID ??
            ""
        ).trim();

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

        const rawStore = resolvedStore ?? game.store ?? game.storeName ?? "";
        const cleanedStore = String(rawStore).trim();
        const store = (!cleanedStore || cleanedStore.toLowerCase() === "storefront")
            ? "Store unavailable"
            : cleanedStore;

        return {
            id: gameId,
            title: game.title || "Untitled Game",
            platform,
            store,
            price: Number.isNaN(price) ? 0 : price,
            originalPrice: Number.isNaN(originalPrice) ? 0 : originalPrice,
            discount,
            dealUrl,
            igdbCoverURL: game.igdbCoverURL || game.cheapSharkThumbnailURL || null,
            imageText:
                game.imageText ||
                (game.title ? game.title.slice(0, 4).toUpperCase() : "GAME"),
            dateAdded: game.dateAdded || new Date().toISOString().slice(0, 10)
        };
    }

    async getWishlist(userId) {
        if (!userId) {
            throw new Error("User ID is required.");
        }

        const items = await userRepository.getWishlistByUserId(userId);
        return await Promise.all(
            items.map(async (item) => {
                const currentStore = item?.store ? String(item.store).trim() : "";
                if (!currentStore || currentStore.toLowerCase() === "storefront") {
                    const resolvedStore = await this.resolveStoreName(item.id, currentStore);
                    return { ...item, store: resolvedStore };
                }
                return item;
            })
        );
    }

    async toggleItem(userId, rawGame) {
        if (!userId) {
            throw new Error("User ID is required.");
        }
        if (!rawGame || typeof rawGame !== "object") {
            throw new Error("Valid game data is required.");
        }

        const initialNormalized = this.normalizeGame(rawGame);
        const alreadySaved = await userRepository.isGameInWishlist(userId, initialNormalized.id);

        if (alreadySaved) {
            await userRepository.removeWishlistItem(userId, initialNormalized.id);
            const wishlist = await this.getWishlist(userId);
            return { wishlisted: false, wishlist };
        } else {
            const resolvedStore = await this.resolveStoreName(
                initialNormalized.id,
                rawGame.store ?? rawGame.storeName ?? ""
            );
            const normalizedGame = this.normalizeGame(rawGame, resolvedStore);
            await userRepository.addWishlistItem(userId, normalizedGame);
            const wishlist = await this.getWishlist(userId);
            return { wishlisted: true, wishlist };
        }
    }
}

module.exports = new WishlistManager();