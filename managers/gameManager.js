require('dotenv').config();
const utils = require('./utils');
const gameRepository = require('../repositories/gameRepository');
const userRepository = require('../repositories/userRepository');
const dealRepository = require('../repositories/dealRepository');
const { Game } = require('../models/game');


async function fetchIGDBGamesByTitleSearch(title) {
    const accessToken = await utils.getIGDBAccessToken();
    if (!accessToken) {
        throw new Error("Could not retrieve IGDB access token");
    }

    try {
        const games = [];

        const response = await utils.fetchIGDBRequest('https://api.igdb.com/v4/games', {
            method: 'POST',
            headers: {
                'Client-ID': process.env.IGDB_CLIENT_ID,
                'Authorization': `Bearer ${accessToken}`,
                'Accept': 'application/json'
            },
            body: `fields genres,name,platforms,slug,involved_companies,cover,summary,first_release_date; search "${title}";`
        });
        if (!response.ok) {
            throw new Error(`Failed to fetch games from IGDB API: ${response.statusText}`);
        }

        const data = await response.json();
        games.push(...data);

        const mappedGames = await Promise.all(games.map(async gameData => {
            let genres = [];
            let platforms = [];
            let countryCodes = [];
            let companies = [];
            let coverURL = null;

            if (gameData.genres && gameData.genres.length > 0) {
                genres = await utils.fetchIGDBGenres(gameData.genres);
            }

            if (gameData.platforms && gameData.platforms.length > 0) {
                platforms = await utils.fetchIGDBPlatforms(gameData.platforms);
            }

            if (gameData.involved_companies && gameData.involved_companies.length > 0) {
                companies = await utils.fetchIGDBCompanies(gameData.involved_companies);
                countryCodes = await utils.fetchIGDBCountryCode(gameData.involved_companies);
            }

            if (gameData.cover) {
                coverURL = await utils.fetchIGDBCoverURL(gameData.cover);
            }

            return new Game({
                title: gameData.name,
                genres: genres,
                description: gameData.summary || null,
                companies: companies || [],
                platforms: platforms,
                isoCountryCodes: countryCodes,
                releaseDateUnixTimestamp: gameData.first_release_date || null,
                igdbGameID: gameData.id || null,
                igdbCoverURL: coverURL || null,
            });
        }));

        return mappedGames;
    } catch (error) {
        console.error('Error fetching games from IGDB:', error);
        return null;
    }
}

// Unused due to RAWG API being down.
// async function fetchRAWGGames() {
//     const rawgApiKey = process.env.RAWG_API_KEY;
//     const rawgApiGamesUrl = `https://api.rawg.io/api/games?key=${rawgApiKey}`;

//     try {

//         const response = await fetch(rawgApiGamesUrl);
//         if (!response.ok) {
//             throw new Error(`Failed to fetch games from RAWG API: ${response.statusText}`);
//         }
//         const data = await response.json();
//         const games = data.results.map(gameData => {
//             return {
//                 title: gameData.name,
//                 genres: gameData.genres.map(genre => genre.name),
//                 platform: gameData.platforms.map(platform => platform.platform.name),
//                 rawgGameID: gameData.id
//             };
//         });

//         return games;

//     } catch (error) {
//         console.error('Error scanning games:', error);
//         return null;
//     }
// }

async function updateGame(game) {
    return await gameRepository.update(game);
}

async function insertGame(game) {
    return await gameRepository.insert(game);
}

async function deleteGame(game) {
    await gameRepository.remove(game);
}

async function getGames(page, pageSize) {
    return await gameRepository.findByPage(page, pageSize);
}

async function getGameById(id) {
    return await gameRepository.findById(id);
}

async function getGamesByTitle(title) {
    return await gameRepository.findByTitle(title);
}

async function getGamesByGenre(genre) {
    return await gameRepository.findByGenre(genre);
}

async function getGamesByPlatform(platform) {
    return await gameRepository.findByPlatform(platform);
}

async function getGamesByIsoCountryCode(isoCountryCode) {
    return await gameRepository.findByISOCountryCode(isoCountryCode);
}

async function getFilteredGames({ query, sortCriteria, pageNum, limitNum }) {
    return await gameRepository.findFiltered({ query, sortCriteria, pageNum, limitNum });
}

async function getTopGamesByGenre(genre, ranking, limit) {
    return await gameRepository.findTopByGenre(genre, ranking, limit);
}

async function getDistinctGenres() {
    return await gameRepository.getDistinctGenres();
}

async function getDistinctPlatforms() {
    return await gameRepository.getDistinctPlatforms();
}

async function resetDailyViewCounts() {
    await gameRepository.resetDailyViewCounts().then(() => {
        console.log('Daily view counts reset successfully.');
    });
    setInterval(async () => {
        await gameRepository.resetDailyViewCounts().then(() => {
            console.log('Daily view counts reset successfully.');
        });
    }, 24 * 60 * 60 * 1000);
}

async function incrementViewCounts(gameId) {
    return await gameRepository.incrementViewCounts(gameId);
}

