const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
    testDir: "./tests/e2e",
    timeout: 30000,
    use: {
        baseURL: "http://localhost:8000",
        headless: true
    },
    webServer: {
        command: "node server.js",
        url: "http://localhost:8000",
        reuseExistingServer: true,
        timeout: 15000
    },
    projects: [
        {
            name: "chromium",
            use: { browserName: "chromium" }
        }
    ]
});