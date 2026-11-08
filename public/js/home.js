"use strict";

// --------------------------------------------------
// PAGE STATE
// --------------------------------------------------

// let activeTab = "new";
let searchTerm = "";
let categoryPage = 0;

const categoryTrack = document.getElementById("category-track");
const categoryDots = document.getElementById("category-dots");
const categoryCards = [...categoryTrack.querySelectorAll(".category-card")];
const dealCards = document.querySelectorAll("[data-game-url]");
// const gameList = document.getElementById("game-list");
// const emptyMessage = document.getElementById("empty-message");
// const resultsDescription = document.getElementById("results-description");
// const tabsContainer = document.getElementById("game-tabs");
// const gameTabs = Object.fromEntries(
//     [...tabsContainer.querySelectorAll("[data-tab]")].map(tab => [
//         tab.dataset.tab,
//         {
//             label: tab.textContent.trim(),
//             games: [],
//             loaded: false
//         }
//     ])
// );

function getVisibleCategoryCount() {
    if (window.innerWidth <= 520) return 1;
    if (window.innerWidth <= 850) return 2;
    return 4;
}

function renderCategories() {
    const count = getVisibleCategoryCount();
    const pageCount = Math.max(1, Math.ceil(categoryCards.length / count));

    categoryPage = Math.min(categoryPage, pageCount - 1);
    categoryTrack.style.transform = `translateX(-${categoryPage * 100}%)`;

    categoryDots.replaceChildren();
    for (let page = 0; page < pageCount; page += 1) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "carousel-dot";
        dot.dataset.page = String(page);
        dot.setAttribute("aria-label", `Go to category page ${page + 1}`);
        dot.setAttribute("aria-current", String(page === categoryPage));
        dot.classList.toggle("active", page === categoryPage);
        categoryDots.appendChild(dot);
    }
}

// --------------------------------------------------
// CATEGORY CAROUSEL
// Category cards navigate to the browse page with query parameters.
// --------------------------------------------------

document.getElementById("category-prev").addEventListener("click", () => {
    const count = getVisibleCategoryCount();
    const maxPage = Math.max(0, Math.ceil(categoryCards.length / count) - 1);

    categoryPage = (categoryPage - 1 + maxPage + 1) % (maxPage + 1);
    renderCategories();
});

