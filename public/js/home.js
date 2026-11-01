"use strict";

// --------------------------------------------------
// 1. GAME TITLES USED TO SEARCH CHEAPSHARK
// These titles are search inputs, not displayed game data.
// --------------------------------------------------

const gameTabs = {
    new: {
        label: "Popular New Releases",
        titles: [
            "Monster Hunter Wilds",
            "Kingdom Come Deliverance II",
            "DOOM The Dark Ages",
            "Split Fiction",
            "Clair Obscur Expedition 33",
            "Schedule I",
            "R.E.P.O.",
            "The First Berserker Khazan",
            "Blue Prince",
            "Assassin's Creed Shadows"
        ],
        games: [],
        loaded: false
    },

    sellers: {
        label: "Top Sellers",
        titles: [
            "Counter-Strike 2",
            "PUBG Battlegrounds",
            "Baldur's Gate 3",
            "Elden Ring",
            "Grand Theft Auto V",
            "Cyberpunk 2077",
            "Stardew Valley",
            "Helldivers 2",
            "Red Dead Redemption 2",
            "Palworld"
        ],
        games: [],
        loaded: false
    },

    upcoming: {
        label: "Popular Upcoming",
        titles: [
            "Hollow Knight Silksong",
            "Grand Theft Auto VI",
            "Fable",
            "The Witcher IV",
            "Marvel's Wolverine",
            "Light No Fire",
            "Slay the Spire 2",
            "Subnautica 2",
            "Cairn",
            "Replaced"
        ],
        games: [],
        loaded: false
    },

    specials: {
        label: "Specials",
        titles: [
            "The Witcher 3 Wild Hunt",
            "Hades",
            "Terraria",
            "Hollow Knight",
            "DOOM Eternal",
            "Slay the Spire",
            "Civilization VI",
            "No Man's Sky",
            "The Sims 4",
            "Borderlands 3"
        ],
        games: [],
        loaded: false
    },

    free: {
        label: "Trending Free",
        titles: [
            "Marvel Rivals",
            "Apex Legends",
            "Dota 2",
            "Warframe",
            "The Sims 4",
            "Overwatch 2",
            "Path of Exile 2",
            "Once Human",
            "The Finals",
            "Fall Guys"
        ],
        games: [],
        loaded: false
    }
};

// --------------------------------------------------
// 1A. LOAD GAMES FROM THE CHEAPSHARK API
// --------------------------------------------------

async function loadGames(tabName) {
    const section = gameTabs[tabName];

    if (!section || section.loaded) return;

    section.loading = true;
    renderGames();

    try {
        const params = new URLSearchParams({
            titles: section.titles.join(","),
            tab: tabName // Pass the tab name to the backend
        });

        const response = await fetch(`/api/discover?${params}`);

        if (!response.ok) {
            throw new Error(`API request failed: ${response.status}`);
        }

        section.games = await response.json();
        section.loaded = true;
    } catch (error) {
        console.error("Could not load games:", error);
        section.error = true;
    } finally {
        section.loading = false;
        renderGames();
    }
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

// Map standard category names to RAWG API genre slugs
const genreSlugMap = {
    "action": "action",
    "adventure": "adventure",
    "rpg": "role-playing-games-rpg",
    "strategy": "strategy",
    "simulation": "simulation",
    "horror": "horror",
    "racing": "racing",
    "indie": "indie",
    "casual": "casual",
    "sports": "sports",
    "multiplayer": "multiplayer",
    "open world": "open-world"
};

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
// Category cards navigate to the browse page with query parameters.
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
        const key = category.name.toLowerCase();
        const slug = genreSlugMap[key] || key.replace(/\s+/g, "-");

        return `
            <a
                class="category-card"
                href="/browse?genre=${slug}"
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
        return "Price unavailable";
    }

    const amount = Number(price);

    if (!Number.isFinite(amount)) {
        return "Price unavailable";
    }

    if (amount === 0) {
        return "Free";
    }

    return `$${amount.toFixed(2)} USD`;
}

function getFilteredGames() {
    const section = gameTabs[activeTab];
    const games = section.games || [];

    return games.filter(game =>
        game.title.toLowerCase().includes(searchTerm)
    );
}



function renderGameRow(game) {
    const row = document.createElement("article");
    row.className = "game-row";

    // Game artwork from CheapShark.
    const art = document.createElement("div");
    art.className = "game-art";

    if (game.thumbnail) {
        const image = document.createElement("img");
        image.src = game.thumbnail;
        image.alt = `${game.title} artwork`;
        image.loading = "lazy";

        art.appendChild(image);
    } else {
        art.textContent = "No artwork";
    }

    // Game title.
    const info = document.createElement("div");
    info.className = "game-info";

    const title = document.createElement("h3");
    title.textContent = game.title;

    const meta = document.createElement("div");
    meta.className = "game-meta";
    meta.textContent = "PC game";

    info.append(title, meta);

    // Cheapest price and store.
    const price = document.createElement("div");
    price.className = "game-price";

    const priceStrong = document.createElement("strong");
    priceStrong.textContent = formatPrice(game.cheapestPrice);

    const storeLabel = document.createElement("span");
    storeLabel.textContent = game.storeName || "Store unavailable";

    price.append(priceStrong, storeLabel);

    // Link to the CheapShark deal, when available.
    if (game.dealUrl) {
        const dealLink = document.createElement("a");
        dealLink.className = "game-deal-link";
        dealLink.href = game.dealUrl;
        dealLink.target = "_blank";
        dealLink.rel = "noopener noreferrer";
        dealLink.textContent = "View deal";

        price.appendChild(dealLink);
    }

    // No sample discount badge.
    const discount = document.createElement("span");
    discount.className = "game-discount";
    discount.hidden = true;

    row.append(art, info, discount, price);

    return row;
}



function renderGames() {
    const section = gameTabs[activeTab];
    const games = getFilteredGames();

    gameList.replaceChildren();

    if (section.loading) {
        emptyMessage.hidden = false;
        emptyMessage.textContent = "Loading games from CheapShark...";
    } else if (section.error) {
        emptyMessage.hidden = false;
        emptyMessage.textContent =
            "Could not load games. Please select this tab again to retry.";
    } else {
        for (const game of games) {
            gameList.appendChild(renderGameRow(game));
        }

        emptyMessage.hidden = games.length > 0;
        emptyMessage.textContent = searchTerm
            ? "No games match your search."
            : "No games found for this section.";
    }

    resultsDescription.textContent =
        `${section.label} · ${section.loading
            ? "Loading..."
            : `${games.length} game${games.length === 1 ? "" : "s"}`
        }`;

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
    loadGames(activeTab);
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
    loadGames(activeTab);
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
loadGames(activeTab);