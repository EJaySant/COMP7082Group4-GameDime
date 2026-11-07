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

module.exports = {
    getIGDBAccessToken
};