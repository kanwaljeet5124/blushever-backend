const mongoose = require("mongoose");

const topicSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true
        },
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Categories",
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
        isFeatured: {
            type: Boolean,
            default: false
        },
        isPopular: {
            type: Boolean,
            default: false
        }
    },
    {timestamps: true}
);

const Topics = mongoose.model("Topics", topicSchema);
module.exports = { Topics };