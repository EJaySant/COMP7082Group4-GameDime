/**
 * Manager for syncing and querying game storefronts from CheapShark and the repository layer.
 *
 * Responsibilities:
 * - Fetches storefronts from the CheapShark API, inserts new storefronts, and ensures a Microsoft Store entry exists.
 * - Exposes storefront CRUD and lookup operations by ID, name, platform, ISO country code, or game ID via `storefrontRepository`.
 *
 * Dependencies: ../repositories/storefrontRepository, ./utils, ../models/storefront
 * Used by: ./dealManager, ../controllers/dealController, ../controllers/gameController, ../controllers/storefrontController
 */
const storefrontRepository = require('../repositories/storefrontRepository');
const utils = require('./utils');
const { Storefront } = require('../models/storefront');

async function scanStorefronts() {
    const storefronts = await fetchCheapSharkStorefronts();
    if (storefronts == null) {
        throw new Error("Could not retrieve storefronts from CheapShark API");
    }

    const existingStorefront = await storefrontRepository.findAll();

    for (const storefront of storefronts) {
        if (!existingStorefront.some(s => s.name.toLowerCase() === storefront.name.toLowerCase())) {
            await storefrontRepository.insert(storefront);
        }
    }

    const hasMicrosoftStorefront = existingStorefront.some(s => s.name.toLowerCase().includes("microsoft"));
    if (!hasMicrosoftStorefront) {
        const microsoftStorefront = new Storefront({
            name: "Microsoft Store",
            cheapSharkStorefrontID: null
        });
        await storefrontRepository.insert(microsoftStorefront);
    }
}

async function fetchCheapSharkStorefronts() {
    const cheapSharkBaseUrl = `https://www.cheapshark.com/api/1.0/`;
    try {
        const response = await utils.fetchCheapSharkRequest(`${cheapSharkBaseUrl}stores`, {
            headers: {
                'User-Agent': 'GameDime/1.0 Student Project to aggregate game deals from multiple storefronts and regions.'
            }
        });
        if (!response.ok) {
            throw new Error(`Failed to fetch storefronts from CheapShark API: ${response.statusText}`);
        }
        const data = await response.json();
        return data.map(store => new Storefront({
            name: store.storeName,
            cheapSharkStorefrontID: store.storeID,
        }));
    } catch (error) {
        console.error('Error fetching storefronts from CheapShark:', error);
        return [];
    }
}

async function insertStorefront(storefront) {
    return storefrontRepository.insert(storefront);
}

async function updateStorefront(storefront) {
    return storefrontRepository.update(storefront);
}

async function deleteStorefront(storefront) {
    return storefrontRepository.remove(storefront);
}

async function deleteStorefrontById(storefrontId) {
    return storefrontRepository.removeById(storefrontId);
}

async function getAllStorefronts() {
    return await storefrontRepository.findAll();
}

async function getStorefrontById(storefrontId) {
    return await storefrontRepository.findById(storefrontId);
}

async function getStorefrontsByName(name) {
    return await storefrontRepository.findByName(name);
}

async function getStorefrontsByPlatform(platform) {
    return await storefrontRepository.findByPlatform(platform);
}

async function getStorefrontsByIsoCountryCode(isoCountryCode) {
    return await storefrontRepository.findByIsoCountryCode(isoCountryCode);
}

async function getStorefrontsByGameId(gameId) {
    return await storefrontRepository.findByGameId(gameId);
}

module.exports = {
    scanStorefronts,
    insertStorefront,
    updateStorefront,
    deleteStorefront,
    deleteStorefrontById,
    getAllStorefronts,
    getStorefrontById,
    getStorefrontsByName,
    getStorefrontsByPlatform,
    getStorefrontsByIsoCountryCode
};