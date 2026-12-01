/**
 * Validation helper module for checking numeric bounds and domain enum membership during model initialization.
 *
 * Responsibilities:
 * - Validates non-negative numbers and inclusive numeric ranges (`isNonNegativeNumber`, `isNumberBetween`).
 * - Checks whether values belong to `Genre`, `Platform`, or `ISOCountryCode` enum definitions.
 *
 * Dependencies: ./genreEnum, ./platformEnum, ./isoCountryCodeEnum
 * Used by: Domain model initialization/validation helpers
 */
const { Genre } = require('./genreEnum');
const { Platform } = require('./platformEnum');
const { ISOCountryCode } = require('./isoCountryCodeEnum');

function isNonNegativeNumber(value) {
    return typeof value === 'number' && value >= 0;
}

function isNumberBetween(value, min, max) {
    return typeof value === 'number' && value >= min && value <= max;
}

function isValidGenre(value) {
    return Object.values(Genre).includes(value);
}

function isValidPlatform(value) {
    return Object.values(Platform).includes(value);
}

function isValidISOCountryCode(value) {
    return Object.values(ISOCountryCode).includes(value);
}

module.exports = {
    isNonNegativeNumber,
    isNumberBetween,
    isValidGenre,
    isValidPlatform,
    isValidISOCountryCode
};