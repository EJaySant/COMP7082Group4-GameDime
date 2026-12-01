/**
 * Manager for aggregating game deals from external APIs, syncing games/storefronts, and querying/selecting deals.
 *
 * Responsibilities:
 * - Fetches deals from CheapShark and IsThereAnyDeal (ITAD), matches titles via IGDB, and upserts games and deals.
 * - Supports scheduled periodic deal scans and queries deals by ID, game, storefront, discount sort, or price range.
 * - Enriches deals with storefront metadata, builds discover tab lists, and selects the cheapest deal option.
 *
 * Dependencies: ../repositories/dealRepository, ./gameManager, ./storefrontManager, ./utils
 * Used by: ../controllers/dealController, ../controllers/gameController, ../server.js
 */
const dealRepository = require('../repositories/dealRepository');
const gameManager = require('./gameManager');
const storefrontManager = require('./storefrontManager');
const utils = require('./utils');

const cheapSharkBaseUrl = `https://www.cheapshark.com/api/1.0/`;
const getCheapSharkDealRedirectUrl = dealID =>
    `https://www.cheapshark.com/redirect?dealID=${dealID}`;

const CHEAP_SHARK_PAGE_SIZE = 60;

async function scanDeals() {
    await storefrontManager.scanStorefronts();

    const cheapSharkDealData = await fetchCheapSharkDeals() || [];
    const itadDealData = await fetchITADDeals();
    const dealData = [...cheapSharkDealData, ...itadDealData];
    if (dealData == null) {
        throw new Error("Could not retrieve deals from CheapShark API or ITAD API");
    }

    const storefronts = await storefrontManager.getAllStorefronts();

    for (const data of dealData) {
        const games = await gameManager.fetchIGDBGamesByTitleSearch(data.title);
        if (!games || games.length === 0) {
            console.log(`Game not found for deal: ${data.title}`);
            continue;
        }

        let game = games[0];

        const storefront = storefronts.find(s => {
            if (data.cheapSharkStorefrontID) {
                return (s.cheapSharkStorefrontID === data.cheapSharkStorefrontID);
            }
            return s.name.toLowerCase().includes("microsoft");
        });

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
        game.itadGameID = data.itadGameID;

        await gameManager.updateGame(game);

        data.storefrontID = storefront.id;
        data.gameID = game.id;

        const existingDeals = await dealRepository.findByGameId(data.gameID);
        const existingDeal = existingDeals.find(
            existing => String(existing.storefrontID) === String(data.storefrontID)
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
                dealURL: dealData.dealID ? getCheapSharkDealRedirectUrl(dealData.dealID) : null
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

async function fetchITADDeals() {
    const itadApiKey = process.env.ITAD_API_KEY;
    if (!itadApiKey) {
        console.error("ITAD_API_KEY is missing in environment variables.");
        return [];
    }

    const testTitles = [
        "Halo: The Master Chief Collection",
        "Forza Horizon 5",
        "Gears of War 4",
        "Minecraft",
        "Sea of Thieves"
    ];

    const headers = {
        "User-Agent": "GameDime/1.0",
        "Content-Type": "application/json"
    };

    const dealData = [];

    for (const title of testTitles) {
        try {
            const searchUrl = new URL("https://api.isthereanydeal.com/games/search/v1");
            searchUrl.searchParams.set("key", itadApiKey);
            searchUrl.searchParams.set("title", title);

            const searchRes = await fetch(searchUrl, { headers, signal: AbortSignal.timeout(8000) });
            if (!searchRes.ok) {
                continue;
            }

            const searchResults = await searchRes.json();
            if (!searchResults || searchResults.length === 0) {
                continue;
            }

            const gameId = searchResults[0].id;
            const gameTitle = searchResults[0].title;

            const pricesUrl = new URL("https://api.isthereanydeal.com/games/prices/v3");
            pricesUrl.searchParams.set("key", itadApiKey);

            const pricesRes = await fetch(pricesUrl, {
                method: "POST",
                headers,
                body: JSON.stringify([gameId]),
                signal: AbortSignal.timeout(8000)
            });

            if (!pricesRes.ok) {
                continue;
            }

            const pricesData = await pricesRes.json();
            const gamePrices = pricesData[0] || null;

            if (!gamePrices || !gamePrices.deals || gamePrices.deals.length === 0) {
                continue;
            }

            const msDeal = gamePrices.deals.find(d => d.shop === "microsoft") || gamePrices.deals[0];
            if (!msDeal) {
                continue;
            }
            dealData.push({
                title: gameTitle,
                regularPriceUSD: msDeal.regular?.amount || msDeal.price?.amount || 0,
                discountedPriceUSD: msDeal.price?.amount || 0,
                discountPercent: msDeal.cut || 0,
                releaseDateUNIXTimestamp: null,
                itadGameID: gameId,
                itadDealID: msDeal.dealID || null,
                storefrontName: "Microsoft Store",
                dealUrl: msDeal.url || null
            });
        } catch (err) {
            console.error(`Error in fetchITADDeals for ${title}:`, err.message);
        }
    }

    return dealData;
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

async function getMinDiscountedPriceByGameIds(gameIds) {
    return await dealRepository.findMinDiscountedPriceByGameIds(gameIds);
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

async function getDealsSortedByDiscountPercent(pageNumber, pageSize) {
    return await dealRepository.findByPageSortedByDiscountPercent(pageNumber, pageSize);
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
                dealUrl: deal.dealURL ||
                    (deal.cheapSharkDealID ? getCheapSharkDealRedirectUrl(deal.cheapSharkDealID) : null)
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

function pickCheapestDeal(deals = []) {
    return deals.reduce((best, current) => {
        const currentDeal = current?.deal ?? current;
        const currentPrice = Number(currentDeal?.discountedPriceUSD);
        if (Number.isNaN(currentPrice)) return best;

        if (!best) return currentDeal;
        const bestPrice = Number(best.discountedPriceUSD);
        if (Number.isNaN(bestPrice) || currentPrice < bestPrice) {
            return currentDeal;
        }
        return best;
    }, null);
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
    getDealsSortedByDiscountPercent,
    getDiscoverDeals,
    getDealsByStorefrontId,
    getMinDiscountedPriceByGameIds,
    getDealsByMinMaxPriceUSD,
    pickCheapestDeal
};