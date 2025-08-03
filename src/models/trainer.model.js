const mongoose = require('mongoose');
const {paginate} = require('./plugins/paginate');

const trainerSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            trim: true,
            required: true
        },
        description: {
            type: String,
            default: null
        },
        instagramHandler: {
            type: String,
            default: null
        },
        followerCount: {
            type: Number,
            default: 0,
            min: 0
        },
        image: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        },
        bannerImage: {
            type:  mongoose.Schema.Types.Mixed,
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
        isPopular: {
            type: Boolean,
            default: false
        },
        isFeatured: {
            type: Boolean,
            default: false
        },
        count: {
            type: Number,
            default: 0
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

trainerSchema.plugin(paginate);
const Trainers = mongoose.model("Trainers", trainerSchema);
module.exports = { Trainers };