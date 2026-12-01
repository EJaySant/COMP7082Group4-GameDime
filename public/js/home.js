/**
 * Client-side script for the home dashboard, managing category carousel pagination, deal card navigation, recommendation tabs, and tile styling.
 *
 * Responsibilities:
 * - Calculates responsive visible category card counts (1, 2, or 4), shifts `#category-track`, updates pagination dots, and handles prev/next/dot/resize events.
 * - Enables click and keyboard (`Enter`/`Space`) navigation to `data-game-url` on deal cards while ignoring nested links/buttons.
 * - Switches ARIA recommendation tabs and associated panels, and applies `--tile-color` and `--tile-image` CSS variables to category and price cards.
 *
 * Dependencies: Browser DOM/Window APIs
 * Used by: ../views/home.ejs
 */
"use strict";

let searchTerm = "";
let categoryPage = 0;

const categoryTrack = document.getElementById("category-track");
const categoryDots = document.getElementById("category-dots");
const categoryCards = [...categoryTrack.querySelectorAll(".category-card")];
const dealCards = document.querySelectorAll("[data-game-url]");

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

dealCards.forEach(card => {
    const navigateToGame = () => {
        window.location.assign(card.dataset.gameUrl);
    };

    card.addEventListener("click", event => {
        if (event.target.closest("a, button")) return;
        navigateToGame();
    });

    card.addEventListener("keydown", event => {
        if (event.target.closest("a, button")) return;
        if (event.key !== "Enter" && event.key !== " ") return;

        event.preventDefault();
        navigateToGame();
    });
});

const recommendationTabs = [
    ...document.querySelectorAll("[data-recommendation-tab]")
];

recommendationTabs.forEach(tab => {
    tab.addEventListener("click", () => {
        recommendationTabs.forEach(otherTab => {
            const selected = otherTab === tab;
            otherTab.setAttribute("aria-selected", String(selected));
            otherTab.tabIndex = selected ? 0 : -1;

            const panel = document.getElementById(
                otherTab.getAttribute("aria-controls")
            );
            panel.hidden = !selected;
        });
    });
});

document.querySelectorAll(".category-card, .price-card").forEach(card => {
    if (card.dataset.color) {
        card.style.setProperty("--tile-color", card.dataset.color);
    }
    if (card.dataset.image) {
        card.style.setProperty("--tile-image", `url("${card.dataset.image}")`);
        card.classList.add("has-tile-image");
    }
});


renderCategories();
