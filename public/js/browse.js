document.addEventListener("DOMContentLoaded", () => {
    const genreSelect = document.getElementById("genreFilter");
    const platformSelect = document.getElementById("platformFilter");
    const priceSlider = document.getElementById("priceSlider");
    const priceDisplay = document.getElementById("priceDisplay");
    const sortFilter = document.getElementById("sortFilter");
    const headerSearch = document.getElementById("search-input") || document.getElementById("headerSearch");
    const resetBtn = document.getElementById("resetFilters");
    const gamesGrid = document.getElementById("gamesGrid");
    const resultsCount = document.getElementById("resultsCount");

    // Pagination Elements
    const prevPageBtn = document.getElementById("prevPage");
    const nextPageBtn = document.getElementById("nextPage");
    const firstPageBtn = document.getElementById("firstPage");
    const lastPageBtn = document.getElementById("lastPage");
    const pageIndicator = document.getElementById("pageIndicator");

    let currentPage = 1;
    let maxPages = 1;

    // 1. Read initial state from URL query parameters (e.g. from Home page links or bookmarks)
    const urlParams = new URLSearchParams(window.location.search);
    const initialGenre = urlParams.get("genre") || "";
    const initialPlatform = urlParams.get("platform") || "";
    const initialSort = urlParams.get("sortBy") || "";
    const initialSearch = urlParams.get("search") || "";

    if (genreSelect && initialGenre) genreSelect.value = initialGenre;
    if (platformSelect && initialPlatform) platformSelect.value = initialPlatform;
    if (sortFilter && initialSort) sortFilter.value = initialSort;
    if (headerSearch && initialSearch) headerSearch.value = initialSearch;

    if (priceSlider && urlParams.has("maxPrice")) {
        const val = urlParams.get("maxPrice");
        priceSlider.value = val;
        if (priceDisplay) {
            priceDisplay.textContent = parseFloat(val) >= 100 ? "$100+" : `$${val}`;
        }
    } else if (priceSlider && priceDisplay) {
        priceDisplay.textContent = priceSlider.value >= 100 ? "$100+" : `$${priceSlider.value}`;
    }

    function buildWishlistBookmarkButton(game) {
        const gameId = String(game.id ?? game.gameID ?? game._id ?? "");
        if (!gameId) return "";

        const rawRatingPrice = typeof game.rating === "string"
            ? parseFloat(game.rating.replace(/[^0-9.]/g, ""))
            : NaN;
        const price = !Number.isNaN(rawRatingPrice) ? rawRatingPrice : 0;

        return `
        <button
            type="button"
            class="wishlist-bookmark-btn"
            data-game-id="${gameId}"
            data-game-title="${String(game.title || "Untitled game").replace(/"/g, "&quot;")}"
            data-game-platform="${String(game.platforms || "PC game").replace(/"/g, "&quot;")}"
            data-game-store="Storefront"
            data-game-price="${price}"
            data-game-original-price="${price}"
            data-game-discount=""
            data-game-deal-url="/game-deals/${encodeURIComponent(gameId)}"
            data-game-thumb="${String(game.thumbnail || "").replace(/"/g, "&quot;")}"
            aria-pressed="false"
            aria-label="Add to wishlist"
            title="Add to wishlist"
        >Add to wishlist</button>
    `;
    }


    async function fetchGames(page = 1, updateUrl = true) {
        currentPage = page;
        gamesGrid.innerHTML = `<div class="loading-spinner">Loading games...</div>`;

        // Use dropdown value if selected, otherwise fall back to initial URL parameter safely
        const currentGenre = (genreSelect && genreSelect.value) ? genreSelect.value : initialGenre;
        const currentPlatform = (platformSelect && platformSelect.value) ? platformSelect.value : initialPlatform;
        const currentMaxPrice = priceSlider ? priceSlider.value : "100";
        const currentSort = (sortFilter && sortFilter.value) ? sortFilter.value : initialSort;
        const currentSearch = (headerSearch && headerSearch.value.trim()) ? headerSearch.value.trim() : initialSearch;

        const params = new URLSearchParams();
        if (currentSearch) params.set("search", currentSearch);
        if (currentGenre && currentGenre !== "all" && currentGenre !== "") params.set("genre", currentGenre);
        if (currentPlatform && currentPlatform !== "all" && currentPlatform !== "") params.set("platform", currentPlatform);
        if (currentMaxPrice && parseFloat(currentMaxPrice) < 100) params.set("maxPrice", currentMaxPrice);
        if (currentSort) params.set("sortBy", currentSort);
        if (currentPage > 1) params.set("page", currentPage);

        // Update browser URL live without reloading the page
        if (updateUrl) {
            const newRelativePathQuery = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`;
            window.history.pushState(null, '', newRelativePathQuery);
        }

        // Re-attach query parameters for backend fetch
        const fetchParams = new URLSearchParams({
            search: currentSearch,
            genre: currentGenre,
            platform: currentPlatform,
            maxPrice: currentMaxPrice,
            sortBy: currentSort,
            page: currentPage
        });

        try {
            const res = await fetch(`/api/browse?${fetchParams.toString()}`);
            const data = await res.json();
            const games = data.games || [];
            maxPages = data.totalPages || 1;
            const totalGames = data.totalGames || 0;

            resultsCount.textContent = `Showing ${games.length} of ${totalGames.toLocaleString()} games (Page ${currentPage} of ${maxPages})`;

            // Populate drop-down page jumper
            pageIndicator.innerHTML = `
                Page 
                <select id="pageJumpSelect" class="page-jump-dropdown">
                    ${Array.from({ length: maxPages }, (_, i) => `<option value="${i + 1}" ${i + 1 === currentPage ? 'selected' : ''}>${i + 1}</option>`).join('')}
                </select> 
                of ${maxPages}
            `;

            document.getElementById("pageJumpSelect").addEventListener("change", (e) => {
                fetchGames(parseInt(e.target.value, 10));
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });

            if (firstPageBtn) firstPageBtn.disabled = currentPage <= 1;
            prevPageBtn.disabled = currentPage <= 1;
            nextPageBtn.disabled = currentPage >= maxPages;
            if (lastPageBtn) lastPageBtn.disabled = currentPage >= maxPages;

            gamesGrid.innerHTML = "";

            if (games.length === 0) {
                gamesGrid.innerHTML = `<p class="no-results">No games match your selected filters.</p>`;
                return;
            }

            games.forEach(game => {
                const card = document.createElement("a");
                card.className = "game-card";
                card.href = `/game-deals/${game.id}`;

                card.innerHTML = `
                    <div class="card-media">
                        <img src="${game.thumbnail}" alt="${game.title}" loading="lazy">
                    </div>
                    <div class="card-details">
                        <span class="card-platforms">${game.platforms}</span>
                        <h3 class="card-title">${game.title}</h3>
                        <span class="card-genre">${game.genres}</span>
                        <div class="card-footer">
                            <span class="card-rating price-active">${game.rating}</span>
                            <span class="card-price price-active">${game.price}</span>
                        </div>
                    </div>
                    ${buildWishlistBookmarkButton(game)}
                `;
                gamesGrid.appendChild(card);
            });

            if (window.GameDimeWishlist) {
                window.GameDimeWishlist.syncButtons();
            }
        } catch (err) {
            gamesGrid.innerHTML = `<p class="error-msg">Failed to load games. Please try again.</p>`;
        }
    }

    // Event Listeners for Filters
    if (priceSlider) {
        priceSlider.addEventListener("input", (e) => {
            const val = e.target.value;
            priceDisplay.textContent = val >= 100 ? "$100+" : `$${val}`;
        });
        priceSlider.addEventListener("change", () => fetchGames(1));
    }

    if (genreSelect) genreSelect.addEventListener("change", () => fetchGames(1));
    if (platformSelect) platformSelect.addEventListener("change", () => fetchGames(1));
    if (sortFilter) sortFilter.addEventListener("change", () => fetchGames(1));

    let searchDebounce;
    if (headerSearch) {
        headerSearch.addEventListener("input", () => {
            clearTimeout(searchDebounce);
            searchDebounce = setTimeout(() => fetchGames(1), 400);
        });
    }

    if (firstPageBtn) {
        firstPageBtn.addEventListener("click", () => {
            if (currentPage > 1) { fetchGames(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }
        });
    }
    prevPageBtn.addEventListener("click", () => {
        if (currentPage > 1) { fetchGames(currentPage - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    nextPageBtn.addEventListener("click", () => {
        if (currentPage < maxPages) { fetchGames(currentPage + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    if (lastPageBtn) {
        lastPageBtn.addEventListener("click", () => {
            if (currentPage < maxPages) { fetchGames(maxPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener("click", () => {
            if (genreSelect) genreSelect.value = "";
            if (platformSelect) platformSelect.value = "";
            if (priceSlider) {
                priceSlider.value = 100;
                priceDisplay.textContent = "$100+";
            }
            if (sortFilter) sortFilter.value = "";
            if (headerSearch) headerSearch.value = "";
            fetchGames(1);
        });
    }

    // Handle browser back/forward buttons smoothly
    window.addEventListener("popstate", () => {
        const params = new URLSearchParams(window.location.search);
        if (genreSelect) genreSelect.value = params.get("genre") || "";
        if (platformSelect) platformSelect.value = params.get("platform") || "";
        if (sortFilter) sortFilter.value = params.get("sortBy") || "";
        if (headerSearch) headerSearch.value = params.get("search") || "";
        if (priceSlider) {
            const p = params.get("maxPrice") || "100";
            priceSlider.value = p;
            priceDisplay.textContent = parseFloat(p) >= 100 ? "$100+" : `$${p}`;
        }
        fetchGames(parseInt(params.get("page") || "1", 10), false);
    });

    // Initial load reading parameters from URL
    fetchGames(parseInt(urlParams.get("page") || "1", 10), false);
});