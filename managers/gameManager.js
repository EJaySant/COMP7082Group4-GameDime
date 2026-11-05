require('dotenv').config();
const gameRepository = require('../repositories/gameRepository');

async function scanGames() {
    const games = fetchRAWGGames();
    if (games == null) {
        throw new Error("Could not retrieve games from RAWG API");
    } 

    for (const game of games) {
        await gameRespository.findByTitle(game.title).then(async existingGame => {
            if (!existingGame) {
                await gameRepository.insert(game);
            } 
        });
    }
}

async function fetchRAWGGames() {
    const rawgApiKey = process.env.RAWG_API_KEY;
    const rawgApiGamesUrl = `https://api.rawg.io/api/games?key=${rawgApiKey}`;

    try {

        const response = await fetch(rawgApiGamesUrl);
        if (!response.ok) {
            throw new Error(`Failed to fetch games from RAWG API: ${response.statusText}`);
        }
        const data = await response.json();
        const games = data.results.map(gameData => {
            return {
                title: gameData.name,
                genres: gameData.genres.map(genre => genre.name),
                platform: gameData.platforms.map(platform => platform.platform.name),
                rawgGameID: gameData.id
            };
        });

        return games;

    } catch (error) {
        console.error('Error scanning games:', error);
        return null;
    }
}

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
