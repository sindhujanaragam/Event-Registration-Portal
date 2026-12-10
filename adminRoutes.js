// adminRoutes.js
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Event = require("../Models/Event");
const Student = require("../Models/Student");
const {
    sign,
    requireRole,
    safeEqual,
    loginLimiter,
    recordFailure,
    clearFailures
} = require("../middleware/auth");

const isStr = (v) => typeof v === "string" && v.trim().length > 0;
const isAdmin = requireRole("admin");

function validateEventBody(body) {
    const { name, date, venue, description } = body || {};
    if (!isStr(name) || !isStr(venue)) return { error: "Name and venue are required" };
    if (!isStr(date) || Number.isNaN(Date.parse(date))) return { error: "A valid date is required" };
    if (description != null && typeof description !== "string") return { error: "Invalid description" };
    return { value: { name, date, venue, description: description || "" } };
}

// POST /api/admin/login  -> { token }
router.post("/login", loginLimiter, (req, res) => {
    const { username, password } = req.body || {};

    const ok =
        typeof username === "string" &&
        typeof password === "string" &&
        safeEqual(username, process.env.ADMIN_USERNAME) &&
        safeEqual(password, process.env.ADMIN_PASSWORD);

    if (!ok) {
        recordFailure(req.ip);
        return res.status(401).json({ error: "Invalid credentials" });
    }

    clearFailures(req.ip);
    res.json({ message: "Admin login successful", token: sign({ role: "admin" }, "4h") });
});

// POST /api/admin/addEvent
router.post("/addEvent", isAdmin, async (req, res) => {
    try {
        const { error, value } = validateEventBody(req.body);
        if (error) return res.status(400).json({ error });

        const event = await Event.create({ ...value, participants: [] });
        res.status(201).json({ message: "Event added successfully", event });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Error adding event" });
    }
});

// GET /api/admin/events  (includes participant names / roll numbers)
router.get("/events", isAdmin, async (req, res) => {
    try {
        const events = await Event.find()
            .sort({ date: 1 })
            .populate({ path: "participants", select: "name rollno department" });
        res.json(events);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Error fetching events" });
    }
});

// DELETE /api/admin/deleteEvent/:id
router.delete("/deleteEvent/:id", isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: "Invalid event id" });

        const deleted = await Event.findByIdAndDelete(id);
        if (!deleted) return res.status(404).json({ error: "Event not found" });

        // remove dangling references from students
        await Student.updateMany({ registeredEvents: id }, { $pull: { registeredEvents: id } });

        res.json({ message: "Event deleted successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Error deleting event" });
    }
});

// PUT /api/admin/updateEvent/:id
router.put("/updateEvent/:id", isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: "Invalid event id" });

        const { error, value } = validateEventBody(req.body);
        if (error) return res.status(400).json({ error });

        const updated = await Event.findByIdAndUpdate(id, value, { new: true, runValidators: true });
        if (!updated) return res.status(404).json({ error: "Event not found" });

        res.json({ message: "Event updated successfully", event: updated });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Error updating event" });
    }
});

// GET /api/admin/studentsCount
router.get("/studentsCount", isAdmin, async (req, res) => {
    try {
        const count = await Student.countDocuments();
        res.json({ totalStudents: count });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Error counting students" });
    }
});

module.exports = router;
