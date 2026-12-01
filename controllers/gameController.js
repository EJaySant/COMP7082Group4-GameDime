/**
 * Controller for handling game browsing, filtering, sorting, filter metadata, and game deal detail views.
 *
 * Responsibilities:
 * - Queries and paginates games by search, genre, platform, price cap, and sort order, attaching cheapest deal and storefront data.
 * - Renders individual game deal pages while recording view counts and updating viewed genres for authenticated sessions.
 * - Exposes distinct genre and platform filter options and query endpoints by title, genre, platform, and ISO country code.
 *
 * Dependencies: ../managers/gameManager, ../managers/dealManager, ../managers/userManager, ../managers/storefrontManager
 * Used by: ../server.js (GET /game-deals/:id, GET /api/browse, GET /api/filter-options, and query handlers)
 */
const gameManager = require('../managers/gameManager');
const dealManager = require('../managers/dealManager');
const userManager = require('../managers/userManager');
const storefrontManager = require('../managers/storefrontManager');

const CANDIDATE_FETCH_LIMIT = 2000;

async function getGames(req, res) {
    try {
        const { search, genre, platform, maxPrice, sortBy, page = 1 } = req.query;
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = 24;

        const query = {};

        if (search) {
            query.title = { $regex: search, $options: 'i' };
        }

        if (genre && genre !== "all" && genre !== "All Genres") {
            query.genres = { $regex: genre, $options: 'i' };
        }

        if (platform && platform !== "all" && platform !== "All Platforms") {
            query.platforms = { $regex: platform, $options: 'i' };
        }

        let sortCriteria = { releaseDateUnixTimestamp: -1 };
        if (sortBy) {
            switch (sortBy.toLowerCase()) {
                case "-rating":
                case "rating":
                case "discount":
                    sortCriteria = { highestDiscountPercent: -1 };
                    break;
                case "-released":
                case "released":
                case "release date":
                    sortCriteria = { releaseDateUnixTimestamp: -1 };
                    break;
                case "lowest price":
                case "price":
                    sortCriteria = { lowestRegularPriceUSD: 1 };
                    break;
                case "title":
                case "name":
                    sortCriteria = { title: 1 };
                    break;
                case "-added":
                case "popularity":
                default:
                    sortCriteria = { releaseDateUnixTimestamp: -1 };
                    break;
            }
        }

        const parsedMaxPrice = (maxPrice !== undefined && maxPrice !== "" && !Number.isNaN(Number(maxPrice)))
            ? parseFloat(maxPrice)
            : null;
        const hasActivePriceFilter = parsedMaxPrice !== null && parsedMaxPrice < 100;

        const { games, totalMatches } = await gameManager.getFilteredGames({
            query,
            sortCriteria,
            pageNum: hasActivePriceFilter ? 1 : pageNum,
            limitNum: hasActivePriceFilter ? CANDIDATE_FETCH_LIMIT : limitNum
        });

        const gameIds = (games || []).map(g => g._id || g.id).filter(Boolean);
        let minDealPriceMap = new Map();

        if (gameIds.length > 0 && typeof dealManager.getMinDiscountedPriceByGameIds === 'function') {
            minDealPriceMap = await dealManager.getMinDiscountedPriceByGameIds(gameIds);
        }

        const gamesWithDeals = (games || []).map((game) => {
            const idKey = String(game._id || game.id);
            const dealMinPrice = minDealPriceMap.get(idKey);
            const fallbackPrice = (game.lowestRegularPriceUSD != null && !Number.isNaN(Number(game.lowestRegularPriceUSD)))
                ? Number(game.lowestRegularPriceUSD)
                : null;

            const effectiveDisplayPrice = dealMinPrice !== undefined ? dealMinPrice : fallbackPrice;

            return {
                ...game,
                effectiveDisplayPrice
            };
        });

        const filteredGames = hasActivePriceFilter
            ? gamesWithDeals.filter(g => g.effectiveDisplayPrice != null && g.effectiveDisplayPrice <= parsedMaxPrice)
            : gamesWithDeals;

        const effectiveTotalGames = hasActivePriceFilter ? filteredGames.length : totalMatches;
        const dynamicTotalPages = Math.max(1, Math.ceil(effectiveTotalGames / limitNum));
        const safePage = Math.min(pageNum, dynamicTotalPages);

        const pageGames = hasActivePriceFilter
            ? filteredGames.slice((safePage - 1) * limitNum, safePage * limitNum)
            : filteredGames;

        const storefronts = await storefrontManager.getAllStorefronts();
        const storefrontById = new Map(storefronts.map(s => [String(s.id), s.name]));

        const allPageDeals = await Promise.all(
            pageGames.map(async (g) => {
                const gId = g._id || g.id;
                const deals = gId ? await dealManager.getDealsForGame(gId) : [];
                const cheapest = dealManager.pickCheapestDeal(deals);
                return [String(gId), cheapest];
            })
        );
        const cheapestDealByGameId = new Map(allPageDeals);

        const mappedGames = pageGames.map(game => {
            const genreList = Array.isArray(game.genres) && game.genres.length > 0
                ? game.genres.join(", ")
                : (game.genres || "Digital");

            const platformList = Array.isArray(game.platforms) && game.platforms.length > 0
                ? game.platforms.join(", ")
                : (game.platforms || "PC / Console");

            const releaseYear = game.releaseDateUnixTimestamp
                ? new Date(game.releaseDateUnixTimestamp * 1000).getFullYear()
                : (game.released ? String(game.released).split("-")[0] : "TBA");

            const numericEffective = game.effectiveDisplayPrice != null
                ? Number(game.effectiveDisplayPrice)
                : null;
            const numericRegular = (game.lowestRegularPriceUSD != null && !Number.isNaN(Number(game.lowestRegularPriceUSD)))
                ? Number(game.lowestRegularPriceUSD)
                : null;

            const hasDiscount = numericEffective != null && numericRegular != null && numericRegular > numericEffective;
            const displayPrice = numericEffective != null
                ? `$${numericEffective.toFixed(2)}`
                : "View Deals";

            const gameKey = String(game._id || game.id);
            const cheapestDeal = cheapestDealByGameId.get(gameKey);
            const dealStoreName = cheapestDeal?.storefrontID
                ? storefrontById.get(String(cheapestDeal.storefrontID))
                : null;
            const storeName =
                dealStoreName ||
                storefrontById.get(String(game.lrpStorefrontID || "")) ||
                storefrontById.get(String(game.hdpStorefrontID || "")) ||
                "Store unavailable";

            return {
                id: game._id || game.id,
                title: game.title || game.name,
                thumbnail: game.igdbCoverURL || game.thumbnail || game.background_image || "/css/placeholder.jpg",
                genres: genreList,
                platforms: platformList,
                rating: displayPrice,
                regularPrice: hasDiscount ? `$${numericRegular.toFixed(2)}` : null,
                released: releaseYear,
                price: "View Deals",
                storeName: storeName
            };
        });

        res.json({
            games: mappedGames,
            page: safePage,
            totalGames: effectiveTotalGames,
            totalPages: dynamicTotalPages,
            hasMore: safePage < dynamicTotalPages
        });
    } catch (error) {
        res.status(502).json({ error: "Unable to load games from the database." });
    }
}

