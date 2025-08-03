const mongoose = require('mongoose');

const authorSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            trim: true,
            required: true
        },
        bio: {
            type: String,
            default: null
        },
        instagramHandler: {
            type: String,
            default: null
        },
        image: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        },
        order: {
            type: Number,
            default: 100
        },
        isActive: {
            type: Boolean,
            default: false
        },
        addedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref:"Staff"
        },
        lastUpdatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref:"Staff"
        }
    }
);
const Authors = mongoose.model("Authors", authorSchema);
module.exports = { Authors };