require("dotenv").config();

const path = require("path");
const express = require("express");
const session = require("express-session");

const dealManager = require("./managers/dealManager");
const gameController = require("./controllers/gameController");
const dealController = require("./controllers/dealController");
const userController = require('./controllers/userController');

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

// Middleware for parsing form data and sessions
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET || 'gamedime-secret-key',
    resave: false,
    saveUninitialized: false
}));

app.use((req, res, next) => {
    res.locals.username = req.session ? req.session.username : null;
    next();
});

// User Authentication Routes
app.get('/register', (req, res) => userController.getRegister(req, res));
app.post('/register', (req, res) => userController.postRegister(req, res));
app.get('/login', (req, res) => userController.getLogin(req, res));
app.post('/login', (req, res) => userController.postLogin(req, res));
app.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) console.error("Error destroying session:", err);
        res.redirect('/');
    });
});

// dealManager.scanDealsPeriodicallyHours(24);

// Homepage.
app.get("/", async (req, res) => {
    res.render("home", {
        // discoverTabs: dealController.getDiscoverTabs(),
        categoryCards: dealController.getCategoryCards(),
        carouselCategories: dealController.getCategoryCount(),
        deals: await dealController.getDeals()
    });
});



app.get("/game-deals/:id", gameController.getGameById);


app.get("/wishlist", (req, res) => {
    res.render("wishlist");
});

app.get("/browse", (req, res) => {
    res.render("browse");
});

app.get("/api/filter-options", gameController.getFilterOptions);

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

app.get("/api/discover", dealController.getDeals);

app.get("/api/browse", gameController.getGames);

app.get("*dummy", (req, res) => {
    res.status(404).render("view404");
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
