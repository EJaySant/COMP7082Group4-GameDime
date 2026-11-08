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
    const deals = await dealManager.getDealsByPage(1, 10);
    const dealsWithGameNames = await Promise.all(deals.map(async (deal) => {
        const game = await gameManager.getGameById(deal.gameID);
        const storefront = await storefrontManager.getStorefrontById(deal.storefrontID);
        return {
            ...deal,
            title: game.title,
            storeName: storefront.name,
        };
    }));
    return dealsWithGameNames;
}

function getCategoryCount() {
    return categories.length;
}

function getCategoryCards() {
    const categoryCards = [];
    for (const category of categories) {
        categoryCards.push({
            slug: Genre[category.name.replace(/-/g, '_').toUpperCase()],
            category: category
        });
    }
    return categoryCards;
}

module.exports = {
    getDeals,
    // getDiscoverTabs,
    getCategoryCount,
    getCategoryCards
};