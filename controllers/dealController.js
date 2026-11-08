const discoverCache = new Map();
let cachedStores = null;

async function getDeals(req, res) {
    const tab = req.query.tab || 'sellers';
    const cacheKey = `tab_${tab}`;
    const cached = discoverCache.get(cacheKey);

    if (cached && Date.now() - cached.time < 10 * 60 * 1000 && Array.isArray(cached.games) && cached.games.length > 0) {
        return res.json(cached.games);
    }

    const cheapSharkApi = "https://www.cheapshark.com/api/1.0";
    const headers = { "User-Agent": "GameDime/1.0" };

    try {
        if (!cachedStores) {
            try {
                const response = await fetch(`${cheapSharkApi}/stores`, { headers, signal: AbortSignal.timeout(5000) });
                if (response.ok) cachedStores = await response.json();
            } catch (e) {
                cachedStores = [];
            }
        }

        const storeNames = new Map((cachedStores || []).map(s => [String(s.storeID), s.storeName]));

        // 1. HANDLE SELLERS, SPECIALS, AND FREE USING CHEAPSHARK DEALS API
        if (['sellers', 'specials', 'free'].includes(tab)) {
            const dealsUrl = new URL(`${cheapSharkApi}/deals`);
            dealsUrl.searchParams.set("pageSize", "40");

            if (tab === 'sellers') dealsUrl.searchParams.set("sortBy", "Deal Rating");
            if (tab === 'specials') dealsUrl.searchParams.set("sortBy", "Savings");
            if (tab === 'free') {
                dealsUrl.searchParams.set("lowerPrice", "0");
                dealsUrl.searchParams.set("upperPrice", "0");
            }

            let response = await fetch(dealsUrl, { headers, signal: AbortSignal.timeout(5000) });
            let rawDeals = response.ok ? await response.json() : [];

            if (tab === 'free' && rawDeals.length === 0) {
                const fallbackUrl = new URL(`${cheapSharkApi}/deals`);
                fallbackUrl.searchParams.set("pageSize", "60");
                fallbackUrl.searchParams.set("sortBy", "Price");
                const fallbackRes = await fetch(fallbackUrl, { headers, signal: AbortSignal.timeout(5000) });
                if (fallbackRes.ok) {
                    const fallbackData = await fallbackRes.json();
                    rawDeals = fallbackData.filter(d => Number(d.salePrice) === 0 || Number(d.savings) === 100);
                }
            }

            const games = rawDeals.slice(0, 10).map(deal => ({
                gameID: deal.gameID,
                title: deal.title,
                thumbnail: deal.thumb,
                cheapestPrice: tab === 'free' ? "0.00" : deal.salePrice,
                storeID: deal.storeID,
                storeName: storeNames.get(String(deal.storeID)) || "Store",
                dealID: deal.dealID,
                dealUrl: `https://www.cheapshark.com/redirect?dealID=${deal.dealID}`
            }));

            if (games.length > 0) {
                discoverCache.set(cacheKey, { time: Date.now(), games });
                return res.json(games);
            }
        }

        // 2. HANDLE NEW RELEASES AND UPCOMING USING RAWG API + CHEAPSHARK PRICING
        if (['new', 'upcoming'].includes(tab)) {
            const rawgKey = process.env.RAWG_API_KEY;

            if (!rawgKey) {
                console.error("RAWG_API_KEY is missing from environment variables.");
                return res.json([]);
            }

            const rawgUrl = new URL("https://api.rawg.io/api/games");
            rawgUrl.searchParams.set("key", rawgKey);
            rawgUrl.searchParams.set("page_size", "10");

            const today = new Date().toISOString().split('T')[0];
            const sixMonthsAgo = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
            const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

            if (tab === 'new') {
                rawgUrl.searchParams.set("dates", `${sixMonthsAgo},${today}`);
                rawgUrl.searchParams.set("ordering", "-released");
            } else if (tab === 'upcoming') {
                rawgUrl.searchParams.set("dates", `${today},${nextYear}`);
                rawgUrl.searchParams.set("ordering", "released");
            }

            try {
                const rawgRes = await fetch(rawgUrl, {
                    headers: { "User-Agent": "GameDime/1.0" },
                    signal: AbortSignal.timeout(12000)
                });

                if (!rawgRes.ok) {
                    console.error(`RAWG API error status: ${rawgRes.status}`);
                    return res.json([]);
                }

                const rawgData = await rawgRes.json();
                const rawgGames = rawgData.results || [];

                const games = await Promise.all(rawgGames.map(async (rawgGame) => {
                    let cheapestPrice = tab === 'upcoming' ? "Coming Soon" : "$59.99";
                    let dealID = null;
                    let storeID = null;
                    let cheapSharkGameID = null;
                    let storeName = tab === 'upcoming' ? "Upcoming Release" : "Various Stores";

                    if (tab !== 'upcoming') {
                        try {
                            const cleanTitle = rawgGame.name.split(/[:–-]/)[0].trim();

                            const csUrl = new URL(`${cheapSharkApi}/games`);
                            csUrl.searchParams.set("title", cleanTitle);
                            csUrl.searchParams.set("limit", "1");

                            const csRes = await fetch(csUrl, { headers, signal: AbortSignal.timeout(3000) });
                            if (csRes.ok) {
                                const csData = await csRes.json();
                                if (csData && csData.length > 0) {
                                    cheapSharkGameID = csData[0].gameID;
                                    if (csData[0].cheapest) {
                                        cheapestPrice = `${csData[0].cheapest}`;
                                    }
                                    dealID = csData[0].cheapestDealID || null;
                                }
                            }
                        } catch (e) {
                            // Fallback if network/timeout fails
                        }
                    }

                    return {
                        gameID: cheapSharkGameID || rawgGame.id,
                        title: rawgGame.name,
                        thumbnail: rawgGame.background_image || null,
                        cheapestPrice: cheapestPrice,
                        storeID: storeID,
                        storeName: storeName,
                        dealID: dealID,
                        dealUrl: dealID ? `https://www.cheapshark.com/redirect?dealID=${dealID}` : `https://rawg.io/games/${rawgGame.slug}`
                    };
                }));

                if (games.length > 0) {
                    discoverCache.set(cacheKey, { time: Date.now(), games });
                    return res.json(games);
                }
            } catch (rawgErr) {
                console.error("RAWG fetch failed:", rawgErr.message);
            }
        }

        res.json([]);

    } catch (error) {
        console.error("Discover API error:", error.message);
        res.status(502).json({ error: "Could not retrieve games." });
    }
}

module.exports = {
    getDeals
};