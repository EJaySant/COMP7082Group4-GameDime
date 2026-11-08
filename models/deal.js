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
        this.regularPriceUSD = regularPriceUSD ?? null;
        this.discountedPriceUSD = discountedPriceUSD ?? null;
        this.discountPercent = discountPercent || 0;
        this.cheapSharkDealID = cheapSharkDealID || null;
        this.cheapSharkStorefrontID = cheapSharkStorefrontID || null;
        this.cheapSharkThumbnailURL = cheapSharkThumbnailURL || null;
    }

    get hasDiscount() {
        return this.discountPercent > 0;
    }

    get dealURL() {
        return this.cheapSharkDealID
            ? `https://www.cheapshark.com/redirect?dealID=${this.cheapSharkDealID}`
            : null;
    }
}

module.exports = { Deal };