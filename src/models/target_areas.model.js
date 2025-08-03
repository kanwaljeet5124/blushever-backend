const mongoose = require('mongoose');

const {paginate} = require('./plugins/paginate');

const targetAreaSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            unique: true
        },
        image: {
            type: mongoose.Schema.Types.Mixed,
            default: null,
        },
        order: {
            type: Number,
            default: 100
        },
        description: {
            type: String,
            default: null
        },
        count: {
            type: Number,
            default: 0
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
    },
    { timestamps: true }
);

targetAreaSchema.plugin(paginate);
const TargetAreas = mongoose.model("TargetAreas", targetAreaSchema);
module.exports = { TargetAreas };