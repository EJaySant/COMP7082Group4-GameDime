/**
 * Express entry point configuring middleware, sessions, periodic wishlist sale checks, page/API routes, and 404 handling for GameDime.
 *
 * Responsibilities:
 * - Configures EJS views, static asset paths (`/css`, `/js`), body parsers, session middleware, and `res.locals.username`.
 * - Registers authentication routes (`/register`, `/login`, `/logout`), home dashboard rendering (`/`), game detail (`/game-deals/:id`), wishlist routes (`/wishlist`, `/api/wishlist`, `/api/wishlist/toggle`), catalog browsing (`/browse`, `/api/browse`, `/api/filter-options`), and fallback `404` rendering (`view404`).
 * - Starts the 24-hour periodic wishlist sale notification job and listens on `process.env.PORT || 8000`.
 *
 * Dependencies: dotenv, path, express, express-session, ./managers/dealManager, ./managers/gameManager, ./controllers/gameController, ./controllers/dealController, ./controllers/userController, ./controllers/wishlistController, ./managers/wishlistManager
 * Used by: Application runtime (`node server.js`)
 */
require("dotenv").config();

const path = require("path");
const express = require("express");
const session = require("express-session");

const dealManager = require("./managers/dealManager");
const gameManager = require("./managers/gameManager");
const gameController = require("./controllers/gameController");
const dealController = require("./controllers/dealController");
const userController = require('./controllers/userController');
const wishlistController = require("./controllers/wishlistController");
const wishlistManager = require("./managers/wishlistManager");

const app = express();
const PORT = process.env.PORT || 8000;

const rawgApiKey = process.env.RAWG_API_KEY;
const mongodbHost = process.env.MONGODB_HOST;
const mongodbUser = process.env.MONGODB_USER;
const mongodbPassword = process.env.MONGODB_PASSWORD;
const mongodbDatabase = process.env.MONGODB_DATABASE;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use("/css", express.static(path.join(__dirname, "public", "css")));
app.use("/js", express.static(path.join(__dirname, "public", "js")));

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
// gameManager.resetDailyViewCounts(); 
wishlistManager.notifyPeriodicallyHours(24);

app.get("/", async (req, res) => {
    const [categoryCards, deals, priceCards, recommendedGames] = await Promise.all([
        dealController.getCategoryCards(),
        dealController.getDeals(),
        dealController.getPriceCards(),
        req.session.userId ? gameManager.getRecommendedGames(req.session.userId) : null
    ]);

    res.render("home", {
        categoryCards,
        carouselCategories: categoryCards.length,
        deals,
        recommendedGames,
        priceCards
    });
});


app.get("/game-deals/:id", gameController.getGameById);

app.get("/wishlist", (req, res) => wishlistController.getWishlistPage(req, res));
app.get("/api/wishlist", (req, res) => wishlistController.getWishlist(req, res));
app.post("/api/wishlist/toggle", (req, res) => wishlistController.toggleWishlistItem(req, res));

app.get("/browse", (req, res) => {
    res.render("browse");
});

app.get("/api/filter-options", gameController.getFilterOptions);

app.get("/api/browse", gameController.getGames);

app.get("*dummy", (req, res) => {
    res.status(404).render("view404");
});

app.listen(PORT, () => {
    console.log(`GameDime running at http://localhost:${PORT}`);
});