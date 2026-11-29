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
            return Number.isNaN(num) ? 0 : Math.abs(num);
        }
        if (item.discount) {
            const parsed = parseInt(String(item.discount).replace(/[^\d-]/g, ""), 10);
            return Number.isNaN(parsed) ? 0 : Math.abs(parsed);
        }
        return 0;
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
        const onSaleCount = wishlistItems.filter(i => getDiscountNumber(i) > 0).length;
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