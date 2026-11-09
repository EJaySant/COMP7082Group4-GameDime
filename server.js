require("dotenv").config();

const path = require("path");
const express = require("express");

const app = express();
const PORT = process.env.PORT || 8000;

// Secrets START
const rawgApiKey = process.env.RAWG_API_KEY;
const mongodbHost = process.env.MONGODB_HOST;
const mongodbUser = process.env.MONGODB_USER;
const mongodbPassword = process.env.MONGODB_PASSWORD;
const mongodbDatabase = process.env.MONGODB_DATABASE;
// Secrets END

// Configure EJS templates.
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Serve CSS and JavaScript from the public folder.
app.use("/css", express.static(path.join(__dirname, "public", "css")));
app.use("/js", express.static(path.join(__dirname, "public", "js")));


// Homepage.
app.get("/", (req, res) => {
    res.render("home");
});

app.get("/login", (req, res) => {
    res.render("login");
});

app.get("/game-deals/:id", (req, res) => {
    const gameID = req.params.id;
    res.render("gameDeals", { gameID });
});

app.get("/wishlist", (req, res) => {
    res.render("wishlist");
});

app.get("/api/games", async (req, res) => {
    try {
        const title = req.query.title?.trim();

        if (!title) {
            return res.status(400).json({
                error: "Please provide a game title to search for."
            });
        }

        const headers = {
            "User-Agent": "GameDime/1.0"
        };

        async function fetchCheapShark(url) {
            const response = await fetch(url, {
                headers,
                signal: AbortSignal.timeout(10000)
            });

            if (!response.ok) {
                throw new Error(
                    `CheapShark returned status ${response.status}`
                );
            }

            return response.json();
        }

        // 1. Search for games by title.
        const searchUrl = new URL(
            "https://www.cheapshark.com/api/1.0/games"
        );

        searchUrl.searchParams.set("title", title);
        searchUrl.searchParams.set("limit", "10");

        const games = await fetchCheapShark(searchUrl);

        if (games.length === 0) {
            return res.json([]);
        }

        // 2. Look up all deals for these games in one request.
        const detailsUrl = new URL(
            "https://www.cheapshark.com/api/1.0/games"
        );

        detailsUrl.searchParams.set(
            "ids",
            games.map(game => game.gameID).join(",")
        );

        // 3. Get the store ID-to-name mapping.
        const storesUrl = new URL(
            "https://www.cheapshark.com/api/1.0/stores"
        );

        const [details, stores] = await Promise.all([
            fetchCheapShark(detailsUrl),
            fetchCheapShark(storesUrl)
        ]);

        const storeNames = Object.fromEntries(
            stores.map(store => [
                store.storeID,
                store.storeName
            ])
        );

        // 4. Return each game with its cheapest available deal.
        const results = games.map(game => {
            const gameDetails = details[game.gameID];

            const deals = gameDetails?.deals || [];

            const cheapestDeal = deals.reduce((lowest, deal) => {
                if (
                    !lowest ||
                    Number(deal.price) < Number(lowest.price)
                ) {
                    return deal;
                }

                return lowest;
            }, null);

            const dealID =
                cheapestDeal?.dealID || game.cheapestDealID;

            const storeID = cheapestDeal?.storeID;

            return {
                gameID: game.gameID,
                title: game.external,
                thumbnail: game.thumb,
                cheapestPrice: cheapestDeal
                    ? cheapestDeal.price
                    : game.cheapest,
                storeID: storeID || null,
                storeName: storeID
                    ? storeNames[storeID] || "Unknown store"
                    : null,
                dealID: dealID || null,
                dealUrl: dealID
                    ? `https://www.cheapshark.com/redirect?dealID=${dealID}`
                    : null
            };
        });

        res.json(results);
    } catch (error) {
        console.error("CheapShark API error:", error.message);

        res.status(502).json({
            error: "Unable to retrieve games from CheapShark right now."
        });
    }
});


const discoverCache = new Map();
let cachedStores = null;

