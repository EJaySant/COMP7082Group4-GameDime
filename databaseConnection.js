require("dotenv").config();

const mongodb_host = process.env.MONGODB_HOST;
const mongodb_user = process.env.MONGODB_USER;
const mongodb_password = process.env.MONGODB_PASSWORD;

//debug testing
console.log("DEBUG MONGODB_HOST:", mongodb_host);
console.log("DEBUG MONGODB_USER:", mongodb_user);
console.log("DEBUG MONGODB_PASSWORD:", mongodb_password ? "****** (exists)" : "MISSING/UNDEFINED");

const MongoClient = require("mongodb").MongoClient;
const atlasURI = `mongodb+srv://${mongodb_user}:${mongodb_password}@${mongodb_host}/GameDimeDB?retryWrites=true&w=majority`;
var database = new MongoClient(atlasURI, {});

// Helper function to guarantee connection is open before returning database
async function getDatabase() {
    if (!database.topology || !database.topology.isConnected()) {
        await database.connect();
    }
    return database.db(process.env.MONGODB_DATABASE);
}

module.exports = { getDatabase };