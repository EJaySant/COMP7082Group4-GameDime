const gameManager = require('../managers/gameManager');
const dealManager = require('../managers/dealManager');

async function getGames(req, res) {
    try {
        const { search, genre, platform, sortBy, page = 1 } = req.query;
        const pageNum = parseInt(page, 10) || 1;
        const limitNum = 24;

        const rawgApiKey = process.env.RAWG_API_KEY;
        if (!rawgApiKey) {
            return res.status(500).json({ error: "RAWG API key is missing in environment variables." });
        }

        const apiUrl = new URL("https://api.rawg.io/api/games");
        apiUrl.searchParams.set("key", rawgApiKey);
        apiUrl.searchParams.set("page", String(pageNum));
        apiUrl.searchParams.set("page_size", String(limitNum));

        // Filter by title search
        if (search) {
            apiUrl.searchParams.set("search", search);
        }

        // Filter by genre slug (e.g., 'action', 'role-playing-games-rpg', 'indie')
        if (genre && genre !== "all") {
            apiUrl.searchParams.set("genres", genre);
        }

        // Filter by parent platform (e.g., 4 for PC, 1 for PlayStation, 2 for Xbox, 7 for Nintendo)
        if (platform && platform !== "all") {
            apiUrl.searchParams.set("parent_platforms", platform);
        }

        // Apply RAWG ordering parameters
        if (sortBy) {
            switch (sortBy) {
                case "rating":
                    apiUrl.searchParams.set("ordering", "-rating");
                    break;
                case "released":
                    apiUrl.searchParams.set("ordering", "-released");
                    break;
                case "name":
                    apiUrl.searchParams.set("ordering", "name");
                    break;
                case "popularity":
                default:
                    apiUrl.searchParams.set("ordering", "-added");
                    break;
            }
        } else {
            apiUrl.searchParams.set("ordering", "-added"); // Default to most added/popular
        }

        const response = await fetch(apiUrl, { signal: AbortSignal.timeout(15000) });
        if (!response.ok) throw new Error(`RAWG API error: ${response.statusText}`);

        const data = await response.json();
        const totalMatches = data.count || 0; // Live total count matching active filters
        const dynamicTotalPages = Math.max(1, Math.ceil(totalMatches / limitNum));

        const mappedGames = (data.results || []).map(game => {
            // Extract primary genre names
            const genreList = game.genres && game.genres.length > 0
                ? game.genres.map(g => g.name).slice(0, 2).join(" / ")
                : "Digital";

            // Extract main platform names
            const platformList = game.parent_platforms && game.parent_platforms.length > 0
                ? game.parent_platforms.map(p => p.platform.name).slice(0, 3).join(", ")
                : "PC / Console";

            return {
                id: game.id,
                title: game.name,
                thumbnail: game.background_image || "/css/placeholder.jpg",
                genres: genreList,
                platforms: platformList,
                rating: game.rating ? game.rating.toFixed(1) : "N/A",
                released: game.released ? game.released.split("-")[0] : "TBA",
                price: "View Deals" // RAWG covers catalog metadata; pricing can link to CheapShark deal search
            };
        });

        res.json({
            games: mappedGames,
            page: pageNum,
            totalGames: totalMatches,
            totalPages: dynamicTotalPages,
            hasMore: pageNum < dynamicTotalPages
        });
    } catch (error) {
        console.error("RAWG Browse API Error:", error.message);
        res.status(502).json({ error: "Unable to load games from RAWG." });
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

module.exports = {
    getGames,
    getGameById,
    getGamesByTitle,
    getGamesByGenre,
    getGamesByPlatform,
    getGamesByIsoCountryCode
};