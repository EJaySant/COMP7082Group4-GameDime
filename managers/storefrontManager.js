const storefrontRepository = require('../repositories/storefrontRepository');

function insertStorefront(storefront) {
    return storefrontRepository.insert(storefront);
}

function updateStorefront(storefront) {
    return storefrontRepository.update(storefront);
}

function deleteStorefront(storefront) {
    return storefrontRepository.remove(storefront);
}

function deleteStorefrontById(storefrontId) {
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
    insertStorefront,
    updateStorefront,
    deleteStorefront,
    getAllStorefronts,
    getStorefrontById,
    getStorefrontsByName,
    getStorefrontsByPlatform,
    getStorefrontsByIsoCountryCode
};