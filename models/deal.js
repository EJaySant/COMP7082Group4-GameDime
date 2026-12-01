/**
 * Domain model representing a storefront price listing and discount for a game.
 *
 * Responsibilities:
 * - Initializes deal identifiers, regular/discounted USD prices, discount percentage, and external provider fields (CheapShark, ITAD).
 * - Exposes `hasDiscount` to indicate whether a positive discount is active.
 * - Resolves `dealURL` from an explicit URL or builds a CheapShark redirect URL from `cheapSharkDealID`.
 *
 * Dependencies: None
 * Used by: ../repositories/dealRepository, ../managers/dealManager
 */
class Deal {
    constructor(
        {
            id,
            storefrontID,
            gameID,
            regularPriceUSD,
            discountedPriceUSD,
            discountPercent,
            cheapSharkDealID,
            cheapSharkStorefrontID,
            cheapSharkThumbnailURL,
            itadGameID,
            itadDealID,
            dealUrl
        } = {}
    ) {
        this.id = id || null;
        this.storefrontID = storefrontID || null;
        this.gameID = gameID || null;
        this.regularPriceUSD = regularPriceUSD ?? null;
        this.discountedPriceUSD = discountedPriceUSD ?? null;
        this.discountPercent = discountPercent || 0;
        this.cheapSharkDealID = cheapSharkDealID || null;
        this.cheapSharkStorefrontID = cheapSharkStorefrontID || null;
        this.cheapSharkThumbnailURL = cheapSharkThumbnailURL || null;
        this.itadGameID = itadGameID || null;
        this.itadDealID = itadDealID || null;
        this.dealUrl = dealUrl || null;
    }

    get hasDiscount() {
        return this.discountPercent > 0;
    }

    get dealURL() {
        if (this.dealUrl) {
            return this.dealUrl;
        }
        return this.cheapSharkDealID
            ? `https://www.cheapshark.com/redirect?dealID=${this.cheapSharkDealID}`
            : null;
    }
}

module.exports = { Deal };