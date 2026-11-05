const initializationErrorHandler = require('./initializationErrorHandler');

class StorefrontGame {
    constructor(
        {
            id,
            storefrontID,
            gameID,
            priceUSD,
            discountPercent,
        } = {}
    ) {
        this.id = id || null;
        this.storefrontID = storefrontID || null;
        this.gameID = gameID || null;
        this.priceUSD = priceUSD || null;
        this.discountPercent = discountPercent || 0;
    }
    
    set priceUSD(newPrice) {
        if (!initializationErrorHandler.isNonNegativeNumber(newPrice)) {
            throw new Error(`Invalid priceUSD: ${newPrice}`);
        }
        this._priceUSD = newPrice;
    }

    set discountPercent(newPercent) {
        if (!initializationErrorHandler.isNumberBetween(newPercent, 0, 100)) {
            throw new Error(`Invalid discountPercent: ${newPercent}`);
        }
        this._discountPercent = newPercent;
    }
}

module.exports = { StorefrontGame };