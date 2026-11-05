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

module.exports = { Storefront };