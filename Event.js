const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 150 },
    date: { type: Date, required: true },
    venue: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 1000, default: "" },

    participants: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student"
        }
    ]
});

module.exports = mongoose.model("Event", eventSchema);
