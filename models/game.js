const initializationErrorHandler = require('./initializationErrorHandler');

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
            platforms, 
            isoCountryCode, 
            rawgGameID,
            cheapSharkGameID
        } = {}
    ) {
        this.id = id || null;
        this.title = title || null;
        this.genres = genres || [];
        this.lowestRegularPriceUSD = lowestRegularPriceUSD ?? null;
        this.lrpStorefrontID = lrpStorefrontID || null;
        this.highestDiscountPercent = highestDiscountPercent || 0;
        this.hdpStorefrontID = hdpStorefrontID || null;
        this.platforms = platforms || [];
        this.isoCountryCode = isoCountryCode || null;
        this.rawgGameID = rawgGameID || null;
        this.cheapSharkGameID = cheapSharkGameID || null;
    }

    get lowestRegularPriceUSD() {
        return this._lowestRegularPriceUSD;
    }

    set lowestRegularPriceUSD(newPrice) {
        // if (newPrice !== null && !initializationErrorHandler.isNonNegativeNumber(newPrice)) {
        //     throw new Error(`Invalid lowestRegularPriceUSD: ${newPrice}`);
        // }
        this._lowestRegularPriceUSD = newPrice;
    }

    get highestDiscountPercent() {
        return this._highestDiscountPercent;
    }

    set highestDiscountPercent(newPercent) {
        if (!initializationErrorHandler.isNumberBetween(newPercent, 0, 100)) {
            throw new Error(`Invalid highestDiscountPercent: ${newPercent}`);
        }
        this._highestDiscountPercent = newPercent;
    }

    get genres() {
        return this._genres;
    }

    set genres(newGenres) {
        newGenres = Array.isArray(newGenres) ? newGenres : [newGenres];
        newGenres = newGenres.map(genre => genre.toLowerCase());
        for (const genre of newGenres) {
            if (!initializationErrorHandler.isValidGenre(genre)) {
                throw new Error(`Invalid genre: ${genre}`);
            }
        }
        this._genres = newGenres;
    }

    get platforms() {
        return this._platforms;
    }

    set platforms(newPlatforms) {
        newPlatforms = Array.isArray(newPlatforms) ? newPlatforms : [newPlatforms];
        newPlatforms = newPlatforms.map(platform => platform.toLowerCase());
        for (const platform of newPlatforms) {
            if (!initializationErrorHandler.isValidPlatform(platform)) {
                throw new Error(`Invalid platform: ${platform}`);
            }
        }
        this._platforms = newPlatforms;
    }

    get isoCountryCode() {
        return this._isoCountryCode;
    }

    set isoCountryCode(newCode) {
        // if (newCode !== null && !initializationErrorHandler.isValidISOCountryCode(newCode)) {
        //     throw new Error(`Invalid isoCountryCode: ${newCode}`);
        // }
        this._isoCountryCode = newCode;
    }
}

module.exports = { Game };