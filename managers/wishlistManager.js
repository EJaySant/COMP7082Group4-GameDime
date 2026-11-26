const userRepository = require("../repositories/userRepository");

class WishlistManager {
    normalizeGame(game) {
    // Support gameDocument IDs, generic id/gameId, or { id } when removing
    const rawId =
        game.id ??
        game.gameId ??
        game._id ??
        game.igdbGameID ??
        game.cheapSharkGameID ??
        game.itadGameID ??
        "";
    const gameId = String(game.id ?? game.gameID ?? game.gameId ?? game._id ?? "").trim();
    if (!gameId) {
        throw new Error("Game ID is required.");
    }

    const dealUrl = typeof game.dealUrl === "string" && game.dealUrl.startsWith("/game-deals/")
            ? game.dealUrl : `/game-deals/${encodeURIComponent(gameId)}`;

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

    async getWishlist(userId) {
        if (!userId) {
            throw new Error("User ID is required.");
        }
        return await userRepository.getWishlistByUserId(userId);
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
            return { wishlisted: true, wishlist };
        }
    }
}

module.exports = new WishlistManager();