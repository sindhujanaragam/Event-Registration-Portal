const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    rollno: { type: String, required: true, trim: true, unique: true },
    registeredEvents: [{ type: mongoose.Schema.Types.ObjectId, ref: "Event" }]
}, { timestamps: true });

studentSchema.index({ email: 1 });

module.exports = mongoose.model("Student", studentSchema);
