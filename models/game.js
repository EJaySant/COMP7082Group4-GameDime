/**
 * Domain model representing a video game entity with metadata, pricing summaries, platform/genre tags, and view metrics.
 *
 * Responsibilities:
 * - Initializes game attributes including title, genres, platforms, country codes, release timestamp, and external IDs (IGDB, CheapShark).
 * - Tracks lowest regular/discounted prices, highest discount percentage, associated storefront IDs, and total/daily view counts.
 * - Exposes computed getters for `developer` (formatted company list or fallback), `coverURL`, and `releaseDate` (`Date` object).
 *
 * Dependencies: None
 * Used by: ../repositories/gameRepository, ../managers/gameManager
 */
class Game {
    constructor(
        {
            id,
            title,
            genres,
            lowestRegularPriceUSD,
            lowestDiscountedPriceUSD,
            lrpStorefrontID,
            highestDiscountPercent,
            hdpStorefrontID,
            description,
            companies,
            platforms,
            isoCountryCodes,
            releaseDateUnixTimestamp,
            igdbGameID,
            igdbCoverURL,
            cheapSharkGameID,
            viewCount,
            dailyViewCount,
        } = {}
    ) {
        this.id = id || null;
        this.title = title || null;
        this.genres = genres || [];
        this.lowestRegularPriceUSD = lowestRegularPriceUSD ?? null;
        this.lowestDiscountedPriceUSD = lowestDiscountedPriceUSD ?? null;
        this.lrpStorefrontID = lrpStorefrontID || null;
        this.highestDiscountPercent = highestDiscountPercent || 0;
        this.hdpStorefrontID = hdpStorefrontID || null;
        this.description = description || null;
        this.companies = companies || [];
        this.platforms = platforms || [];
        this.isoCountryCodes = isoCountryCodes || [];
        this.releaseDateUnixTimestamp = releaseDateUnixTimestamp || null;
        this.igdbGameID = igdbGameID || null;
        this.igdbCoverURL = igdbCoverURL || null;
        this.cheapSharkGameID = cheapSharkGameID || null;
        this.viewCount = viewCount || 0;
        this.dailyViewCount = dailyViewCount || 0;
    }

    get developer() {
        return this.companies.length > 0 ? this.companies.join(', ') : 'Unknown';
    }

    get coverURL() {
        return this.igdbCoverURL;
    }

    get releaseDate() {
        return this.releaseDateUnixTimestamp ? new Date(this.releaseDateUnixTimestamp * 1000) : null;
    }
}

module.exports = { Game };