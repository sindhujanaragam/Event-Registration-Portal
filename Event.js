const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    date: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student" }]
}, { timestamps: true });

module.exports = mongoose.model("Event", eventSchema);
