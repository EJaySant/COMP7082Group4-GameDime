const initializationErrorHandler = require('./initializationErrorHandler');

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
            cheapSharkThumbnailURL
        } = {}
    ) {
        this.id = id || null;
        this.storefrontID = storefrontID || null;
        this.gameID = gameID || null;
        this.regularPriceUSD = regularPriceUSD || null;
        this.discountedPriceUSD = discountedPriceUSD || null;
        this.discountPercent = discountPercent || 0;
        this.cheapSharkDealID = cheapSharkDealID || null;
        this.cheapSharkStorefrontID = cheapSharkStorefrontID || null;
        this.cheapSharkThumbnailURL = cheapSharkThumbnailURL || null;
    }

    get discountPercent() {
        return this._discountPercent;
    }

    set discountPercent(newPercent) {
        if (!initializationErrorHandler.isNumberBetween(newPercent, 0, 100)) {
            throw new Error(`Invalid discountPercent: ${newPercent}`);
        }
        this._discountPercent = newPercent;
    }
}

module.exports = { Deal };