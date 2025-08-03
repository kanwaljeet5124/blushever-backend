const mongoose = require("mongoose");

const favoriteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    item: { type: mongoose.Schema.Types.ObjectId, refPath: 'itemType' },
    itemType: { type: String, enum: ['Workouts', 'Recipes', 'Blogs'] },
  },
  { timestamps: true }
);

// Ensure a user can't favorite the same item twice
favoriteSchema.index({ user: 1, item: 1, itemType: 1 }, { unique: true });

const Favorite = mongoose.model("Favorite", favoriteSchema);
module.exports = { Favorite };
