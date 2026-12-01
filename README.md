"COMP7082 Group 4 - GameDime" 
# GameDime

## Overview
GameDime is a web-based video game deal aggregator that helps users find the best deal on video games across multiple platforms so that they always have the best deal. It allows users to browse and filter discounted games across storefronts, inspect individual game deal pages, register and authenticate user accounts, manage a personal wishlist, and receive automated email notifications for wishlisted games.

* **Course:** COMP 7082
* **Group:** Group 4 (`COMP7082Group4-GameDime`)

---

## Tech Stack

### Frontend
* **EJS (Embedded JavaScript Templates)** & **Vanilla JavaScript / CSS**
* **Purpose:** Server-rendered views (`views/`) paired with client-side interactivity (`public/js/`) for deal carousels, filtering, authentication, and wishlist toggling.

### Backend
* **Node.js & Express**
* **Architecture:** Layered MVC-style architecture separated into `controllers/`, `managers/`, `repositories/`, and `models/`.
* **Sessions & Email:** `express-session` for cookie-based user sessions and `emailManager.js` for wishlist sale notifications.

### Database & External APIs
* **MongoDB (MongoDB Atlas):** Stores games, deals, storefronts, users, and wishlist data via `databaseConnection.js` and `repositories/`.
* **IGDB API:** Supplies game metadata (switched from RAWG due to RAWG downtime).
* **CheapShark API:** Supplies game prices and deal listings across storefronts.

### Testing
* **Vitest:** Unit tests for managers and repositories (`tests/unit/`).
* **Node.js Test Runner (`node --test`):** Authentication and wishlist integration/unit suites (`tests/auth/`, `tests/wishlist/`).
* **Playwright:** End-to-end (E2E) browser tests (`tests/e2e/`).

---

## Repository Structure

```text
COMP7082Group4-GameDime/
|- controllers/              # Express route handlers (deal, game, storefront, user, wishlist)
|- managers/                 # Business logic, validation, password hashing, and periodic jobs
|- models/                   # Domain classes, enums (genre, platform, country), and error handlers
|- public/
|  |- css/                   # Page and component stylesheets
|  `- js/                    # Client-side scripts (browse, home, login, wishlist)
|- repositories/             # MongoDB data-access layer
|- tests/
|  |- auth/                  # UserManager and UserRepository test suites
|  |- e2e/                   # Playwright end-to-end browser tests
|  |- unit/                  # Vitest unit tests for managers and repositories
|  `- wishlist/              # Wishlist database, formatting, and sale email tests
|- views/
|  |- templates/             # Reusable EJS card/header/footer partials
|  `- *.ejs                  # Top-level page templates (home, browse, gameDeals, login, register, wishlist, view404)
|- databaseConnection.js     # MongoDB client initialization and connection helper
|- dev.env                   # Shared development environment configuration template/defaults
|- package.json              # Dependencies and npm scripts
|- playwright.config.js      # Playwright test runner and webServer configuration
|- server.js                 # Express application entry point and route definitions
|- testEmail.js              # Standalone email notification test utility
|- vitest.config.mjs         # Vitest test configuration
`- README.md
```

---

## Routes & REST Endpoints

All routes are served from the Express server at `http://localhost:8000` by default.

### Page Routes (HTML / EJS Views)
* `GET /` — Render the homepage with category cards, featured deals, price cards, and personalized recommendations (when logged in)
* `GET /browse` — Render the game browse and filter page
* `GET /game-deals/:id` — Render deal details for a specific game ID
* `GET /wishlist` — Render the user's wishlist page
* `GET /register` — Render the user registration page
* `GET /login` — Render the user login page
* `GET /logout` — Destroy the active session and redirect to `/`
* `GET *` — Render the 404 error page (`view404.ejs`)

### Authentication Form Endpoints
* `POST /register` — Create a new user account (`userController.postRegister`)
* `POST /login` — Authenticate user credentials and initialize session (`userController.postLogin`)

