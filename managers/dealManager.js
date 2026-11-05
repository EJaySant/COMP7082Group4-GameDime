const dealRepository = require('../repositories/dealRepository');
const gameManager = require('./gameManager');
const storefrontManager = require('./storefrontManager');

const cheapSharkBaseUrl = `https://www.cheapshark.com/api/1.0/`;
const getCheapSharkDealRedirectUrl = dealID =>
    `https://www.cheapshark.com/redirect?dealID=${dealID}`;


async function scanDeals() {
    
}

async function insertDeal(deal) {
    return await dealRepository.insert(deal);
}

function updateDeal(deal) {
    dealRepository.update(deal);
}

function deleteDeal(deal) {
    dealRepository.remove(deal);
}

function deleteDealById(id) {
    dealRepository.removeById(id);  
}

async function getDealById(id) {
    return await dealRepository.findById(id);
}

async function getDealsByGameId(gameId) {
    return await dealRepository.findByGameId(gameId);
}

async function getDealsByPage(pageNumber, pageSize) {
    return await dealRepository.findByPage(pageNumber, pageSize);
}

async function getDealsByGameId(gameId) {
    return await dealRepository.findByGameId(gameId);
}

async function getDealsByStorefrontId(storefrontId) {
    return await dealRepository.findByStorefrontId(storefrontId);
}

async function getDealsByMinMaxPriceUSD(minPriceUSD, maxPriceUSD) {
    return await dealRepository.findByMinMaxPriceUSD(minPriceUSD, maxPriceUSD);
}

module.exports = {
    scanDeals,
    insertDeal,
    updateDeal,
    deleteDeal,
    deleteDealById,
    getDealById,
    getDealsByGameId,
    getDealsByPage,
    getDealsByStorefrontId,
    getDealsByMinMaxPriceUSD
};