app.get("/api/discover", async (req, res) => {
    const tab = req.query.tab || 'sellers';
    const cacheKey = `tab_${tab}`;
    const cached = discoverCache.get(cacheKey);

    if (cached && Date.now() - cached.time < 10 * 60 * 1000 && Array.isArray(cached.games) && cached.games.length > 0) {
        return res.json(cached.games);
    }

    const cheapSharkApi = "https://www.cheapshark.com/api/1.0";
    const headers = { "User-Agent": "GameDime/1.0" };

    try {
        if (!cachedStores) {
            try {
                const response = await fetch(`${cheapSharkApi}/stores`, { headers, signal: AbortSignal.timeout(5000) });
                if (response.ok) cachedStores = await response.json();
            } catch (e) {
                cachedStores = [];
            }
        }

        const storeNames = new Map((cachedStores || []).map(s => [String(s.storeID), s.storeName]));

        // 1. HANDLE SELLERS, SPECIALS, AND FREE USING CHEAPSHARK DEALS API
        if (['sellers', 'specials', 'free'].includes(tab)) {
            const dealsUrl = new URL(`${cheapSharkApi}/deals`);
            dealsUrl.searchParams.set("pageSize", "40");

            if (tab === 'sellers') dealsUrl.searchParams.set("sortBy", "Deal Rating");
            if (tab === 'specials') dealsUrl.searchParams.set("sortBy", "Savings");
            if (tab === 'free') {
                dealsUrl.searchParams.set("lowerPrice", "0");
                dealsUrl.searchParams.set("upperPrice", "0");
            }

            let response = await fetch(dealsUrl, { headers, signal: AbortSignal.timeout(5000) });
            let rawDeals = response.ok ? await response.json() : [];

            if (tab === 'free' && rawDeals.length === 0) {
                const fallbackUrl = new URL(`${cheapSharkApi}/deals`);
                fallbackUrl.searchParams.set("pageSize", "60");
                fallbackUrl.searchParams.set("sortBy", "Price");
                const fallbackRes = await fetch(fallbackUrl, { headers, signal: AbortSignal.timeout(5000) });
                if (fallbackRes.ok) {
                    const fallbackData = await fallbackRes.json();
                    rawDeals = fallbackData.filter(d => Number(d.salePrice) === 0 || Number(d.savings) === 100);
                }
            }

            const games = rawDeals.slice(0, 10).map(deal => ({
                gameID: deal.gameID,
                title: deal.title,
                thumbnail: deal.thumb,
                cheapestPrice: tab === 'free' ? "0.00" : deal.salePrice,
                storeID: deal.storeID,
                storeName: storeNames.get(String(deal.storeID)) || "Store",
                dealID: deal.dealID,
                dealUrl: `https://www.cheapshark.com/redirect?dealID=${deal.dealID}`
            }));

            if (games.length > 0) {
                discoverCache.set(cacheKey, { time: Date.now(), games });
                return res.json(games);
            }
        }

        // 2. HANDLE NEW RELEASES AND UPCOMING USING RAWG API + CHEAPSHARK PRICING
        if (['new', 'upcoming'].includes(tab)) {
            const rawgKey = process.env.RAWG_API_KEY;

            if (!rawgKey) {
                console.error("RAWG_API_KEY is missing from environment variables.");
                return res.json([]);
            }

            const rawgUrl = new URL("https://api.rawg.io/api/games");
            rawgUrl.searchParams.set("key", rawgKey);
            rawgUrl.searchParams.set("page_size", "10");

            const today = new Date().toISOString().split('T')[0];
            const sixMonthsAgo = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
            const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

            if (tab === 'new') {
                rawgUrl.searchParams.set("dates", `${sixMonthsAgo},${today}`);
                rawgUrl.searchParams.set("ordering", "-released");
            } else if (tab === 'upcoming') {
                rawgUrl.searchParams.set("dates", `${today},${nextYear}`);
                rawgUrl.searchParams.set("ordering", "released");
            }

            try {
                const rawgRes = await fetch(rawgUrl, {
                    headers: { "User-Agent": "GameDime/1.0" },
                    signal: AbortSignal.timeout(12000)
                });

                if (!rawgRes.ok) {
                    console.error(`RAWG API error status: ${rawgRes.status}`);
                    return res.json([]);
                }

                const rawgData = await rawgRes.json();
                const rawgGames = rawgData.results || [];

                const games = await Promise.all(rawgGames.map(async (rawgGame) => {
                    let cheapestPrice = tab === 'upcoming' ? "Coming Soon" : "$59.99";
                    let dealID = null;
                    let storeID = null;
                    let cheapSharkGameID = null;
                    let storeName = tab === 'upcoming' ? "Upcoming Release" : "Various Stores";

                    if (tab !== 'upcoming') {
                        try {
                            const cleanTitle = rawgGame.name.split(/[:–-]/)[0].trim();

                            const csUrl = new URL(`${cheapSharkApi}/games`);
                            csUrl.searchParams.set("title", cleanTitle);
                            csUrl.searchParams.set("limit", "1");

                            const csRes = await fetch(csUrl, { headers, signal: AbortSignal.timeout(3000) });
                            if (csRes.ok) {
                                const csData = await csRes.json();
                                if (csData && csData.length > 0) {
                                    cheapSharkGameID = csData[0].gameID;
                                    if (csData[0].cheapest) {
                                        cheapestPrice = `${csData[0].cheapest}`;
                                    }
                                    dealID = csData[0].cheapestDealID || null;
                                }
                            }
                        } catch (e) {
                            // Fallback if network/timeout fails
                        }
                    }

                    return {
                        gameID: cheapSharkGameID || rawgGame.id,
                        title: rawgGame.name,
                        thumbnail: rawgGame.background_image || null,
                        cheapestPrice: cheapestPrice,
                        storeID: storeID,
                        storeName: storeName,
                        dealID: dealID,
                        dealUrl: dealID ? `https://www.cheapshark.com/redirect?dealID=${dealID}` : `https://rawg.io/games/${rawgGame.slug}`
                    };
                }));

                if (games.length > 0) {
                    discoverCache.set(cacheKey, { time: Date.now(), games });
                    return res.json(games);
                }
            } catch (rawgErr) {
                console.error("RAWG fetch failed:", rawgErr.message);
            }
        }

        res.json([]);

    } catch (error) {
        console.error("Discover API error:", error.message);
        res.status(502).json({ error: "Could not retrieve games." });
    }
});

