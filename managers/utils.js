/**
 * Utility helper module for IGDB authentication/queries, CheapShark rate-limited requests, and enum name mapping.
 *
 * Responsibilities:
 * - Validates, caches, and fetches Twitch OAuth tokens for IGDB and throttles outgoing IGDB API requests.
 * - Queries IGDB endpoints for genres, platforms, developer companies, ISO country codes, and 1080p cover URLs.
 * - Normalizes external names into domain enum values via aliases/prefixes and rate-limits/retries CheapShark HTTP requests (`429`).
 *
 * Dependencies: ../models/genreEnum, ../models/platformEnum, ../models/isoCountryCodeEnum
 * Used by: ./gameManager, ./dealManager, ./storefrontManager
 */
const { Genre, genreAliases } = require('../models/genreEnum');
const { Platform, platformAliases } = require('../models/platformEnum');
const { ISONumericCountryCode } = require('../models/isoCountryCodeEnum');

const IGDB_REQUEST_INTERVAL_MS = 250;
let igdbRequestQueue = Promise.resolve();
let lastIGDBRequestTime = 0;
let igdbAccessToken;

async function getIGDBAccessToken() {
    if (igdbAccessToken) {
        const tokenUrl = `https://id.twitch.tv/oauth2/validate`;
        try {
            const response = await fetch(tokenUrl, {
                method: 'GET',
                headers: {
                    'Authorization': `OAuth ${igdbAccessToken}`
                }
            });
            if (response.ok) {
                return igdbAccessToken;
            } else if (response.status === 401) {
                console.log('IGDB access token expired. Fetching a new one...');
            } else {
                throw new Error(`Failed to validate IGDB access token: ${response.statusText}`);
            }
        } catch (error) {
            console.error('Error validating IGDB access token:', error);
        }
    }

    const clientId = process.env.IGDB_CLIENT_ID;
    const clientSecret = process.env.IGDB_CLIENT_SECRET;
    const tokenUrl = `https://id.twitch.tv/oauth2/token?client_id=${clientId}&client_secret=${clientSecret}&grant_type=client_credentials`;

    try {
        const response = await fetch(tokenUrl, { method: 'POST' });
        if (!response.ok) {
            throw new Error(`Failed to get IGDB access token: ${response.statusText}`);
        }
        const data = await response.json();
        igdbAccessToken = data.access_token;
        return data.access_token;
    } catch (error) {
        console.error('Error fetching IGDB access token:', error);
        return null;
    }
}

function fetchIGDBRequest(url, options) {
    const request = igdbRequestQueue.then(async () => {
        const waitTime = Math.max(
            0,
            IGDB_REQUEST_INTERVAL_MS - (Date.now() - lastIGDBRequestTime)
        );
        if (waitTime > 0) {
            await new Promise(resolve => setTimeout(resolve, waitTime));
        }

        lastIGDBRequestTime = Date.now();
        return fetch(url, options);
    });

    igdbRequestQueue = request.catch(() => { });
    return request;
}

async function fetchIGDBGenres(genreIDs) {
    const accessToken = await getIGDBAccessToken();
    if (!accessToken) {
        throw new Error("Could not retrieve IGDB access token");
    }

    try {
        const response = await fetchIGDBRequest('https://api.igdb.com/v4/genres', {
            method: 'POST',
            headers: {
                'Client-ID': process.env.IGDB_CLIENT_ID,
                'Authorization': `Bearer ${accessToken}`,
                'Accept': 'application/json'
            },
            body: `fields name; where id = (${genreIDs.join(',')});`
        });
        if (!response.ok) {
            throw new Error(`Failed to fetch genres from IGDB API: ${response.statusText}`);
        }

        const data = await response.json();
        return data
            .map(genre => mapNameToEnumValue(genre.name, Genre, genreAliases))
            .filter(Boolean);
    } catch (error) {
        console.error('Error fetching genres from IGDB:', error);
        return [];
    }
}

async function fetchIGDBPlatforms(platformIDs) {
    const accessToken = await getIGDBAccessToken();
    if (!accessToken) {
        throw new Error("Could not retrieve IGDB access token");
    }

    try {
        const response = await fetchIGDBRequest('https://api.igdb.com/v4/platforms', {
            method: 'POST',
            headers: {
                'Client-ID': process.env.IGDB_CLIENT_ID,
                'Authorization': `Bearer ${accessToken}`,
                'Accept': 'application/json'
            },
            body: `fields name; where id = (${platformIDs.join(',')});`
        });
        if (!response.ok) {
            throw new Error(`Failed to fetch platforms from IGDB API: ${response.statusText}`);
        }

        const data = await response.json();
        return data
            .map(platform => mapNameToEnumValue(platform.name, Platform, platformAliases))
            .filter(Boolean);
    } catch (error) {
        console.error('Error fetching platforms from IGDB:', error);
        return [];
    }
}

async function fetchIGDBCountryCode(involvedCompanyIDs) {
    const accessToken = await getIGDBAccessToken();
    if (!accessToken) {
        throw new Error("Could not retrieve IGDB access token");
    }

    try {
        const response = await fetchIGDBRequest('https://api.igdb.com/v4/involved_companies', {
            method: 'POST',
            headers: {
                'Client-ID': process.env.IGDB_CLIENT_ID,
                'Authorization': `Bearer ${accessToken}`,
                'Accept': 'application/json'
            },
            body: `fields company; where id = (${involvedCompanyIDs.join(',')});`
        });
        if (!response.ok) {
            throw new Error(`Failed to fetch country codes from IGDB API: ${response.statusText}`);
        }

        const companyIDData = await response.json();
        if (companyIDData.length === 0) {
            return [];
        }
        const companyIDs = companyIDData.map(company => company.company);

        const companyResponse = await fetchIGDBRequest('https://api.igdb.com/v4/companies', {
            method: 'POST',
            headers: {
                'Client-ID': process.env.IGDB_CLIENT_ID,
                'Authorization': `Bearer ${accessToken}`,
                'Accept': 'application/json'
            },
            body: `fields country; where id = (${companyIDs.join(',')});`
        });
        if (!companyResponse.ok) {
            throw new Error(`Failed to fetch companies from IGDB API: ${companyResponse.statusText}`);
        }
        const companyData = await companyResponse.json();
        const numericalCountryCodes = companyData.map(company => company.country);
        return numericalCountryCodes
            .map(code => ISONumericCountryCode[code])
            .filter(Boolean);
    } catch (error) {
        console.error('Error fetching country codes from IGDB:', error);
        return [];
    }
}

