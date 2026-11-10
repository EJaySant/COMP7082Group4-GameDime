const dealRepository = require('../repositories/dealRepository');
const gameManager = require('./gameManager');
const storefrontManager = require('./storefrontManager');
const utils = require('./utils');

const cheapSharkBaseUrl = `https://www.cheapshark.com/api/1.0/`;
const getCheapSharkDealRedirectUrl = dealID =>
    `https://www.cheapshark.com/redirect?dealID=${dealID}`;

// CheapShark API returns a maximum of 60 deals per page
const CHEAP_SHARK_PAGE_SIZE = 60;

async function scanDeals() {
    await storefrontManager.scanStorefronts();

    const dealData = await fetchCheapSharkDeals();
    if (dealData == null) {
        throw new Error("Could not retrieve deals from CheapShark API");
    }

    const storefronts = await storefrontManager.getAllStorefronts();

    for (const data of dealData) {
        const games = await gameManager.fetchIGDBGamesByTitleSearch(data.title);
        if (!games || games.length === 0) {
            console.log(`Game not found for deal: ${data.title}`);
            continue;
        }

        let game = games[0];
        const storefront = storefronts.find(s => s.cheapSharkStorefrontID === data.cheapSharkStorefrontID);
        if (!storefront) {
            console.warn(`Storefront not found for deal: ${data.title}`);
            continue;
        }

        const existingGames = await gameManager.getGamesByTitle(game.title);
        if (existingGames.length === 0) {
            await gameManager.insertGame(game);
        } else {
            game = existingGames[0];
        }

        // Evaluate the true lowest active price (taking sale price into account)
        const bestDealPrice = Math.min(
            parseFloat(data.regularPriceUSD),
            parseFloat(data.discountedPriceUSD)
        );

        if (game.lowestRegularPriceUSD === null || game.lowestRegularPriceUSD > bestDealPrice) {
            game.lowestRegularPriceUSD = bestDealPrice;
            game.lrpStorefrontID = storefront.id;
        }

        if (game.highestDiscountPercent === null || game.highestDiscountPercent < parseFloat(data.discountPercent)) {
            game.highestDiscountPercent = parseFloat(data.discountPercent);
            game.hdpStorefrontID = storefront.id;
        }

        if (game.releaseDateUnixTimestamp === null || game.releaseDateUnixTimestamp > data.releaseDateUNIXTimestamp) {
            game.releaseDateUnixTimestamp = data.releaseDateUNIXTimestamp;
        }

        game.cheapSharkGameID = data.cheapSharkGameID;

        await gameManager.updateGame(game);

        data.storefrontID = storefront.id;
        data.gameID = game.id;

        const existingDeals = await dealRepository.findByGameId(data.gameID);
        const existingDeal = existingDeals.find(
            existing => existing.storefrontID === data.storefrontID
        );

        if (existingDeal) {
            data.id = existingDeal.id;
            await dealRepository.update(data);
        } else {
            await dealRepository.insert(data);
        }
    }
}

async function scanDealsPeriodicallyHours(hours) {
    await scanDeals().then(() => {
        console.log(`Deals scanned successfully at ${new Date().toISOString()}`);
    });

    setInterval(async () => {
        try {
            await scanDeals().then(() => {
                console.log(`Deals scanned successfully at ${new Date().toISOString()}`);
            });
        } catch (error) {
            console.error('Error scanning deals:', error);
        }
    }, hours * 60 * 60 * 1000);
}

async function fetchCheapSharkDeals() {
    const dealData = [];
    try {
        let pageNumber = 0;

        while (true) {
            const response = await utils.fetchCheapSharkRequest(
                `${cheapSharkBaseUrl}deals?pageNumber=${pageNumber}&pageSize=${CHEAP_SHARK_PAGE_SIZE}`,
                {
                    headers: {
                        'User-Agent': 'GameDime/1.0 Student Project to aggregate game deals from multiple storefronts and regions.',
                    }
                }
            );
            if (!response.ok) {
                throw new Error(`Failed to fetch deals from CheapShark API: ${response.statusText}`);
            }

            const data = await response.json();

            dealData.push(...data.map(dealData => ({
                title: dealData.title,
                regularPriceUSD: parseFloat(dealData.normalPrice),
                discountedPriceUSD: parseFloat(dealData.salePrice),
                discountPercent: parseFloat(dealData.savings),
                releaseDateUNIXTimestamp: dealData.releaseDate,
                cheapSharkGameID: dealData.gameID,
                cheapSharkDealID: dealData.dealID,
                cheapSharkStorefrontID: dealData.storeID,
                cheapSharkThumbnailURL: dealData.thumb,
            })));

            const totalPageCount = Number(
                response.headers.get('X-Total-Page-Count')
            );

            if (
                Number.isFinite(totalPageCount) &&
                pageNumber + 1 >= totalPageCount
            ) {
                break;
            }

            if (data.length < CHEAP_SHARK_PAGE_SIZE) {
                break;
            }
            pageNumber += 1;
        }

        return dealData;
    } catch (error) {
        console.error('Error fetching deals from CheapShark:', error);
        return null;
    }
}

