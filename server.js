const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

const studentRoutes = require("./studentRoutes");
const adminRoutes = require("./adminRoutes");

const app = express();

app.use(express.json({ limit: "100kb" }));

const allowedOrigin = process.env.CORS_ORIGIN;
app.use(cors(allowedOrigin ? {
    origin: allowedOrigin.split(",").map(origin => origin.trim()),
    credentials: true
} : undefined));

const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/eventPortal";

mongoose.connect(mongoUri)
    .then(() => console.log("MongoDB Connected"))
    .catch(err => {
        console.error("MongoDB connection failed:", err.message);
        process.exit(1);
    });

// Serve the frontend at the domain root instead of returning the API 404 JSON.
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "login.html"));
});

app.use("/api/students", studentRoutes);
app.use("/api/admin", adminRoutes);
app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// Allow direct navigation to frontend pages and assets (e.g. /Dashboard.html).
app.use(express.static(__dirname));

app.use((req, res) => res.status(404).json({ message: "Route not found" }));

app.use((err, req, res, next) => {
    console.error(err);
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({ message: "Invalid JSON body" });
    }
    res.status(500).json({ message: "Internal server error" });
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server running on port ${port}`));
