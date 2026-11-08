const initializationErrorHandler = require('./initializationErrorHandler');

class Storefront {
    constructor(
        {
            id,
            name,
            cheapSharkStorefrontID
        } = {}
    ) {
        this.id = id || null;
        this.name = name || null;
        this.cheapSharkStorefrontID = cheapSharkStorefrontID || null;
    }
}

module.exports = { Storefront };