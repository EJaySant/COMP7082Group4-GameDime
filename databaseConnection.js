/**
 * Initializes and exports the shared MongoDB Atlas `MongoClient` instance for the GameDime application.
 *
 * Responsibilities:
 * - Loads environment variables via `dotenv` and reads MongoDB Atlas credentials (`MONGODB_HOST`, `MONGODB_USER`, `MONGODB_PASSWORD`).
 * - Constructs the `mongodb+srv` connection URI targeting `GameDimeDB` with retry and majority write options and instantiates `MongoClient`.
 *
 * Dependencies: dotenv, mongodb (MongoClient)
 * Used by: ../repositories/dealRepository, ../repositories/gameRepository, ../repositories/storefrontRepository, ../repositories/userRepository.js
 */
require("dotenv").config();

const mongodb_host = process.env.MONGODB_HOST;
const mongodb_user = process.env.MONGODB_USER;
const mongodb_password = process.env.MONGODB_PASSWORD;

const MongoClient = require("mongodb").MongoClient;
const atlasURI = `mongodb+srv://${mongodb_user}:${mongodb_password}@${mongodb_host}/GameDimeDB?retryWrites=true&w=majority`;
var database = new MongoClient(atlasURI, {});
module.exports = { database };