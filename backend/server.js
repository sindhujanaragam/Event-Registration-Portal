require("dotenv").config();

const path = require("path");
const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

// ---- config checks ----
if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD) {
    console.error("Missing ADMIN_USERNAME / ADMIN_PASSWORD. Copy .env.example to .env and set them.");
    process.exit(1);
}
if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
    console.warn("JWT_SECRET not set: using a random one (everyone is logged out on restart).");
}

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/eventPortal";
const PORT = process.env.PORT || 5000;

const studentRoutes = require("./Routes/studentRoutes");
const adminRoutes = require("./Routes/adminRoutes");

const app = express();

app.use(express.json({ limit: "50kb" }));
app.use(cors(process.env.CORS_ORIGIN ? { origin: process.env.CORS_ORIGIN } : undefined));

app.use("/api/students", studentRoutes);
app.use("/api/admin", adminRoutes);

// Serve the frontend too: open http://localhost:5000
const frontendDir = path.join(__dirname, "..", "frontend");
app.use(express.static(frontendDir));
app.get("/", (req, res) => res.redirect("/login.html"));

// unknown /api route -> JSON 404
app.use("/api", (req, res) => res.status(404).json({ error: "Route not found" }));

// catch-all error handler (bad JSON bodies etc.)
app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Invalid JSON" });
    }
    console.error(err);
    res.status(500).json({ error: "Server error" });
});

// Only start listening once the database is reachable
mongoose
    .connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 })
    .then(() => {
        console.log("MongoDB Connected");
        app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
    })
    .catch((err) => {
        console.error("MongoDB connection failed:", err.message);
        process.exit(1);
    });
