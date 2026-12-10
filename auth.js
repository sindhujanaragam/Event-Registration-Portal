const jwt = require("jsonwebtoken");
const crypto = require("crypto");

function secret() {
    return process.env.JWT_SECRET;
}

function sign(payload, expiresIn = "8h") {
    return jwt.sign(payload, secret(), { expiresIn });
}

// Require a valid Bearer token with the given role ("student" | "admin")
function requireRole(role) {
    return (req, res, next) => {
        const header = req.headers.authorization || "";
        const token = header.startsWith("Bearer ") ? header.slice(7) : null;
        if (!token) return res.status(401).json({ error: "Authentication required" });

        try {
            const payload = jwt.verify(token, secret());
            if (payload.role !== role) {
                return res.status(403).json({ error: "Not allowed" });
            }
            req.user = payload;
            next();
        } catch (err) {
            return res.status(401).json({ error: "Session expired, please log in again" });
        }
    };
}

// Constant-time string comparison (hash first so lengths always match)
function safeEqual(a, b) {
    const ha = crypto.createHash("sha256").update(String(a)).digest();
    const hb = crypto.createHash("sha256").update(String(b)).digest();
    return crypto.timingSafeEqual(ha, hb);
}

// Tiny in-memory limiter for the admin login (max 5 failures / 15 min / IP)
const failures = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;

function loginLimiter(req, res, next) {
    const now = Date.now();
    const entry = failures.get(req.ip);
    if (entry && now - entry.first < WINDOW_MS && entry.count >= MAX_FAILS) {
        return res.status(429).json({ error: "Too many attempts, try again later" });
    }
    next();
}

function recordFailure(ip) {
    const now = Date.now();
    const entry = failures.get(ip);
    if (!entry || now - entry.first >= WINDOW_MS) {
        failures.set(ip, { first: now, count: 1 });
    } else {
        entry.count++;
    }
}

function clearFailures(ip) {
    failures.delete(ip);
}

module.exports = { sign, requireRole, safeEqual, loginLimiter, recordFailure, clearFailures };
