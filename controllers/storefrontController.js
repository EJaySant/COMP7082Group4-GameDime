/**
 * Controller for handling storefront lookup and filtering JSON endpoints.
 *
 * Responsibilities:
 * - Retrieves all storefronts or a single storefront by ID, returning 404 when not found.
 * - Filters and returns storefronts as JSON by name, platform, ISO country code, or game ID.
 * - Handles manager exceptions and responds with standard 500 error payloads on failure.
 *
 * Dependencies: ../managers/storefrontManager
 * Used by: Storefront API route handlers
 */
const storefrontMananger = require('../managers/storefrontManager');

async function getStorefronts(req, res) {
    try {
        const storefronts = await storefrontMananger.getAllStorefronts();
        res.status(200).json(storefronts);
    } catch (error) {
        console.error('Error fetching storefronts:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function getStorefrontById(req, res) {
    const storefrontId = req.params.id;
    try {
        const storefront = await storefrontMananger.getStorefrontById(storefrontId);
        if (storefront) {
            res.status(200).json(storefront);
        } else {
            res.status(404).json({ error: 'Storefront not found' });
        }
    } catch (error) {
        console.error('Error fetching storefront by ID:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function getStorefrontsByName(req, res) {
    const name = req.query.name;
    try {
        const storefronts = await storefrontMananger.getStorefrontsByName(name);
        res.status(200).json(storefronts);
    } catch (error) {
        console.error('Error fetching storefronts by name:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function getStorefrontsByPlatform(req, res) {
    const platform = req.query.platform;
    try {
        const storefronts = await storefrontMananger.getStorefrontsByPlatform(platform);
        res.status(200).json(storefronts);
    } catch (error) {
        console.error('Error fetching storefronts by platform:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function getStorefrontsByIsoCountryCode(req, res) {
    const isoCountryCode = req.query.isoCountryCode;
    try {
        const storefronts = await storefrontMananger.getStorefrontsByIsoCountryCode(isoCountryCode);
        res.status(200).json(storefronts);
    } catch (error) {
        console.error('Error fetching storefronts by ISO country code:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function getStorefrontsByGameId(req, res) {
    const gameId = req.query.gameId;
    try {
        const storefronts = await storefrontMananger.getStorefrontsByGameId(gameId);
        res.status(200).json(storefronts);
    } catch (error) {
        console.error('Error fetching storefronts by game ID:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

module.exports = {
    getStorefronts,
    getStorefrontById,
    getStorefrontsByName,
    getStorefrontsByPlatform,
    getStorefrontsByIsoCountryCode,
    getStorefrontsByGameId
};