async function fetchIGDBCompanies(involvedCompanyIDs) {
    const accessToken = await getIGDBAccessToken();
    if (!accessToken) {
        throw new Error("Could not retrieve IGDB access token");
    }
    try {
        const response = await fetchIGDBRequest('https://api.igdb.com/v4/involved_companies', {
            method: 'POST',
            headers: {
                'Client-ID': process.env.IGDB_CLIENT_ID,
                'Authorization': `Bearer ${accessToken}`,
                'Accept': 'application/json'
            },
            body: `fields company; where id = (${involvedCompanyIDs.join(',')}) & developer = true;`
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch companies from IGDB API: ${response.statusText}`);
        }

        const companyIDData = await response.json();
        if (companyIDData.length === 0) {
            return [];
        }
        const companyIDs = companyIDData.map(company => company.company);

        const companyResponse = await fetchIGDBRequest('https://api.igdb.com/v4/companies', {
            method: 'POST',
            headers: {
                'Client-ID': process.env.IGDB_CLIENT_ID,
                'Authorization': `Bearer ${accessToken}`,
                'Accept': 'application/json'
            },
            body: `fields name; where id = (${companyIDs.join(',')});`
        });

        if (!companyResponse.ok) {
            throw new Error(`Failed to fetch company names from IGDB API: ${companyResponse.statusText}`);
        }
        const companyData = await companyResponse.json();
        return companyData.map(company => company.name);
    } catch (error) {
        console.error('Error fetching companies from IGDB:', error);
        return [];
    }
}

async function fetchIGDBCoverURL(coverID) {
    const size = '1080p';
    const accessToken = await getIGDBAccessToken();
    if (!accessToken) {
        throw new Error("Could not retrieve IGDB access token");
    }

    try {
        const response = await fetchIGDBRequest('https://api.igdb.com/v4/covers', {
            method: 'POST',
            headers: {
                'Client-ID': process.env.IGDB_CLIENT_ID,
                'Authorization': `Bearer ${accessToken}`,
                'Accept': 'application/json'
            },
            body: `fields image_id; where id = ${coverID};`
        });
        const coverData = await response.json();
        const cover = coverData[0];

        if (coverData.length > 0 && cover.image_id) {
            const hash = cover.image_id;
            return `https://images.igdb.com/igdb/image/upload/t_${size}/${hash}.jpg`;
        }
        return null;
    } catch (error) {
        console.error('Error fetching IGDB cover URL:', error);
        return null;
    }
}

function mapNameToEnumValue(name, enumObject, aliases = {}) {
    const normalize = value => value.toLowerCase()
        .replace(/&/g, 'and')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    const normalizedName = normalize(name);
    const withoutParenthetical = normalize(name.replace(/\(.*\)/g, ''));
    const parentheticalValue = name.match(/\(([^)]+)\)/);
    const parentheticalName = parentheticalValue ? normalize(parentheticalValue[1]) : '';

    const candidates = [normalizedName, withoutParenthetical, parentheticalName];
    const aliasValue = candidates
        .map(candidate => aliases[candidate])
        .find(Boolean);

    return aliasValue || Object.values(enumObject).find(value =>
        candidates.some(candidate =>
            candidate === value || candidate.startsWith(`${value}-`)
        )
    );
}

const CHEAP_SHARK_REQUEST_INTERVAL_MS = 250;
const CHEAP_SHARK_MAX_RETRIES = 3;
let cheapSharkRequestQueue = Promise.resolve();
let lastCheapSharkRequestTime = 0;

function fetchCheapSharkRequest(url, options) {
    const request = cheapSharkRequestQueue.then(async () => {
        for (let retryCount = 0; retryCount <= CHEAP_SHARK_MAX_RETRIES; retryCount++) {
            const waitTime = Math.max(
                0,
                CHEAP_SHARK_REQUEST_INTERVAL_MS - (Date.now() - lastCheapSharkRequestTime)
            );
            if (waitTime > 0) {
                await new Promise(resolve => setTimeout(resolve, waitTime));
            }

            lastCheapSharkRequestTime = Date.now();
            const response = await fetch(url, options);
            if (response.status !== 429 || retryCount === CHEAP_SHARK_MAX_RETRIES) {
                return response;
            }
            const retryDelay = Number(response.headers.get('retry-after')) * 1000;

            console.warn(
                `CheapShark rate limit reached. Retrying in ${retryDelay}ms.`
            );
            await new Promise(resolve => setTimeout(resolve, retryDelay));
        }
    });

    cheapSharkRequestQueue = request.catch(() => { });
    return request;
}

module.exports = {
    getIGDBAccessToken,
    fetchIGDBRequest,
    fetchIGDBGenres,
    fetchIGDBPlatforms,
    fetchIGDBCountryCode,
    fetchIGDBCompanies,
    fetchIGDBCoverURL,
    mapNameToEnumValue,
    fetchCheapSharkRequest
};