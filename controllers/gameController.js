const gameManager = require('../managers/gameManager');

async function getGames(req, res) {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;
    try {
        const games = await gameManager.getGames(page, pageSize);
        res.status(200).json(games);
    } catch (error) {
        console.error('Error fetching games:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function getGamesById(req, res) {
    const gameId = req.params.id;
    try {
        const game = await gameManager.getGamesById(gameId);
        if (game) {
            res.status(200).json(game);
        } else {
            res.status(404).json({ error: 'Game not found' });
        }
    } catch (error) {
        console.error('Error fetching game by ID:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function getGamesByTitle(req, res) {
    const title = req.query.title;
    try {
        const games = await gameManager.getGamesByTitle(title);
        res.status(200).json(games);
    } catch (error) {
        console.error('Error fetching games by title:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function getGamesByGenre(req, res) {
    const genre = req.query.genre;
    try {
        const games = await gameManager.getGamesByGenre(genre);
        res.status(200).json(games);
    } catch (error) {
        console.error('Error fetching games by genre:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }  
}

async function getGamesByPlatform(req, res) {
    const platform = req.query.platform;
    try {
        const games = await gameManager.getGamesByPlatform(platform);
        res.status(200).json(games);
    } catch (error) {
        console.error('Error fetching games by platform:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function getGamesByIsoCountryCode(req, res) {
    const isoCountryCode = req.query.isoCountryCode;
    try {
        const games = await gameManager.getGamesByIsoCountryCode(isoCountryCode);
        res.status(200).json(games);
    } catch (error) {
        console.error('Error fetching games by ISO country code:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

module.exports = {
    getGames,
    getGamesById,
    getGamesByTitle,
    getGamesByGenre,
    getGamesByPlatform,
    getGamesByIsoCountryCode
};