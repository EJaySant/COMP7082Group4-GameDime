require('dotenv').config();
const tokenUtils = require('./tokenUtils');
const gameRepository = require('../repositories/gameRepository');
const { Genre } = require('../models/genreEnum');
const { Platform } = require('../models/platformEnum');

function mapNameToEnumValue(name, enumObject) {
    const normalize = value => value.toLowerCase()
        .replace(/&/g, 'and')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    const normalizedName = normalize(name);
    const withoutParenthetical = normalize(name.replace(/\(.*\)/g, ''));
    const parentheticalValue = name.match(/\(([^)]+)\)/);
    const parentheticalName = parentheticalValue ? normalize(parentheticalValue[1]) : '';

    return Object.values(enumObject).find(value =>
        [normalizedName, withoutParenthetical, parentheticalName].some(candidate =>
            candidate === value || candidate.startsWith(`${value}-`)
        )
    );
}

async function scanGames() {
    const games = await fetchIGDBGames();
    if (games == null) {
        throw new Error("Could not retrieve games from IGDB API");
    }

    for (const game of games) {
        await gameRespository.findByTitle(game.title).then(async existingGame => {
            if (!existingGame) {
                await gameRepository.insert(game);
            }
        });
    }
}

async function fetchIGDBGames() {
    const accessToken = await tokenUtils.getIGDBAccessToken();
    if (!accessToken) {
        throw new Error("Could not retrieve IGDB access token");
    }

    try {
        const response = await fetch('https://api.igdb.com/v4/games', {
            method: 'POST',
            headers: {
                'Client-ID': process.env.IGDB_CLIENT_ID,
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: 'fields genres name platforms slug;'
        });
        if (!response.ok) {
            throw new Error(`Failed to fetch games from IGDB API: ${response.statusText}`);
        }

        const data = await response.json();
        return await Promise.all(data.map(async gameData => ({
            title: gameData.name,
            genres: await fetchIGDBGenres(gameData.genres || []),
            platform: await fetchIGDBPlatforms(gameData.platforms || [])
        })));
    } catch (error) {
        console.error('Error fetching games from IGDB:', error);
        return null;
    }
}

async function fetchIGDBGenres(genreIDs) {
    const accessToken = await tokenUtils.getIGDBAccessToken();
    if (!accessToken) {
        throw new Error("Could not retrieve IGDB access token");
    }

    try {
        const response = await fetch('https://api.igdb.com/v4/genres', {
            method: 'POST',
            headers: {
                'Client-ID': process.env.IGDB_CLIENT_ID,
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: `fields name; where id = (${genreIDs.join(',')});`
        });
        if (!response.ok) {
            throw new Error(`Failed to fetch genres from IGDB API: ${response.statusText}`);
        }

        const data = await response.json();
        return data
            .map(genre => mapNameToEnumValue(genre.name, Genre))
            .filter(Boolean);
    } catch (error) {
        console.error('Error fetching genres from IGDB:', error);
        return [];
    }
}

async function fetchIGDBPlatforms(platformIDs) {
    const accessToken = await tokenUtils.getIGDBAccessToken();
    if (!accessToken) {
        throw new Error("Could not retrieve IGDB access token");
    }

    try {
        const response = await fetch('https://api.igdb.com/v4/platforms', {
            method: 'POST',
            headers: {
                'Client-ID': process.env.IGDB_CLIENT_ID,
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: `fields name; where id = (${platformIDs.join(',')});`
        });
        if (!response.ok) {
            throw new Error(`Failed to fetch platforms from IGDB API: ${response.statusText}`);
        }

        const data = await response.json();
        return data
            .map(platform => mapNameToEnumValue(platform.name, Platform))
            .filter(Boolean);
    } catch (error) {
        console.error('Error fetching platforms from IGDB:', error);
        return [];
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

function updateGame(game) {
    gameRepository.update(game);
}

function deleteGame(game) {
    gameRepository.remove(game);
}

async function getGames(page, pageSize) {
    return await gameRepository.findByPage(page, pageSize);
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

module.exports = {
    scanGames,
    updateGame,
    deleteGame,
    getGames,
    getGamesByTitle,
    getGamesByGenre,
    getGamesByPlatform,
    getGamesByIsoCountryCode
};
