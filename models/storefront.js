/**
 * Domain model representing a digital game storefront and its CheapShark identifier.
 *
 * Responsibilities:
 * - Initializes storefront `id`, `name`, and `cheapSharkStorefrontID` attributes.
 * - Exposes `slug` (alphanumeric lowercase identifier derived from `name`) and `logo` (up to two uppercase initials).
 *
 * Dependencies: None
 * Used by: ../repositories/storefrontRepository, ../managers/storefrontManager
 */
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