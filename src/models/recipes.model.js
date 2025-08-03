const mongoose = require("mongoose");
const {paginate} = require("./plugins/paginate");

const recipeSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            default: null
        },
        image: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        },
        videoRecipe: {
            type: String,
            default: null
        },
        categories: {
            type: [mongoose.Schema.Types.ObjectId],
            ref: "Categories",
            default: []
        },
        mealTime: {
            type: [String],
            enum: ["breakfast", "lunch", "dinner", "dessert"],
            default: [],
            validate: {
                validator: function(v) {
                    if (v.length > 0) {
                        return v.every(meal => 
                            ["breakfast", "lunch", "dinner", "dessert"].includes(meal.toLowerCase())
                        );
                    }
                    return true;
                },
                message: 'Invalid meal time value'
            },
            set: function(v) {
                if (!v || v.length === 0) return [];
                return v.filter(meal => meal).map(meal => meal.toLowerCase());
            }
        },
        preperationTime: {
            type: Number,
            default: 0
        },
        servings: {
            type: Number,
            default: 0
        },
        calories: {
            type: Number,
            default: 0
        },
        order:{
            type: Number,
            default: 100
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
        countFavorite: {
            type: Number,
            default: 0
        },
        countCompleted: {
            type: Number,
            default: 0
        },
        isDeleted: {
            type: Boolean,
            default: false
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

recipeSchema.plugin(paginate);
const Recipes = mongoose.model("Recipes", recipeSchema);
module.exports = { Recipes };