document.getElementById("category-next").addEventListener("click", () => {
    const count = getVisibleCategoryCount();
    const maxPage = Math.max(0, Math.ceil(categoryCards.length / count) - 1);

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
// GAME LIST RENDERING AND SEARCH
// Discover Games is independent of category and price cards.
// --------------------------------------------------

dealCards.forEach(card => {
    const navigateToGame = () => {
        window.location.assign(card.dataset.gameUrl);
    };

    card.addEventListener("click", event => {
        if (event.target.closest("a")) return;
        navigateToGame();
    });

    card.addEventListener("keydown", event => {
        if (event.key !== "Enter" && event.key !== " ") return;

        event.preventDefault();
        navigateToGame();
    });
});


// function formatPrice(price) {
//     if (price === null || price === undefined) {
//         return "Price unavailable";
//     }

//     const amount = Number(price);

//     if (!Number.isFinite(amount)) {
//         return "Price unavailable";
//     }

//     if (amount === 0) {
//         return "Free";
//     }

//     return `$${amount.toFixed(2)} USD`;
// }

// function getFilteredGames() {
//     const section = gameTabs[activeTab];
//     const games = section.games || [];

//     return games.filter(game =>
//         game.title.toLowerCase().includes(searchTerm)
//     );
// }

// function renderGameRow(game) {
//     const row = document.createElement("article");
//     row.className = "game-row";

//     // Game artwork from CheapShark.
//     const art = document.createElement("div");
//     art.className = "game-art";

//     if (game.thumbnail) {
//         const image = document.createElement("img");
//         image.src = game.thumbnail;
//         image.alt = `${game.title} artwork`;
//         image.loading = "lazy";

//         art.appendChild(image);
//     } else {
//         art.textContent = "No artwork";
//     }

//     // Game title.
//     const info = document.createElement("div");
//     info.className = "game-info";

//     const title = document.createElement("h3");
//     title.textContent = game.title;

//     const meta = document.createElement("div");
//     meta.className = "game-meta";
//     meta.textContent = "PC game";

//     info.append(title, meta);

//     // Cheapest price and store.
//     const price = document.createElement("div");
//     price.className = "game-price";

//     const priceStrong = document.createElement("strong");
//     priceStrong.textContent = formatPrice(game.cheapestPrice);

//     const storeLabel = document.createElement("span");
//     storeLabel.textContent = game.storeName || "Store unavailable";

//     price.append(priceStrong, storeLabel);

//     // Link to the CheapShark deal, when available.
//     if (game.dealUrl) {
//         const dealLink = document.createElement("a");
//         dealLink.className = "game-deal-link";
//         dealLink.href = game.dealUrl;
//         dealLink.target = "_blank";
//         dealLink.rel = "noopener noreferrer";
//         dealLink.textContent = "View deal";

//         price.appendChild(dealLink);
//     }

//     // No sample discount badge.
//     const discount = document.createElement("span");
//     discount.className = "game-discount";
//     discount.hidden = true;

//     row.append(art, info, discount, price);

//     return row;
// }



// function renderGames() {
//     const section = gameTabs[activeTab];
//     const games = getFilteredGames();

//     gameList.replaceChildren();

//     if (section.loading) {
//         emptyMessage.hidden = false;
//         emptyMessage.textContent = "Loading games from CheapShark...";
//     } else if (section.error) {
//         emptyMessage.hidden = false;
//         emptyMessage.textContent =
//             "Could not load games. Please select this tab again to retry.";
//     } else {
//         for (const game of games) {
//             gameList.appendChild(renderGameRow(game));
//         }

//         emptyMessage.hidden = games.length > 0;
//         emptyMessage.textContent = searchTerm
//             ? "No games match your search."
//             : "No games found for this section.";
//     }

//     resultsDescription.textContent =
//         `${section.label} · ${section.loading
//             ? "Loading..."
//             : `${games.length} game${games.length === 1 ? "" : "s"}`
//         }`;

//     gameList.setAttribute("aria-labelledby", `tab-${activeTab}`);

//     tabsContainer.querySelectorAll(".tab").forEach(tab => {
//         const isActive = tab.dataset.tab === activeTab;

//         tab.classList.toggle("active", isActive);
//         tab.setAttribute("aria-selected", String(isActive));
//         tab.tabIndex = isActive ? 0 : -1;
//     });
// }


// --------------------------------------------------
// DISCOVER GAMES TAB SWITCHING
// Only changes which game list is displayed.
// --------------------------------------------------


// tabsContainer.addEventListener("click", event => {
//     const tab = event.target.closest("[data-tab]");
//     if (!tab) return;

//     activeTab = tab.dataset.tab;
//     renderGames();
//     loadGames(activeTab);
// });


// Support left/right arrow navigation between tabs.
// tabsContainer.addEventListener("keydown", event => {
//     if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;

//     const tabs = [...tabsContainer.querySelectorAll(".tab")];
//     const currentIndex = tabs.findIndex(tab => tab.dataset.tab === activeTab);
//     const direction = event.key === "ArrowRight" ? 1 : -1;
//     const nextIndex = (currentIndex + direction + tabs.length) % tabs.length;

//     event.preventDefault();

//     activeTab = tabs[nextIndex].dataset.tab;
//     tabs[nextIndex].focus();

//     renderGames();
//     loadGames(activeTab);
// });

// --------------------------------------------------
// SEARCH
// Search affects only Discover Games.
// Category and price cards are independent links.
// --------------------------------------------------

document.getElementById("search-form").addEventListener("submit", event => {
    event.preventDefault();

    searchTerm = document.getElementById("search-input")
        .value.trim().toLowerCase();

    renderGames();
});

// document.getElementById("clear-filters").addEventListener("click", () => {
//     searchTerm = "";

//     document.getElementById("search-input").value = "";

//     renderGames();
// });

// --------------------------------------------------
// INITIAL PAGE RENDER
// --------------------------------------------------

renderCategories();
// // renderGames();
// loadGames(activeTab);