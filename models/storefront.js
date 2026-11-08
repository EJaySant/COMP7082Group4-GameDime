const initializationErrorHandler = require('./initializationErrorHandler');

class Storefront {
    constructor(
        {
            id,
            name,
            platforms,
            isoCountryCode,
            cheapSharkStorefrontID
        } = {}
    ) {
        this.id = id || null;
        this.name = name || null;
        this.platforms = platforms || [];
        this.isoCountryCode = isoCountryCode || null;
        this.cheapSharkStorefrontID = cheapSharkStorefrontID || null;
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
        // if (!initializationErrorHandler.isValidISOCountryCode(newCode)) {
        //     throw new Error(`Invalid isoCountryCode: ${newCode}`);
        // }
        this._isoCountryCode = newCode;
    }
}

module.exports = { Storefront };