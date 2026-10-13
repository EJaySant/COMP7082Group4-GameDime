require('dotenv').config();

const express = require("express");
const path = require("path");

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
    const titles = String(req.query.titles || "")
        .split(",")
        .map(title => title.trim())
        .filter(Boolean)
        .slice(0, 10);

    if (titles.length === 0) {
        return res.status(400).json({
            error: "Please provide game titles."
        });
    }

    const cacheKey = titles.join("|").toLowerCase();
    const cached = discoverCache.get(cacheKey);

    if (cached && Date.now() - cached.time < 5 * 60 * 1000) {
        return res.json(cached.games);
    }

    const api = "https://www.cheapshark.com/api/1.0";
    const headers = { "User-Agent": "GameDime/1.0" };

    try {
        // Fetch the store list only when we don't already have it.
        if (!cachedStores) {
            const response = await fetch(`${api}/stores`, {
                headers,
                signal: AbortSignal.timeout(10000)
            });

            if (!response.ok) {
                throw new Error("Could not load CheapShark stores.");
            }

            cachedStores = await response.json();
        }

        const storeNames = new Map(
            cachedStores.map(store => [
                String(store.storeID),
                store.storeName
            ])
        );

        // Search each requested title, with at most three searches at once.
        const searchResults = [];
        let nextIndex = 0;

        async function searchWorker() {
            while (nextIndex < titles.length) {
                const index = nextIndex++;

                const url = new URL(`${api}/games`);
                url.searchParams.set("title", titles[index]);
                url.searchParams.set("limit", "10");

                const response = await fetch(url, {
                    headers,
                    signal: AbortSignal.timeout(10000)
                });

                if (!response.ok) {
                    throw new Error("CheapShark game search failed.");
                }

                const results = await response.json();

                const normalize = value =>
                    String(value || "")
                        .toLowerCase()
                        .replace(/[^a-z0-9]/g, "");

                const wanted = normalize(titles[index]);

                const match =
                    results.find(game =>
                        normalize(game.external) === wanted
                    ) ||
                    results.find(game => {
                        const found = normalize(game.external);
                        return found.includes(wanted) ||
                            wanted.includes(found);
                    });

                searchResults[index] = match || null;
            }
        }

        await Promise.all([
            searchWorker(),
            searchWorker(),
            searchWorker()
        ]);

        const uniqueGames = [
            ...new Map(
                searchResults
                    .filter(Boolean)
                    .map(game => [game.gameID, game])
            ).values()
        ];

        if (uniqueGames.length === 0) {
            discoverCache.set(cacheKey, {
                time: Date.now(),
                games: []
            });

            return res.json([]);
        }

        // Fetch deal details for all matched games in one request.
        const ids = uniqueGames.map(game => game.gameID);
        const detailsUrl = new URL(`${api}/games`);
        detailsUrl.searchParams.set("ids", ids.join(","));

        const detailsResponse = await fetch(detailsUrl, {
            headers,
            signal: AbortSignal.timeout(10000)
        });

        if (!detailsResponse.ok) {
            throw new Error("Could not load CheapShark deal details.");
        }

        const details = await detailsResponse.json();

        const games = uniqueGames.map(game => {
            const gameDetails = details[game.gameID];
            const deals = gameDetails?.deals || [];

            const cheapestDeal = deals
                .filter(deal =>
                    Number.isFinite(Number(deal.price)) &&
                    Number(deal.price) >= 0
                )
                .sort((a, b) =>
                    Number(a.price) - Number(b.price)
                )[0];

            const dealID = cheapestDeal?.dealID ||
                game.cheapestDealID;

            return {
                gameID: game.gameID,
                title: game.external,
                thumbnail: game.thumb,
                cheapestPrice: cheapestDeal?.price ??
                    game.cheapest ??
                    null,
                storeID: cheapestDeal?.storeID ?? null,
                storeName: cheapestDeal
                    ? storeNames.get(String(cheapestDeal.storeID)) ||
                      "Unknown store"
                    : null,
                dealID,
                dealUrl: dealID
                    ? `https://www.cheapshark.com/redirect?dealID=${dealID}`
                    : null
            };
        }).filter(game =>
            game.cheapestPrice !== null &&
            game.cheapestPrice !== undefined
        );

        discoverCache.set(cacheKey, {
            time: Date.now(),
            games
        });

        res.json(games);
    } catch (error) {
        console.error("Discover API error:", error.message);

        res.status(502).json({
            error: "Could not retrieve games from CheapShark."
        });
    }
});


app.listen(PORT, () => {
    console.log(`GameDime running at http://localhost:${PORT}`);
});
