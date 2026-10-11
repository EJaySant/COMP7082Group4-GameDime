
"use strict";

// --------------------------------------------------
// 1. SAMPLE GAME DATA
// These are demonstration prices, not live prices.
// --------------------------------------------------

const gameTabs = {
    new: {
        label: "Popular New Releases",
        games: [
            ["Monster Hunter Wilds", "Action", 69.99, "Steam", 0],
            ["Kingdom Come: Deliverance II", "RPG", 59.99, "Steam", 0],
            ["DOOM: The Dark Ages", "Action", 69.99, "Steam", 0],
            ["Split Fiction", "Adventure", 49.99, "EA", 0],
            ["Clair Obscur: Expedition 33", "RPG", 49.99, "Steam", 0],
            ["Schedule I", "Simulation", 19.99, "Steam", 0],
            ["R.E.P.O.", "Horror", 9.99, "Steam", 0],
            ["The First Berserker: Khazan", "Action", 59.99, "Steam", 0],
            ["Blue Prince", "Adventure", 29.99, "Steam", 0],
            ["Assassin's Creed Shadows", "Adventure", 69.99, "Ubisoft", 0]
        ]
    },

    sellers: {
        label: "Top Sellers",
        games: [
            ["Counter-Strike 2", "Action", 0, "Steam", 0],
            ["PUBG: Battlegrounds", "Action", 0, "Steam", 0],
            ["Baldur's Gate 3", "RPG", 59.99, "Steam", 0],
            ["Elden Ring", "RPG", 59.99, "Steam", 0],
            ["Grand Theft Auto V", "Action", 29.99, "Steam", 0],
            ["Cyberpunk 2077", "RPG", 59.99, "GOG", 0],
            ["Stardew Valley", "Simulation", 14.99, "Steam", 0],
            ["Helldivers 2", "Action", 39.99, "Steam", 0],
            ["Red Dead Redemption 2", "Adventure", 59.99, "Steam", 0],
            ["Palworld", "Adventure", 29.99, "Steam", 0]
        ]
    },

    upcoming: {
        label: "Popular Upcoming",
        games: [
            ["Hollow Knight: Silksong", "Adventure", null, "TBA", 0],
            ["Grand Theft Auto VI", "Action", null, "TBA", 0],
            ["Fable", "RPG", null, "TBA", 0],
            ["The Witcher IV", "RPG", null, "TBA", 0],
            ["Marvel's Wolverine", "Action", null, "TBA", 0],
            ["Light No Fire", "Adventure", null, "TBA", 0],
            ["Slay the Spire 2", "Strategy", null, "TBA", 0],
            ["Subnautica 2", "Adventure", null, "TBA", 0],
            ["Cairn", "Adventure", null, "TBA", 0],
            ["Replaced", "Action", null, "TBA", 0]
        ]
    },

    specials: {
        label: "Specials",
        games: [
            ["The Witcher 3: Wild Hunt", "RPG", 7.99, "Steam", 80],
            ["Hades", "Action", 9.99, "Steam", 50],
            ["Terraria", "Adventure", 4.99, "Steam", 50],
            ["Hollow Knight", "Adventure", 7.49, "Steam", 50],
            ["DOOM Eternal", "Action", 9.99, "Steam", 75],
            ["Slay the Spire", "Strategy", 6.24, "Steam", 75],
            ["Civilization VI", "Strategy", 5.99, "Steam", 90],
            ["No Man's Sky", "Adventure", 23.99, "Steam", 60],
            ["The Sims 4", "Simulation", 0, "EA", 0],
            ["Borderlands 3", "Action", 5.99, "Steam", 90]
        ]
    },

    free: {
        label: "Trending Free",
        games: [
            ["Marvel Rivals", "Action", 0, "Steam", 0],
            ["Apex Legends", "Action", 0, "Steam", 0],
            ["Dota 2", "Strategy", 0, "Steam", 0],
            ["Warframe", "Action", 0, "Steam", 0],
            ["The Sims 4", "Simulation", 0, "EA", 0],
            ["Overwatch 2", "Action", 0, "Battle.net", 0],
            ["Path of Exile 2", "RPG", 0, "Steam", 0],
            ["Once Human", "Adventure", 0, "Steam", 0],
            ["The Finals", "Action", 0, "Steam", 0],
            ["Fall Guys", "Casual", 0, "Epic Games", 0]
        ]
    }
};