// app.get("/api/microsoft-deals", async (req, res) => {
//     try {
//         const title = req.query.title?.trim();
//         const itadApiKey = process.env.ITAD_API_KEY;

//         if (!itadApiKey) {
//             return res.status(500).json({ error: "ITAD_API_KEY is missing in environment variables." });
//         }

//         if (!title) {
//             return res.status(400).json({ error: "Please provide a game title to search." });
//         }

//         const headers = { 
//             "User-Agent": "GameDime/1.0",
//             "Content-Type": "application/json"
//         };

//         const searchUrl = new URL("https://api.isthereanydeal.com/games/search/v1");
//         searchUrl.searchParams.set("key", itadApiKey);
//         searchUrl.searchParams.set("title", title);

//         const searchRes = await fetch(searchUrl, { headers, signal: AbortSignal.timeout(10000) });
//         if (!searchRes.ok) {
//             throw new Error(`ITAD Search failed with status ${searchRes.status}`);
//         }
            
//         const searchResults = await searchRes.json();
//         if (!searchResults || searchResults.length === 0) {
//             return res.json([]);
//         }

//         const gameId = searchResults[0].id;
//         const gameTitle = searchResults[0].title;

//         const overviewUrl = new URL("https://api.isthereanydeal.com/games/overview/v2");
//         overviewUrl.searchParams.set("key", itadApiKey);

//         const overviewRes = await fetch(overviewUrl, {
//             method: "POST",
//             headers,
//             body: JSON.stringify([gameId]),
//             signal: AbortSignal.timeout(10000)
//         });

//         if (!overviewRes.ok) { 
//             throw new Error(`ITAD Overview failed with status ${overviewRes.status}`);
//         }

//         const overviewData = await overviewRes.json();

//         res.json({
//             gameID: gameId,
//             title: gameTitle,
//             dealOverview: overviewData[0] || null
//         });

//     } catch (error) {
//         console.error("ITAD API error:", error.message);
//         res.status(502).json({ error: "Unable to retrieve Microsoft Store deals from IsThereAnyDeal." });
//     }
// });

app.listen(PORT, () => {
    console.log(`GameDime running at http://localhost:${PORT}`);
});

// Render the Browse View
app.get("/browse", (req, res) => {
    res.render("browse");
});


// RAWG-Powered Browse Endpoint with Native Genres & Accurate Pagination
app.get("/api/browse", async (req, res) => {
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
});