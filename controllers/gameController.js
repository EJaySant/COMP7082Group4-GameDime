const gameManager = require('../managers/gameManager');
const dealManager = require('../managers/dealManager');

async function getGames(req, res) {
    try {
        const { search, genre, platform, maxPrice, sortBy, page = 1 } = req.query;
        const pageNum = parseInt(page, 10) || 1;
        const limitNum = 24;

        // Build MongoDB query filters
        const query = {};

        // 1. Title Search
        if (search) {
            query.title = { $regex: search, $options: 'i' };
        }

        // 2. Genre Filter (handling array elements in DB)
        if (genre && genre !== "all" && genre !== "All Genres") {
            query.genres = { $regex: genre, $options: 'i' };
        }

        // 3. Platform Filter (handling array elements in DB)
        if (platform && platform !== "all" && platform !== "All Platforms") {
            query.platforms = { $regex: platform, $options: 'i' };
        }

        // 4. Price Slider Filter (using lowestRegularPriceUSD from DB)
        if (maxPrice && !isNaN(maxPrice)) {
            const priceVal = parseFloat(maxPrice);
            if (priceVal < 100) {
                query.lowestRegularPriceUSD = { $lte: priceVal };
            }
        }

        // 5. Realistic Sorting based on your database schema
        let sortCriteria = { releaseDateUnixTimestamp: -1 }; // Default: Newest releases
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

        // Fetch paginated games directly from MongoDB with full pagination (no limits)
        const { games, totalMatches } = await gameManager.getFilteredGames({
            query,
            sortCriteria,
            pageNum,
            limitNum
        });

        const dynamicTotalPages = Math.max(1, Math.ceil(totalMatches / limitNum));

        // Dynamically fetch the live best deal price for the 24 games on the current page
        const gamesWithDeals = await Promise.all(
            (games || []).map(async (game) => {
                const gameId = game._id || game.id;
                let bestDealPrice = null;

                try {
                    const dealsForGame = await dealManager.getDealsForGame(gameId);
                    if (dealsForGame && dealsForGame.length > 0) {
                        const validPrices = dealsForGame
                            .map(d => d.deal && d.deal.discountedPriceUSD != null ? Number(d.deal.discountedPriceUSD) : null)
                            .filter(p => p != null && !isNaN(p));

                        if (validPrices.length > 0) {
                            bestDealPrice = Math.min(...validPrices);
                        }
                    }
                } catch (e) {
                    // Fallback silently if deal lookup fails
                }

                return {
                    ...game,
                    effectiveDisplayPrice: bestDealPrice != null ? bestDealPrice : game.lowestRegularPriceUSD
                };
            })
        );

        const mappedGames = gamesWithDeals.map(game => {

            // console.log(`[DEBUG] Game: "${game.title || game.name}" | lowestRegularPriceUSD:`, game.lowestRegularPriceUSD);
            const genreList = Array.isArray(game.genres) && game.genres.length > 0
                ? game.genres.join(", ")
                : (game.genres || "Digital");

            const platformList = Array.isArray(game.platforms) && game.platforms.length > 0
                ? game.platforms.join(", ")
                : (game.platforms || "PC / Console");

            const releaseYear = game.releaseDateUnixTimestamp
                ? new Date(game.releaseDateUnixTimestamp * 1000).getFullYear()
                : (game.released ? String(game.released).split("-")[0] : "TBA");

            const displayPrice = game.effectiveDisplayPrice != null
                ? `$${Number(game.effectiveDisplayPrice).toFixed(2)}`
                : "View Deals";

            return {
                id: game._id || game.id,
                title: game.title || game.name,
                thumbnail: game.igdbCoverURL || game.thumbnail || game.background_image || "/css/placeholder.jpg",
                genres: genreList,
                platforms: platformList,
                rating: displayPrice, // Live sale price on bottom left
                released: releaseYear,
                price: "View Deals"   // "View Deals" on bottom right
            };
        });

        res.json({
            games: mappedGames,
            page: pageNum,
            totalGames: totalMatches, // Full database count (~357+ games)
            totalPages: dynamicTotalPages,
            hasMore: pageNum < dynamicTotalPages
        });

    } catch (error) {
        console.error("Database Browse Error:", error.message);
        res.status(502).json({ error: "Unable to load games from the database." });
    }
}

async function getGameById(req, res) {
    const gameID = req.params.id;
    try {
        const game = await gameManager.getGameById(gameID);
        if (!game) {
            return res.status(404).send('Game not found');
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