/**
 * Enum definitions, alias mappings, and category metadata for normalized video game genres.
 *
 * Responsibilities:
 * - Defines a frozen `Genre` lookup of canonical slug values (e.g., `action`, `rpg`, `strategy`).
 * - Maps external API genre variants and synonyms to `Genre` values via `genreAliases`.
 * - Generates default `categories` display objects with formatted name, symbol, color, and description fields.
 *
 * Dependencies: None
 * Used by: ../managers/utils, ../controllers/dealController
 */
const Genre = Object.freeze({
    ACTION: 'action',
    INDIE: 'indie',
    ADVENTURE: 'adventure',
    RPG: 'rpg',
    STRATEGY: 'strategy',
    SHOOTER: 'shooter',
    CASUAL: 'casual',
    SIMULATION: 'simulation',
    PUZZLE: 'puzzle',
    ARCADE: 'arcade',
    PLATFORMER: 'platformer',
    MASSIVELY_MULTIPLAYER: 'massively-multiplayer',
    RACING: 'racing',
    SPORTS: 'sports',
    FIGHTING: 'fighting',
    FAMILY: 'family',
    BOARD_CARD: 'board-games',
    CARDS: 'card',
    EDUCATIONAL: 'educational',
    POINT_AND_CLICK: 'point-and-click',
    MUSIC: 'music',
    TACTICAL: 'tactical',
    QUIZ_TRIVIA: 'quiz-trivia',
    PINBALL: 'pinball',
    VISUAL_NOVEL: 'visual-novel',
    MOBA: 'moba'
});

const genreAliases = Object.freeze({
    'role-playing-rpg': Genre.RPG,
    'role-playing': Genre.RPG,
    rpg: Genre.RPG,
    simulator: Genre.SIMULATION,
    sport: Genre.SPORTS,
    platform: Genre.PLATFORMER,
    'card-and-board-game': Genre.BOARD_CARD,
    'hack-and-slash-beat-em-up': Genre.ACTION,
    'real-time-strategy-rts': Genre.STRATEGY,
    'turn-based-strategy-tbs': Genre.STRATEGY,
    'point-and-click': Genre.ADVENTURE
});

const categories = Object.values(Genre).map(genre => ({
    name: genre.at(0).toUpperCase() + genre.slice(1),
    symbol: genre.charAt(0).toUpperCase() + genre.slice(genre.length).toUpperCase(),
    color: `hsl(${Math.floor(Math.random() * 360)}, 70%, 50%)`,
    description: `Explore ${genre} games`
}));

module.exports = { Genre, genreAliases, categories };