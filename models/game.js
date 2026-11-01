const initializationErrorHandler = require('./initializationErrorHandler.js');

class Game {
    constructor(
        {
            id, 
            title, 
            genres, 
            lowestRegularPriceUSD, 
            lrpStorefrontID, 
            highestDiscountPercent, 
            hdpStorefrontID, 
            platform, 
            isoCountryCode, 
            rawgGameID,
            cheapSharkGameID
        } = {}
    ) {
        this.id = id || null;
        this.title = title || null;
        this.genres = genres || [];
        this.lowestRegularPriceUSD = lowestRegularPriceUSD || null;
        this.lrpStorefrontID = lrpStorefrontID || null;
        this.highestDiscountPercent = highestDiscountPercent || 0;
        this.hdpStorefrontID = hdpStorefrontID || null;
        this.platform = platform || null;
        this.isoCountryCode = isoCountryCode || null;
        this.rawgGameID = rawgGameID || null;
        this.cheapSharkGameID = cheapSharkGameID || null;
    }

    set lowestRegularPriceUSD(newPrice) {
        if (!initializationErrorHandler.isNonNegativeNumber(newPrice)) {
            throw new Error(`Invalid lowestRegularPriceUSD: ${newPrice}`);
        }
        this._lowestRegularPriceUSD = newPrice;
    }

    set highestDiscountPercent(newPercent) {
        if (!initializationErrorHandler.isNumberBetween(newPercent, 0, 100)) {
            throw new Error(`Invalid highestDiscountPercent: ${newPercent}`);
        }
        this._highestDiscountPercent = newPercent;
    }

    set genres(newGenres) {
        if (!initializationErrorHandler.isGenreEnum(newGenres)) {
            throw new Error(`Invalid genres: ${newGenres}`);
        }
        this._genres = newGenres;
    }

    set platform(newPlatform) {
        if (!initializationErrorHandler.isPlatformEnum(newPlatform)) {
            throw new Error(`Invalid platform: ${newPlatform}`);
        }
        this._platform = newPlatform;
    }

    set isoCountryCode(newCode) {
        if (!initializationErrorHandler.isValidISOCountryCode(newCode)) {
            throw new Error(`Invalid isoCountryCode: ${newCode}`);
        }
        this._isoCountryCode = newCode;
    }
}

module.exports = { Game };