const mongoose = require("mongoose");

const blogsSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            default: ""
        },
        content: {
            type: String,
            default: ""
        },
        image: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        },
        video: {
            type: String,
            default: null
        },
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Categories",
            default: []
        },
        topics: {
            type: [mongoose.Schema.Types.ObjectId],
            ref: "Topics",
            default: []
        },
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Authors",
            default: null
        },
        order:{
            type: Number,
            default: 1
        },
        isPublished: {
            type: Boolean,
            default: false
        },
        isPopular: {
            type: Boolean,
            default: false
        },
        isFeatured: {
            type: Boolean,
            default: false
        },
        isDeleted: {
            type: Boolean,
            default: false
        },
        countFavorite: {
            type: Number,
            default: 0
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Staff",
            default: null
        },
        lastUpdatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Staff",
            default: null
        }
    },
    { timestamps: true }
);

const Blogs = mongoose.model("Blogs", blogsSchema);
module.exports = { Blogs };
