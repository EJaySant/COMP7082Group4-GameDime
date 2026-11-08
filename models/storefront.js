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

    get slug() {
        return (this.name || 'storefront')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '');
    }

    get logo() {
        return (this.name || '?')
            .split(/\s+/)
            .map(word => word[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();
    }
}

module.exports = { Storefront };