/**
 * Controller for assembling homepage deal, genre category, and price-tier card data.
 *
 * Responsibilities:
 * - Fetches top discounted deals and resolves the cheapest deal per game along with game and storefront details.
 * - Deduplicates and sorts game genres into category cards with normalized IGDB cover art.
 * - Builds price-tier cards (All Prices, Under $5–$30) with fallback cover image selection.
 *
 * Dependencies: ../models/genreEnum, ../managers/dealManager, ../managers/gameManager, ../managers/storefrontManager
 * Used by: ../server.js (GET / homepage route)
 */
const { Genre, categories } = require('../models/genreEnum');
const dealManager = require('../managers/dealManager');
const gameManager = require('../managers/gameManager');
const storefrontManager = require('../managers/storefrontManager');

async function getDeals() {
    const deals = await dealManager.getDealsSortedByDiscountPercent(1, 10);
    const dealsWithGameNames = await Promise.all(deals.map(async (deal) => {
        const rawDeal = deal && typeof deal.toObject === 'function' ? deal.toObject() : deal;
        const gameId = rawDeal.gameID?._id || rawDeal.gameID;

        const allDealsForGame = await dealManager.getDealsForGame(gameId);
        const picked = dealManager.pickCheapestDeal(allDealsForGame) || rawDeal;
        const cheapestDeal = picked && typeof picked.toObject === 'function' ? picked.toObject() : picked;

        const resolvedGameId = cheapestDeal.gameID?._id || cheapestDeal.gameID;
        const resolvedStoreId = cheapestDeal.storefrontID?._id || cheapestDeal.storefrontID;

        const game = await gameManager.getGameById(resolvedGameId);
        const storefront = await storefrontManager.getStorefrontById(resolvedStoreId);

        return {
            ...cheapestDeal,
            title: game?.title || 'Untitled game',
            storeName: storefront?.name || 'Store unavailable',
        };
    }));
    return dealsWithGameNames;
}

function getCategoryCount() {
    return categories.length;
}

function normalizeCoverUrl(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    return trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
}

function getEffectivePrice(game) {
    const discounted = Number(game.lowestDiscountedPriceUSD);
    if (game.lowestDiscountedPriceUSD != null && Number.isFinite(discounted) && discounted >= 0) {
        return discounted;
    }
    const regular = Number(game.lowestRegularPriceUSD);
    if (game.lowestRegularPriceUSD != null && Number.isFinite(regular) && regular >= 0) {
        return regular;
    }
    return null;
}

async function getCategoryCards() {
    const [rawGenres, coverGames] = await Promise.all([
        gameManager.getDistinctGenres(),
        gameManager.getGenreCoverGames()
    ]);

    const uniqueGenresMap = new Map();
    for (const rawGenre of rawGenres) {
        if (typeof rawGenre !== 'string') continue;
        const trimmed = rawGenre.trim();
        if (!trimmed) continue;

        const key = trimmed.toLowerCase();
        const existing = uniqueGenresMap.get(key);
        if (!existing || (existing === existing.toLowerCase() && trimmed !== trimmed.toLowerCase())) {
            uniqueGenresMap.set(key, trimmed);
        }
    }

    const uniqueGenres = Array.from(uniqueGenresMap.entries()).sort((a, b) =>
        a[1].localeCompare(b[1], undefined, { sensitivity: 'base' })
    );

    const usedCovers = new Set();

    return uniqueGenres.map(([genreKey, displayName]) => {
        const matchingGames = coverGames.filter(
            (game) =>
                Array.isArray(game.genres) &&
                game.genres.some((g) => typeof g === 'string' && g.trim().toLowerCase() === genreKey)
        );

        const pickedGame =
            matchingGames.find((game) => !usedCovers.has(normalizeCoverUrl(game.igdbCoverURL))) ||
            matchingGames[0] ||
            null;

        const imageUrl = pickedGame ? normalizeCoverUrl(pickedGame.igdbCoverURL) : '';
        if (imageUrl) {
            usedCovers.add(imageUrl);
        }

        return {
            slug: displayName,
            imageUrl,
            category: {
                name: displayName,
                imageUrl
            }
        };
    });
}

async function getPriceCards() {
    const coverGames = await gameManager.getGenreCoverGames();
    const usedCovers = new Set();

    const tiers = [
        { title: 'All Prices', subtitle: 'Explore every budget', href: '/browse', colorClass: 'price-all', min: 0, max: Infinity, fallbackMax: Infinity },
        { title: 'Under $5', subtitle: 'Games for less', href: '/browse?maxPrice=5', colorClass: 'price-5', min: 0, max: 5, fallbackMax: 5 },
        { title: 'Under $10', subtitle: 'Affordable favourites', href: '/browse?maxPrice=10', colorClass: 'price-10', min: 5.01, max: 10, fallbackMax: 10 },
        { title: 'Under $20', subtitle: 'More games, less money', href: '/browse?maxPrice=20', colorClass: 'price-20', min: 10.01, max: 20, fallbackMax: 20 },
        { title: 'Under $30', subtitle: 'Find your next game', href: '/browse?maxPrice=30', colorClass: 'price-30', min: 20.01, max: 30, fallbackMax: 30 }
    ];

    return tiers.map((tier) => {
        let pickedGame = coverGames.find((game) => {
            const price = getEffectivePrice(game);
            const url = normalizeCoverUrl(game.igdbCoverURL);
            return price !== null && price >= tier.min && price <= tier.max && !usedCovers.has(url);
        });

        if (!pickedGame) {
            pickedGame = coverGames.find((game) => {
                const price = getEffectivePrice(game);
                const url = normalizeCoverUrl(game.igdbCoverURL);
                return price !== null && price <= tier.fallbackMax && !usedCovers.has(url);
            });
        }

        if (!pickedGame) {
            pickedGame = coverGames.find((game) => {
                const price = getEffectivePrice(game);
                return price !== null && price <= tier.fallbackMax;
            }) || null;
        }

        const imageUrl = pickedGame ? normalizeCoverUrl(pickedGame.igdbCoverURL) : '';
        if (imageUrl) {
            usedCovers.add(imageUrl);
        }

        return {
            title: tier.title,
            subtitle: tier.subtitle,
            href: tier.href,
            colorClass: tier.colorClass,
            imageUrl
        };
    });
}

module.exports = {
    getDeals,
    getCategoryCount,
    getCategoryCards,
    getPriceCards
};