async function insertDeal(deal) {
    return await dealRepository.insert(deal);
}

function updateDeal(deal) {
    dealRepository.update(deal);
}

function deleteDeal(deal) {
    dealRepository.remove(deal);
}

function deleteDealById(id) {
    dealRepository.removeById(id);
}

async function getDealById(id) {
    return await dealRepository.findById(id);
}

async function getDealsByGameId(gameId) {
    return await dealRepository.findByGameId(gameId);
}

async function getDealsForGame(gameId) {
    const [deals, storefronts] = await Promise.all([
        getDealsByGameId(gameId),
        storefrontManager.getAllStorefronts()
    ]);
    const storefrontsById = new Map(
        storefronts.map(storefront => [String(storefront.id), storefront])
    );

    return deals.map(deal => ({
        deal,
        storefront: storefrontsById.get(String(deal.storefrontID)) || null
    }));
}

async function getDealsByPage(pageNumber, pageSize) {
    return await dealRepository.findByPage(pageNumber, pageSize);
}

async function getDiscoverDeals(tab, pageSize = 100) {
    if (!['sellers', 'specials', 'free'].includes(tab)) {
        return [];
    }

    const [deals, games, storefronts] = await Promise.all([
        getDealsByPage(1, pageSize),
        gameManager.getGames(1, pageSize),
        storefrontManager.getAllStorefronts()
    ]);

    const gamesById = new Map(games.map(game => [String(game.id), game]));
    const storefrontsById = new Map(storefronts.map(storefront => [
        String(storefront.id),
        storefront
    ]));

    const matchingDeals = deals
        .filter(deal => tab !== 'free' || Number(deal.discountedPriceUSD) === 0)
        .sort((left, right) => {
            if (tab === 'sellers') {
                return Number(right.discountPercent) - Number(left.discountPercent);
            }

            return Number(right.discountPercent) - Number(left.discountPercent);
        })
        .slice(0, 10);

    return matchingDeals
        .map(deal => {
            const game = gamesById.get(String(deal.gameID));
            const storefront = storefrontsById.get(String(deal.storefrontID));

            if (!game) {
                return null;
            }

            return {
                gameID: game.cheapSharkGameID || game.id,
                title: game.title,
                thumbnail: deal.cheapSharkThumbnailURL || game.igdbCoverURL,
                cheapestPrice: tab === 'free' ? '0.00' : deal.discountedPriceUSD,
                storeID: storefront ? storefront.cheapSharkStorefrontID : null,
                storeName: storefront ? storefront.name : 'Store',
                dealID: deal.cheapSharkDealID,
                dealUrl: deal.cheapSharkDealID
                    ? getCheapSharkDealRedirectUrl(deal.cheapSharkDealID)
                    : null
            };
        })
        .filter(Boolean);
}

async function getDealsByStorefrontId(storefrontId) {
    return await dealRepository.findByStorefrontId(storefrontId);
}

async function getDealsByMinMaxPriceUSD(minPriceUSD, maxPriceUSD) {
    return await dealRepository.findByMinMaxDiscountedPriceUSD(minPriceUSD, maxPriceUSD);
}

module.exports = {
    scanDeals,
    scanDealsPeriodicallyHours,
    insertDeal,
    updateDeal,
    deleteDeal,
    deleteDealById,
    getDealById,
    getDealsByGameId,
    getDealsForGame,
    getDealsByPage,
    getDiscoverDeals,
    getDealsByStorefrontId,
    getDealsByMinMaxPriceUSD
};