// Give each sample game the same shape so rendering is reusable.
for (const section of Object.values(gameTabs)) {
    section.games = section.games.map(
        ([title, genre, price, store, discount]) => ({
            title,
            genre,
            price,
            store,
            discount
        })
    );
}

// --------------------------------------------------
// 2. CATEGORY CAROUSEL DATA
// Four categories are visible at a time on desktop.
// --------------------------------------------------

const categories = [
    { name: "Action", description: "Fast-paced combat", symbol: "⚔", color: "#8b3b45" },
    { name: "Adventure", description: "Explore new worlds", symbol: "➤", color: "#28675e" },
    { name: "RPG", description: "Build your character", symbol: "✦", color: "#634c89" },
    { name: "Strategy", description: "Plan your next move", symbol: "♟", color: "#77633a" },
    { name: "Simulation", description: "Create and manage", symbol: "⚙", color: "#356c89" },
    { name: "Horror", description: "Face your fears", symbol: "☾", color: "#59394f" },
    { name: "Racing", description: "Race to the finish", symbol: "➜", color: "#865332" },
    { name: "Indie", description: "Discover hidden gems", symbol: "★", color: "#486c46" },
    { name: "Casual", description: "Pick up and play", symbol: "♥", color: "#8b5273" },
    { name: "Sports", description: "Compete and win", symbol: "●", color: "#42704e" },
    { name: "Multiplayer", description: "Play together", symbol: "♧", color: "#426b83" },
    { name: "Open World", description: "Explore freely", symbol: "◎", color: "#70643b" }
];

// --------------------------------------------------
// 3. PAGE STATE
// --------------------------------------------------

let activeTab = "new";
let searchTerm = "";
let categoryPage = 0;

const categoryTrack = document.getElementById("category-track");
const categoryDots = document.getElementById("category-dots");
const gameList = document.getElementById("game-list");
const emptyMessage = document.getElementById("empty-message");
const resultsDescription = document.getElementById("results-description");
const tabsContainer = document.getElementById("game-tabs");

// --------------------------------------------------
// 4. CATEGORY CAROUSEL
// Category cards navigate to their own pages.
// They do not filter Discover Games.
// --------------------------------------------------

function getVisibleCategoryCount() {
    if (window.innerWidth <= 520) return 1;
    if (window.innerWidth <= 850) return 2;
    return 4;
}

function renderCategories() {
    const visibleCount = getVisibleCategoryCount();
    const maxPage = Math.max(
        0,
        Math.ceil(categories.length / visibleCount) - 1
    );

    categoryPage = Math.min(categoryPage, maxPage);

    categoryTrack.innerHTML = categories.map(category => {
        const slug = category.name.toLowerCase().replace(/\s+/g, "-");

        return `
            <a
                class="category-card"
                href="/categories/${slug}"
                data-symbol="${category.symbol}"
                style="--tile-color: ${category.color}"
            >
                <span class="category-card-content">
                    <h3>${category.name}</h3>
                    <p>${category.description}</p>
                </span>
            </a>
        `;
    }).join("");

    const cardWidth = categoryTrack.querySelector(".category-card")
        ?.getBoundingClientRect().width || 0;

    const gap = 12;
    const offset = categoryPage * visibleCount * (cardWidth + gap);

    categoryTrack.style.transform = `translateX(-${offset}px)`;

    const pageCount = maxPage + 1;

    categoryDots.innerHTML = Array.from(
        { length: pageCount },
        (_, index) => `
            <button
                type="button"
                class="carousel-dot ${index === categoryPage ? "active" : ""}"
                data-page="${index}"
                aria-label="Go to category page ${index + 1}"
                aria-current="${index === categoryPage ? "true" : "false"}"
            ></button>
        `
    ).join("");
}

document.getElementById("category-prev").addEventListener("click", () => {
    const count = getVisibleCategoryCount();
    const maxPage = Math.max(0, Math.ceil(categories.length / count) - 1);

    categoryPage = (categoryPage - 1 + maxPage + 1) % (maxPage + 1);
    renderCategories();
});

document.getElementById("category-next").addEventListener("click", () => {
    const count = getVisibleCategoryCount();
    const maxPage = Math.max(0, Math.ceil(categories.length / count) - 1);

    categoryPage = (categoryPage + 1) % (maxPage + 1);
    renderCategories();
});

categoryDots.addEventListener("click", event => {
    const dot = event.target.closest("[data-page]");
    if (!dot) return;

    categoryPage = Number(dot.dataset.page);
    renderCategories();
});

let resizeTimer;

window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(renderCategories, 100);
});

