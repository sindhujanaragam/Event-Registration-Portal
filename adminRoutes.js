// adminRoutes.js
const express = require("express");
const router = express.Router();

const Event = require("./Event");
const Student = require("./Student");

function requireAdmin(req, res, next) {
    if (req.headers["x-admin-key"] === process.env.ADMIN_KEY) {
        return next();
    }
    return res.status(401).json({ message: "Unauthorized" });
}

router.post("/login", (req, res) => {
    const username = typeof req.body.username === "string" ? req.body.username.trim() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const adminUsername = process.env.ADMIN_USERNAME || "admin";
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword) {
        return res.status(500).json({ message: "Admin credentials are not configured" });
    }

    if (username === adminUsername && password === adminPassword) {
        const key = process.env.ADMIN_KEY;
        if (!key) return res.status(500).json({ message: "Admin key is not configured" });
        return res.json({ message: "Admin login successful", adminKey: key });
    }

    return res.status(401).json({ message: "Invalid credentials" });
});

router.post("/addEvent", requireAdmin, async (req, res) => {
    try {
        const { name, date, venue, description } = req.body;
        if (!name || !date || !venue) {
            return res.status(400).json({ message: "Name, date and venue are required" });
        }

        const newEvent = new Event({ name, date, venue, description: description || "", participants: [] });
        await newEvent.save();
        res.status(201).json({ message: "Event added successfully", event: newEvent });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error adding event" });
    }
});

router.get("/events", requireAdmin, async (req, res) => {
    try {
        const events = await Event.find().populate({ path: "participants", select: "name rollno" });
        res.json(events);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error fetching events" });
    }
});

router.delete("/deleteEvent/:id", requireAdmin, async (req, res) => {
    try {
        const event = await Event.findByIdAndDelete(req.params.id);
        if (!event) return res.status(404).json({ message: "Event not found" });
        await Student.updateMany({ registeredEvents: event._id }, { $pull: { registeredEvents: event._id } });
        res.json({ message: "Event deleted successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error deleting event" });
    }
});

router.put("/updateEvent/:id", requireAdmin, async (req, res) => {
    try {
        const { name, date, venue, description } = req.body;
        const event = await Event.findByIdAndUpdate(
            req.params.id,
            { name, date, venue, description },
            { new: true, runValidators: true }
        );
        if (!event) return res.status(404).json({ message: "Event not found" });
        res.json({ message: "Event updated successfully", event });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error updating event" });
    }
});

router.get("/studentsCount", requireAdmin, async (req, res) => {
    try {
        const count = await Student.countDocuments();
        res.json({ count });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error counting students" });
    }
});

module.exports = router;
