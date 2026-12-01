/**
 * Client-side script for the wishlist page, handling wishlist loading, sorting, summary stats, row navigation, and item removal.
 *
 * Responsibilities:
 * - Fetches the current user's wishlist from `/api/wishlist` and reloads the page on `401` responses.
 * - Sorts items by date added, lowest price, highest discount, or title, and updates total count, on-sale count, total value, and empty-state visibility.
 * - Sanitizes artwork URLs, formats prices and discount badges, and supports row click/keyboard navigation and `POST /api/wishlist/toggle` item removal.
 *
 * Dependencies: Browser DOM/Fetch APIs, /api/wishlist and /api/wishlist/toggle endpoints
 * Used by: ../views/wishlist.ejs
 */
document.addEventListener("DOMContentLoaded", async () => {
    const listContainer = document.getElementById("game-list");
    if (!listContainer) return;

    let wishlistItems = [];

    const emptyMessage = document.getElementById("wishlist-empty");
    const sortSelect = document.getElementById("wishlist-sort-select");

    const statTotal = document.getElementById("stat-total");
    const statOnSale = document.getElementById("stat-on-sale");
    const statTotalValue = document.getElementById("stat-total-value");
    const resultsCount = document.getElementById("results-count");

    function sanitizeUrl(url) {
        if (!url || typeof url !== "string") return "";
        const mdMatch = url.match(/\[([^\]]+)\]\(([^)]+)\)/);
        const cleaned = (mdMatch ? mdMatch[1] : url).trim();
        return /^https?:\/\//i.test(cleaned) ? cleaned : "";
    }

    function getDiscountNumber(item) {
        if (item.discountPercent != null && item.discountPercent !== "") {
            const num = Number(item.discountPercent);
            if (!Number.isNaN(num) && Math.abs(num) > 0) {
                return Math.abs(num);
            }
        }
        if (item.discount) {
            const parsed = parseInt(String(item.discount).replace(/[^\d-]/g, ""), 10);
            if (!Number.isNaN(parsed) && Math.abs(parsed) > 0) {
                return Math.abs(parsed);
            }
        }
        const price = Number(item.price);
        const originalPrice = Number(item.originalPrice);
        if (!Number.isNaN(price) && !Number.isNaN(originalPrice) && originalPrice > 0 && price < originalPrice) {
            return Math.round(((originalPrice - price) / originalPrice) * 100);
        }
        return 0;
    }

    function isItemOnSale(item) {
        if (getDiscountNumber(item) > 0) return true;
        const price = Number(item.price);
        const originalPrice = Number(item.originalPrice);
        return !Number.isNaN(price) && !Number.isNaN(originalPrice) && originalPrice > 0 && price < originalPrice;
    }

    function formatPrice(value) {
        if (value == null || value === "") return "Price unavailable";
        const num = Number(value);
        if (Number.isNaN(num)) return "Price unavailable";
        if (num === 0) return "Free";
        return `$${num.toFixed(2)} USD`;
    }

    function getDealPageUrl(item) {
        return item.dealUrl || `/game-deals/${encodeURIComponent(item.id)}`;
    }

    async function loadWishlist() {
        try {
            const res = await fetch("/api/wishlist");
            if (res.status === 401) {
                window.location.reload();
                return;
            }
            const data = await res.json();
            wishlistItems = Array.isArray(data.wishlist) ? data.wishlist : [];
            renderWishlist();
        } catch (err) {
            console.error("Failed to load wishlist:", err);
            resultsCount.textContent = "Could not load wishlist.";
        }
    }

    function renderWishlist() {
        const sortType = sortSelect ? sortSelect.value : "date-added";
        const sorted = [...wishlistItems];

        sorted.sort((a, b) => {
            if (sortType === "price-low") {
                return Number(a.price ?? 0) - Number(b.price ?? 0);
            }
            if (sortType === "discount") {
                return getDiscountNumber(b) - getDiscountNumber(a);
            }
            if (sortType === "name") {
                return String(a.title || "").localeCompare(String(b.title || ""));
            }
            return new Date(b.dateAdded || 0) - new Date(a.dateAdded || 0);
        });

        statTotal.textContent = wishlistItems.length;
        const onSaleCount = wishlistItems.filter(i => isItemOnSale(i)).length;
        statOnSale.textContent = onSaleCount;
        const totalVal = wishlistItems.reduce((acc, curr) => acc + Number(curr.price || 0), 0);
        statTotalValue.textContent = `$${totalVal.toFixed(2)}`;

        resultsCount.textContent = `Showing ${sorted.length} of ${wishlistItems.length} items`;

        if (sorted.length === 0) {
            listContainer.innerHTML = "";
            emptyMessage.style.display = "block";
            return;
        }

        emptyMessage.style.display = "none";
        listContainer.innerHTML = sorted.map(item => {
            const dealPageUrl = getDealPageUrl(item);
            const discountVal = getDiscountNumber(item);
            const discountLabel = discountVal > 0 ? `-${discountVal.toFixed(0)}%` : "";
            const coverUrl = sanitizeUrl(item.igdbCoverURL || item.cheapSharkThumbnailURL);
            const artHtml = coverUrl
                ? `<img src="${coverUrl}" alt="${item.title || "Game"} artwork" loading="lazy">`
                : (item.imageText || "No artwork");
            const priceNum = Number(item.price);
            const originalPriceNum = Number(item.originalPrice);
            const hasPreviousPrice =
                !Number.isNaN(priceNum) &&
                !Number.isNaN(originalPriceNum) &&
                originalPriceNum > 0 &&
                originalPriceNum > priceNum;
            const previousPriceHtml = hasPreviousPrice
                ? `<span class="original-price">$${originalPriceNum.toFixed(2)}</span>`
                : "";

            return `
                <article
                    class="game-row"
                    role="link"
                    tabindex="0"
                    data-game-url="${dealPageUrl}"
                >
                    <div class="game-art">
                        ${artHtml}
                    </div>

                    <div class="game-info">
                        <h3>${item.title || "Untitled game"}</h3>
                        <div class="game-meta">${item.platform || "PC game"}${item.dateAdded ? ` · Added ${item.dateAdded}` : ""}</div>
                    </div>

                    <span class="game-discount"${discountLabel ? "" : " hidden"}>${discountLabel}</span>

                    <div class="game-price">
                        ${previousPriceHtml}
                        <strong>${formatPrice(item.price)}</strong>
                        <span>${item.store || "Store unavailable"}</span>
                    </div>

                    <button type="button" class="btn-remove" data-remove-id="${item.id}">Remove</button>
                </article>
            `;
        }).join("");
    }

    listContainer.addEventListener("click", async (e) => {
        const removeBtn = e.target.closest("[data-remove-id]");
        if (removeBtn) {
            e.preventDefault();
            e.stopPropagation();

            const id = removeBtn.getAttribute("data-remove-id");
            try {
                const res = await fetch("/api/wishlist/toggle", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id })
                });
                if (res.ok) {
                    const data = await res.json();
                    wishlistItems = data.wishlist;
                    renderWishlist();
                }
            } catch (err) {
                console.error("Failed to remove wishlist item:", err);
            }
            return;
        }

        const card = e.target.closest("[data-game-url]");
        if (card) {
            window.location.href = card.getAttribute("data-game-url");
        }
    });

    listContainer.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        if (e.target.closest("button")) return;
        const card = e.target.closest("[data-game-url]");
        if (card) {
            e.preventDefault();
            window.location.href = card.getAttribute("data-game-url");
        }
    });

    if (sortSelect) {
        sortSelect.addEventListener("change", renderWishlist);
    }

    loadWishlist();
});