function getTrendingScore(game) {
    const totalViews = game.viewCount || 0;
    return totalViews > 0 ? ((game.dailyViewCount || 0) / totalViews) * 100 : 0;
}

function addNextGameFromGenre(games, genre, selected, compare) {
    const nextGame = games
        .filter(game =>
            Array.isArray(game.genres) &&
            game.genres.includes(genre) &&
            !selected.has(String(game.id))
        )
        .sort(compare)[0];

    if (!nextGame) {
        return false;
    }

    selected.set(String(nextGame.id), nextGame);
    return true;
}

function getMixedTopTen(games, genres, compare) {
    const selected = new Map();
    const quotas = [3, 2, 1, 1, 1, 1, 1];

    genres.slice(0, 7).forEach((genre, index) => {
        for (let i = 0; i < quotas[index] && selected.size < 10; i++) {
            if (!addNextGameFromGenre(games, genre, selected, compare)) {
                break;
            }
        }
    })

    while (selected.size < 10) {
        let addedGame = false;

        for (const genre of genres) {
            if (selected.size >= 10) {
                break;
            }
            addedGame = addNextGameFromGenre(games, genre, selected, compare) || addedGame;
        }

        if (!addedGame) {
            break;
        }
    }

    return [...selected.values()];
}

function getMixedLimits(genreCount) {
    const limits = [3, 2, 1, 1, 1, 1, 1].slice(0, genreCount);

    if (limits.length === 0) return limits;

    let remaining = 10 - limits.reduce((sum, limit) => sum + limit, 0);
    const priorityGenreCount = Math.min(2, limits.length);

    for (let index = 0; remaining > 0; index += 1, remaining -= 1) {
        limits[index % priorityGenreCount] += 1;
    }

    return limits;
}

async function getRecommendedGames(userId) {
    const emptyResult = {
        topGenre: null,
        mixedCheapest: [],
        mixedPopular: [],
        topGenreCheapest: [],
        topGenreTrending: []
    };

    if (!userId) return emptyResult;

    const user = await userRepository.findById(userId);
    if (!user) return emptyResult;

    const rankedGenres = [...user.viewedGenres]
        .filter(item => item.genre)
        .sort((a, b) => {
            const aTime = Date.parse(a.lastViewed) || 0;
            const bTime = Date.parse(b.lastViewed) || 0;
            return bTime - aTime;
        })
        .map(item => item.genre);

    if (rankedGenres.length === 0) return emptyResult;

    const genresToQuery = rankedGenres.slice(0, 7);
    const topGenre = genresToQuery[0];
    const genreLimits = getMixedLimits(genresToQuery.length);

    const [gamesInGenres, popularByGenre, topGenreTrending] = await Promise.all([
        gameRepository.findByGenres(genresToQuery),
        Promise.all(genresToQuery.map((genre, index) =>
            getTopGamesByGenre(genre, "mostViewed", genreLimits[index])
        )),
        getTopGamesByGenre(topGenre, "trending", 10)
    ]);

    const cheapestDealsByGameId = await dealRepository.findCheapestDealDetailsByGameIds(
        gamesInGenres.map(game => game.id)
    );

    const withCurrentDeal = game => {
        const recommendationDeal = cheapestDealsByGameId.get(String(game.id)) || null;

        return {
            ...game,
            recommendationDeal,
            recommendationPrice: recommendationDeal?.discountedPriceUSD ?? null
        };
    };

    const cheapestCandidates = gamesInGenres
        .map(withCurrentDeal)
        .filter(game => game.recommendationPrice !== null);

    const popularCandidates = popularByGenre.flat().map(withCurrentDeal);
    const trendingCandidates = topGenreTrending.map(withCurrentDeal);

    const byPrice = (a, b) =>
        a.recommendationPrice - b.recommendationPrice;

    const byViews = (a, b) =>
        (b.viewCount || 0) - (a.viewCount || 0);

    const byTrending = (a, b) =>
        getTrendingScore(b) - getTrendingScore(a) ||
        (b.dailyViewCount || 0) - (a.dailyViewCount || 0);

    return {
        topGenre,
        mixedCheapest: getMixedTopTen(cheapestCandidates, rankedGenres, byPrice),
        mixedPopular: getMixedTopTen(popularCandidates, rankedGenres, byViews),
        topGenreCheapest: cheapestCandidates
            .filter(game => game.genres.includes(topGenre))
            .sort(byPrice)
            .slice(0, 10),
        topGenreTrending: trendingCandidates
            .filter(game => game.genres.includes(topGenre))
            .sort(byTrending)
            .slice(0, 10)
    };
}

module.exports = {
    fetchIGDBGamesByTitleSearch,
    insertGame,
    updateGame,
    deleteGame,
    getGames,
    getGameById,
    getGamesByTitle,
    getGamesByGenre,
    getGamesByPlatform,
    getGamesByIsoCountryCode,
    getFilteredGames,
    getTopGamesByGenre,
    getDistinctGenres,
    getDistinctPlatforms,
    resetDailyViewCounts,
    incrementViewCounts,
    getRecommendedGames
};
