/**
 * Global client module (`window.GameDimeWishlist`) managing wishlist bookmark button state, synchronization, and toggle actions across views.
 *
 * Responsibilities:
 * - Lazily fetches and caches saved wishlist game IDs from `/api/wishlist` (`loadSavedIds`) and updates `.wishlist-bookmark-btn` elements (`syncButtons`, `setButtonState`).
 * - Sends game metadata payloads to `POST /api/wishlist/toggle` (`toggleGame`), redirects unauthenticated (`401`) users to `/login`, and updates cached IDs and button ARIA/label states.
 * - Intercepts capture-phase clicks on `.wishlist-bookmark-btn` elements to extract `data-game-*` attributes and prevent parent link navigation.
 *
 * Dependencies: Browser DOM/Fetch/Window APIs, /api/wishlist and /api/wishlist/toggle endpoints, /login route
 * Used by: ./browse.js and EJS view templates containing `.wishlist-bookmark-btn` controls
 */
window.GameDimeWishlist = (() => {
    let savedIds = new Set();
    let loaded = false;

    async function loadSavedIds() {
        if (loaded) return savedIds;
        loaded = true;
        try {
            const res = await fetch("/api/wishlist");
            if (!res.ok) return savedIds;
            const data = await res.json();
            if (Array.isArray(data.wishlist)) {
                savedIds = new Set(data.wishlist.map(item => String(item.id)));
            }
        } catch {
        }
        return savedIds;
    }

    function setButtonState(btn, isSaved) {
        btn.classList.toggle("is-bookmarked", isSaved);
        btn.setAttribute("aria-pressed", String(isSaved));
        btn.setAttribute("aria-label", isSaved ? "Remove from wishlist" : "Add to wishlist");
        btn.setAttribute("title", isSaved ? "Remove from wishlist" : "Add to wishlist");
        btn.textContent = isSaved ? "In wishlist" : "Add to wishlist";
    }

    async function syncButtons() {
        const ids = await loadSavedIds();
        document.querySelectorAll(".wishlist-bookmark-btn[data-game-id]").forEach(btn => {
            const id = String(btn.getAttribute("data-game-id") || "");
            setButtonState(btn, ids.has(id));
        });
    }

    async function toggleGame(gamePayload, btn) {
        console.log("Toggling wishlist payload:", gamePayload);
        try {
            const res = await fetch("/api/wishlist/toggle", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(gamePayload)
            });

            const text = await res.text();
            console.log("Toggle response status:", res.status, "body:", text);

            if (res.status === 401) {
                window.location.href = "/login";
                return;
            }

            if (res.ok) {
                const data = JSON.parse(text);
                const nowSaved = Boolean(data.wishlisted ?? data.isWishlisted ?? data.added);
                const gameId = String(gamePayload.id);
                if (nowSaved) {
                    savedIds.add(gameId);
                } else {
                    savedIds.delete(gameId);
                }
                if (btn) setButtonState(btn, nowSaved);
            }
        } catch (err) {
            console.error("Error toggling wishlist:", err);
        }
    }

    document.addEventListener("click", async (e) => {
        const btn = e.target.closest(".wishlist-bookmark-btn");
        if (!btn) return;

        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        const gameId = String(btn.getAttribute("data-game-id") || "").trim();
        if (!gameId) return;

        const gamePayload = {
            id: gameId,
            gameID: gameId,
            title: btn.getAttribute("data-game-title") || "Untitled game",
            platform: btn.getAttribute("data-game-platform") || "PC game",
            store: btn.getAttribute("data-game-store") || "Storefront",
            price: btn.getAttribute("data-game-price") ?? 0,
            originalPrice: btn.getAttribute("data-game-original-price") ?? 0,
            discountPercent: btn.getAttribute("data-game-discount") || null,
            dealUrl: btn.getAttribute("data-game-deal-url") || `/game-deals/${encodeURIComponent(gameId)}`,
            igdbCoverURL: btn.getAttribute("data-game-thumb") || null,
            cheapSharkThumbnailURL: btn.getAttribute("data-game-thumb") || null
        };

        await toggleGame(gamePayload, btn);
    }, { capture: true });

    document.addEventListener("DOMContentLoaded", () => {
        syncButtons();
    });

    return {
        loadSavedIds,
        syncButtons,
        toggleGame
    };
})();