async function getGameById(req, res) {
    const gameID = req.params.id;
    try {
        const game = await gameManager.getGameById(gameID);
        if (!game) {
            return res.status(404).render("view404");
        }

        await gameManager.incrementViewCounts(gameID);

        if (req.session && req.session.userId) {
            const userId = req.session.userId;
            await userManager.updateUserViewedGenres(userId, game);
        }

        const deals = await dealManager.getDealsForGame(gameID);
        res.render("gameDeals", { game, deals });
    } catch (error) {
        console.error('Error fetching game deals:', error);
        res.status(500).send('Unable to load game deals');
    }
}

async function getGamesByTitle(req, res) {
    const title = req.query.title;
    try {
        const games = await gameManager.getGamesByTitle(title);
        res.status(200).json(games);
    } catch (error) {
        console.error('Error fetching games by title:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function getGamesByGenre(req, res) {
    const genre = req.query.genre;
    try {
        const games = await gameManager.getGamesByGenre(genre);
        res.status(200).json(games);
    } catch (error) {
        console.error('Error fetching games by genre:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function getGamesByPlatform(req, res) {
    const platform = req.query.platform;
    try {
        const games = await gameManager.getGamesByPlatform(platform);
        res.status(200).json(games);
    } catch (error) {
        console.error('Error fetching games by platform:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function getGamesByIsoCountryCode(req, res) {
    const isoCountryCode = req.query.isoCountryCode;
    try {
        const games = await gameManager.getGamesByIsoCountryCode(isoCountryCode);
        res.status(200).json(games);
    } catch (error) {
        console.error('Error fetching games by ISO country code:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function getFilterOptions(req, res) {
    try {
        const genres = await gameManager.getDistinctGenres();
        const platforms = await gameManager.getDistinctPlatforms();
        res.json({ genres, platforms });
    } catch (error) {
        console.error("Error fetching filter options:", error.message);
        res.status(500).json({ error: "Unable to load filter options." });
    }
}

module.exports = {
    getGames,
    getGameById,
    getGamesByTitle,
    getGamesByGenre,
    getGamesByPlatform,
    getGamesByIsoCountryCode,
    getFilterOptions
};