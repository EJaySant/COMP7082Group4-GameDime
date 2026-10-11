
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Configure EJS templates.
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Serve CSS and JavaScript from the public folder.
app.use(express.static(path.join(__dirname, "public")));

// Homepage.
app.get("/", (req, res) => {
    res.render("home");
});

app.listen(PORT, () => {
    console.log(`GameDime running at http://localhost:${PORT}`);
});
