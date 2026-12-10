// studentRoutes.js
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Student = require("../Models/Student");
const Event = require("../Models/Event");
const { sign, requireRole, safeEqual } = require("../middleware/auth");

const isStr = (v) => typeof v === "string" && v.trim().length > 0;

function publicStudent(s) {
    return {
        _id: s._id,
        name: s.name,
        email: s.email,
        rollno: s.rollno,
        department: s.department || ""
    };
}

// POST /api/students/login
// Finds the student by roll number (email must match) or creates a new one.
router.post("/login", async (req, res) => {
    try {
        const { name, email, rollno } = req.body || {};

        if (!isStr(rollno) || !isStr(email)) {
            return res.status(400).json({ error: "Roll number and email are required" });
        }

        const roll = rollno.trim().toUpperCase();
        const mail = email.trim().toLowerCase();

        let student = await Student.findOne({ rollno: roll });

        if (student) {
            if (!safeEqual(student.email, mail)) {
                return res.status(401).json({ error: "Roll number and email do not match" });
            }
        } else {
            if (!isStr(name)) {
                return res.status(400).json({ error: "Name is required for first-time login" });
            }
            try {
                student = await Student.create({ name, email: mail, rollno: roll });
            } catch (err) {
                if (err.code === 11000) {
                    // two first-logins raced; the other one won
                    student = await Student.findOne({ rollno: roll });
                    if (!student || !safeEqual(student.email, mail)) {
                        return res.status(401).json({ error: "Roll number and email do not match" });
                    }
                } else if (err.name === "ValidationError") {
                    return res.status(400).json({ error: "Please enter a valid name and email" });
                } else {
                    throw err;
                }
            }
        }

        const token = sign({ role: "student", id: student._id.toString() });
        res.json({ token, student: publicStudent(student) });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Login failed" });
    }
});

// GET /api/students/events  (student only)
// Participant identities are NOT exposed to students, only counts.
router.get("/events", requireRole("student"), async (req, res) => {
    try {
        const me = req.user.id;
        const events = await Event.find().sort({ date: 1 }).lean();

        res.json(
            events.map((e) => ({
                _id: e._id,
                name: e.name,
                date: e.date,
                venue: e.venue,
                description: e.description,
                participantCount: e.participants.length,
                registered: e.participants.some((p) => p.toString() === me)
            }))
        );
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch events" });
    }
});

// POST /api/students/register  (student only) body: { eventId, department }
// The student comes from the token, never from the request body.
router.post("/register", requireRole("student"), async (req, res) => {
    try {
        const { eventId, department } = req.body || {};
        const studentId = req.user.id;

        if (!mongoose.isValidObjectId(eventId)) {
            return res.status(400).json({ error: "Invalid event" });
        }
        if (!isStr(department)) {
            return res.status(400).json({ error: "Department is required" });
        }

        // Atomic: only adds if the student isn't already a participant
        const updated = await Event.findOneAndUpdate(
            { _id: eventId, participants: { $ne: studentId } },
            { $addToSet: { participants: studentId } },
            { new: true }
        );

        if (!updated) {
            const exists = await Event.exists({ _id: eventId });
            if (!exists) return res.status(404).json({ error: "Event not found" });
            return res.status(409).json({ error: "Already registered" });
        }

        await Student.updateOne(
            { _id: studentId },
            { $addToSet: { registeredEvents: eventId }, $set: { department: department.trim() } }
        );

        res.json({ message: "Successfully registered" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Registration failed" });
    }
});

// DELETE /api/students/register/:eventId  (student only)
router.delete("/register/:eventId", requireRole("student"), async (req, res) => {
    try {
        const { eventId } = req.params;
        const studentId = req.user.id;

        if (!mongoose.isValidObjectId(eventId)) {
            return res.status(400).json({ error: "Invalid event" });
        }

        const updated = await Event.findOneAndUpdate(
            { _id: eventId, participants: studentId },
            { $pull: { participants: studentId } }
        );
        if (!updated) {
            return res.status(404).json({ error: "You are not registered for this event" });
        }

        await Student.updateOne({ _id: studentId }, { $pull: { registeredEvents: eventId } });
        res.json({ message: "Registration cancelled" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not cancel registration" });
    }
});

module.exports = router;
