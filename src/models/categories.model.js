const mongoose = require("mongoose");
const {paginate} = require("./plugins/paginate");

const categorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true
        },
        image: {
            type: mongoose.Schema.Types.Mixed,
            default: null,
        },
        module: {
            type: String,
            default: "workout",
            required: true,
            enum: ["hair", "face","blog"]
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
        },
        hasNew: {
            type: Boolean,
            default: false
        },
        count:{
            type: Number,
            default: 0
        }
    },
    {timestamps: true}
);

categorySchema.plugin(paginate);
const Categories = mongoose.model("Categories", categorySchema);
module.exports = { Categories };