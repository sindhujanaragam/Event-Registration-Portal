const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Student = require("./Student");
const Event = require("./Event");

function isValidObjectId(value) {
    return typeof value === "string" && mongoose.Types.ObjectId.isValid(value);
}

router.post("/login", async (req, res) => {
    try {
        const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
        const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
        const rollno = typeof req.body.rollno === "string" ? req.body.rollno.trim() : "";

        if (!name || !email || !rollno) {
            return res.status(400).json({ message: "Name, email and roll number are required" });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ message: "Enter a valid email address" });
        }

        let student = await Student.findOne({ rollno });
        if (!student) {
            student = new Student({ name, email, rollno, registeredEvents: [] });
            await student.save();
        } else {
            student.name = name;
            student.email = email;
            await student.save();
        }

        res.json({ _id: student._id, name: student.name, email: student.email, rollno: student.rollno });
    } catch (err) {
        if (err && err.code === 11000) {
            return res.status(409).json({ message: "A student with this roll number already exists" });
        }
        console.error(err);
        res.status(500).json({ message: "Login failed" });
    }
});

router.post("/register", async (req, res) => {
    try {
        const { studentId, eventId, department } = req.body;

        if (!isValidObjectId(studentId) || !isValidObjectId(eventId)) {
            return res.status(400).json({ message: "Invalid student or event identifier" });
        }

        if (typeof department !== "string" || !department.trim()) {
            return res.status(400).json({ message: "Department is required" });
        }

        const [student, event] = await Promise.all([
            Student.findById(studentId),
            Event.findById(eventId)
        ]);

        if (!student || !event) {
            return res.status(404).json({ message: "Student or Event not found" });
        }

        if (event.participants.some(id => id.toString() === student._id.toString())) {
            return res.status(409).json({ message: "Already registered" });
        }

        event.participants.push(student._id);
        if (!student.registeredEvents.some(id => id.toString() === event._id.toString())) {
            student.registeredEvents.push(event._id);
        }

        await Promise.all([event.save(), student.save()]);
        res.status(201).json({ message: "Successfully registered" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Registration failed" });
    }
});

router.get("/events", async (req, res) => {
    try {
        const events = await Event.find().populate({ path: "participants", select: "name rollno" });
        res.json(events);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch events" });
    }
});

module.exports = router;