### JSON REST API Endpoints
#### Games & Browse
* `GET /api/browse` — Retrieve filtered/paginated games (`gameController.getGames`)
* `GET /api/filter-options` — Retrieve available filter options such as genres, platforms, and storefronts (`gameController.getFilterOptions`)

#### Wishlist
* `GET /api/wishlist` — Retrieve wishlist items for the current session user (`wishlistController.getWishlist`)
* `POST /api/wishlist/toggle` — Add or remove a game from the current user's wishlist (`wishlistController.toggleWishlistItem`)

---

## Local Development Setup

### Prerequisites

| Tool | Version | Purpose |
| :--- | :--- | :--- |
| **Node.js** | 18+ (20+ recommended) | JavaScript runtime for Express server and test suites |
| **npm** | 9+ | Package management and script execution |
| **MongoDB Atlas** | Cloud / Cluster | Primary document database |
| **Playwright Browsers** | Chromium | Headless browser execution for E2E tests |
| **Git** | Latest | Version control |

### Step 1: Clone the Repository

```bash
git clone [https://github.com/EJaySant/COMP7082Group4-GameDime.git](https://github.com/EJaySant/COMP7082Group4-GameDime.git)
cd COMP7082Group4-GameDime
```

### Step 2: Install Dependencies

```bash
npm install
```

Install Playwright's Chromium binary if running E2E tests on a fresh machine:

```bash
npx playwright install chromium
```

### Step 3: Configure Environment Variables

Create a `.env` file in the project root (using `dev.env` as a reference if applicable) with your MongoDB, RAWG API, and session credentials:

```env
PORT=8000
SESSION_SECRET=gamedime-secret-key

# IGDB API
IGDB_CLIENT_ID=your_igdb_client_id
IGDB_CLIENT_SECRET=your_igdb_client_secret

# MongoDB Atlas Connection
MONGODB_HOST=your-cluster.mongodb.net
MONGODB_USER=your_mongodb_username
MONGODB_PASSWORD=your_mongodb_password
MONGODB_DATABASE=your_database_name
```

> **Important:** Ensure your MongoDB Atlas cluster is active and your current public IP address is added to **Network Access** in MongoDB Atlas.

### Step 4: Start the Application

```bash
node server.js
```

The server will start and print:

```text
GameDime running at http://localhost:8000
```

Open `http://localhost:8000` in your browser to use the application.

---

## Troubleshooting

| Error / Symptom | Cause | Fix |
| :--- | :--- | :--- |
| `MongoServerSelectionError` / `ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR` | MongoDB Atlas rejected the TLS handshake (usually due to an unwhitelisted IP address or a paused Atlas cluster) | Log into MongoDB Atlas → **Network Access** and add your current IP (or `0.0.0.0/0` for dev), and confirm the cluster is active |
| `Error: Timed out waiting 15000ms from config.webServer` during `npm run test:e2e` | Playwright probes `GET /` on startup; if MongoDB queries on `/` hang or port `8000` is blocked by a stale process, the probe times out | Verify MongoDB Atlas connectivity first, and check for stale listeners on port `8000` (`netstat -ano \| findstr :8000` on Windows) |
| `Cannot find module` or missing dependency errors | Dependencies out of sync after pulling updates from `dev` | Run `npm install` in the repository root |
| `Executable doesn't exist` when running Playwright | Chromium browser binary has not been downloaded yet | Run `npx playwright install chromium` |
| Email notifications failing during local tests | Missing or invalid SMTP/email credentials in `.env` | Verify email environment variables and test standalone with `node testEmail.js` |

---

## Known Issues & Scope Changes

### Known Issues
* **MongoDB Atlas IP Whitelisting / TLS Errors:** Running the server, repository tests (`tests/auth/userRepository.test.js`), or E2E tests from an unwhitelisted IP address causes `MongoServerSelectionError` (`ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR`), which also delays `GET /` beyond Playwright's 15-second `webServer` timeout.
* **Background Deal/View Schedulers Disabled on Startup:** Periodic background jobs `dealManager.scanDealsPeriodicallyHours(24)` and `gameManager.resetDailyViewCounts()` are currently commented out in `server.js` to avoid unnecessary API/database load during local runs; only `wishlistManager.notifyPeriodicallyHours(24)` runs automatically.
* **Local Development Session Fallback:** If `SESSION_SECRET` is omitted from `.env`, `server.js` falls back to a hardcoded default development secret (`gamedime-secret-key`).

