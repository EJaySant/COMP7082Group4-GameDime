require('dotenv').config();
const utils = require('./utils');
const gameRepository = require('../repositories/gameRepository');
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
    const game = await gameRepository.findById(id);

    game.viewCount = (game.viewCount || 0) + 1;
    game.dailyViewCount = (game.dailyViewCount || 0) + 1;
    await gameRepository.update(game);

    return game;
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
    getDistinctGenres,
    getDistinctPlatforms,
    resetDailyViewCounts
};
