const { Genre, categories } = require('../models/genreEnum');
const dealManager = require('../managers/dealManager');
const gameManager = require('../managers/gameManager');
const storefrontManager = require('../managers/storefrontManager');

// const discoverTabs = [
//     { key: 'sellers', label: 'Top Sellers' },
//     { key: 'specials', label: 'Specials' },
//     { key: 'free', label: 'Trending Free' }
// ];

// function getDiscoverTabs() {
//     return discoverTabs;
// }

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

async function getCategoryCards() {
    const genres = await gameManager.getDistinctGenres();
    return genres.map((genreName) => ({
        slug: genreName,
        category: {
            name: genreName
        }
    }));
}

module.exports = {
    getDeals,
    // getDiscoverTabs,
    getCategoryCount,
    getCategoryCards
};