### Scope Changes
* **Foreign Markets Excluded:** Initial plans to support foreign markets were not included in the final release.
* **Sale-Transition Email Notifications Adjusted:** Real-time/transition notifications triggered specifically at the moment a game first enters a sale were not implemented as originally intended, as the dataset currently contains games already on sale (`isoCountryCodeEnum.js` and `emailManager.js` reflect the current scope).
* **Console Coverage Limited by API Data:** Support for certain consoles was constrained or omitted because required platform/deal details were not available from external APIs (`platformEnum.js`).

---

## Running Tests

### Unit & Auth Tests (`npm test`)
Runs all Vitest unit tests in `tests/unit/` followed by Node's built-in test runner on `tests/auth/*.test.js`:

```bash
npm test
```

### Vitest Unit Tests Only
Runs mocked unit tests for managers and repositories without requiring a live database connection:

```bash
npm run test:unit
```

### Wishlist Test Suites
Runs the wishlist database, formatting, and sale email notification suites using Node's test runner:

```bash
node --test tests/wishlist/*.test.js
```

### Playwright End-to-End (E2E) Tests
Runs browser-based user flow tests in `tests/e2e/home-browse-flows.spec.js`:

```bash
npm run test:e2e
```

*Playwright automatically launches `node server.js` at `http://localhost:8000` (or reuses an existing server running on port `8000`).*

---

## Folder Organization Rules

* `controllers/` — Express HTTP request/response handling only; delegates business logic to `managers/`.
* `managers/` — Business rules, data transformation, password hashing, email notifications, and scheduled background jobs.
* `repositories/` — Direct MongoDB collection queries and persistence logic.
* `models/` — Domain entity definitions, enums (`genreEnum.js`, `platformEnum.js`, `isoCountryCodeEnum.js`), and custom error handlers.
* `views/` — Server-rendered EJS templates; reusable UI cards and layout partials belong in `views/templates/`.
* `public/` — Client-side static assets separated into `public/css/` and `public/js/`.
* `tests/` — Automated tests organized by scope: `unit/` (Vitest), `auth/`, `wishlist/`, and `e2e/` (Playwright).

---

## Authentication

GameDime uses **server-side session authentication** powered by `express-session`.

* **Registration (`POST /register`):** `userManager` hashes user passwords in `salt:hash` format before persisting new users via `userRepository`.
* **Login (`POST /login`):** Verifies credentials against MongoDB and stores user identity fields (`userId`, `username`) in `req.session`.
* **Session Middleware:** Global middleware in `server.js` exposes `res.locals.username` to all EJS templates so navigation headers and conditional UI states update automatically.
* **Logout (`GET /logout`):** Calls `req.session.destroy()` and redirects the user back to `/`.
* **Session Secret:** Configured via `SESSION_SECRET` in `.env` (falls back to `'gamedime-secret-key'` in local development if unset).

---

## Deployment Notes

* **Runtime Entry Point:** The application runs as a single Node.js process via `node server.js`, listening on `process.env.PORT || 8000`.
* **Environment Variables:** Ensure `PORT`, `SESSION_SECRET`, `RAWG_API_KEY`, `MONGODB_HOST`, `MONGODB_USER`, `MONGODB_PASSWORD`, and `MONGODB_DATABASE` (plus any email service variables used by `emailManager.js`) are configured in the target hosting environment rather than committing `.env`.
* **Database Network Access:** Any cloud host or deployment server running GameDime must have its outbound IP address whitelisted in MongoDB Atlas Network Access.
* **Background Jobs:** `server.js` initializes periodic background tasks (`wishlistManager.notifyPeriodicallyHours(24)`) on startup, so the application should be deployed on a persistent Node.js host rather than a stateless serverless function.