// --------------------------------------------------
// 5. GAME LIST RENDERING AND SEARCH
// Discover Games is independent of category and price cards.
// --------------------------------------------------

function formatPrice(price) {
    if (price === null || price === undefined) {
        return "TBA";
    }

    if (price === 0) {
        return "Free";
    }

    return `$${price.toFixed(2)}`;
}

function getFilteredGames() {
    const games = gameTabs[activeTab].games;

    return games.filter(game => {
        return (
            game.title.toLowerCase().includes(searchTerm) ||
            game.genre.toLowerCase().includes(searchTerm)
        );
    });
}

function renderGameRow(game) {
    const originalPrice = game.discount > 0
        ? game.price / (1 - game.discount / 100)
        : null;

    const priceClass = game.price === 0 ? "free-price" : "";

    const row = document.createElement("article");
    row.className = "game-row";

    const art = document.createElement("div");
    art.className = "game-art";
    art.setAttribute("aria-hidden", "true");
    art.textContent = game.title.charAt(0);

    const info = document.createElement("div");
    info.className = "game-info";

    const title = document.createElement("h3");
    title.textContent = game.title;

    const meta = document.createElement("div");
    meta.className = "game-meta";

    const genre = document.createElement("span");
    genre.className = "game-tag";
    genre.textContent = game.genre;

    const store = document.createElement("span");
    store.textContent = game.store;

    meta.append(genre, store);
    info.append(title, meta);

    const discount = document.createElement("span");
    discount.className = "game-discount";
    discount.textContent = game.discount > 0
        ? `-${game.discount}%`
        : "";

    if (game.discount <= 0) {
        discount.hidden = true;
    }

    const price = document.createElement("div");
    price.className = "game-price";

    const priceStrong = document.createElement("strong");
    priceStrong.className = priceClass;
    priceStrong.textContent = formatPrice(game.price);

    price.append(priceStrong);

    if (originalPrice !== null) {
        const oldPrice = document.createElement("span");
        oldPrice.className = "original-price";
        oldPrice.textContent = `$${originalPrice.toFixed(2)}`;
        price.append(oldPrice);
    } else {
        const storeLabel = document.createElement("span");
        storeLabel.textContent = game.price === null
            ? "Not yet priced"
            : game.price === 0
                ? "No cost"
                : "Sample price";

        price.append(storeLabel);
    }

    row.append(art, info, discount, price);

    return row;
}

function renderGames() {
    const games = getFilteredGames();

    gameList.replaceChildren();

    for (const game of games) {
        gameList.appendChild(renderGameRow(game));
    }

    emptyMessage.hidden = games.length > 0;

    resultsDescription.textContent =
        `${gameTabs[activeTab].label} · ${games.length} game${games.length === 1 ? "" : "s"}`;

    gameList.setAttribute("aria-labelledby", `tab-${activeTab}`);

    tabsContainer.querySelectorAll(".tab").forEach(tab => {
        const isActive = tab.dataset.tab === activeTab;

        tab.classList.toggle("active", isActive);
        tab.setAttribute("aria-selected", String(isActive));
        tab.tabIndex = isActive ? 0 : -1;
    });
}

// --------------------------------------------------
// 6. DISCOVER GAMES TAB SWITCHING
// Only changes which game list is displayed.
// --------------------------------------------------

tabsContainer.addEventListener("click", event => {
    const tab = event.target.closest("[data-tab]");
    if (!tab) return;

    activeTab = tab.dataset.tab;
    renderGames();
});

// Support left/right arrow navigation between tabs.
tabsContainer.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;

    const tabs = [...tabsContainer.querySelectorAll(".tab")];
    const currentIndex = tabs.findIndex(tab => tab.dataset.tab === activeTab);
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = (currentIndex + direction + tabs.length) % tabs.length;

    event.preventDefault();

    activeTab = tabs[nextIndex].dataset.tab;
    tabs[nextIndex].focus();

    renderGames();
});

// --------------------------------------------------
// 7. SEARCH
// Search affects only Discover Games.
// Category and price cards are independent links.
// --------------------------------------------------

document.getElementById("search-form").addEventListener("submit", event => {
    event.preventDefault();

    searchTerm = document.getElementById("search-input")
        .value.trim().toLowerCase();

    renderGames();
});

document.getElementById("clear-filters").addEventListener("click", () => {
    searchTerm = "";

    document.getElementById("search-input").value = "";

    renderGames();
});

// --------------------------------------------------
// 8. INITIAL PAGE RENDER
// --------------------------------------------------

renderCategories();
renderGames();
