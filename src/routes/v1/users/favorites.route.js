const express = require('express');
const {userFavorites, userWorkoutController, userRecipeController, userBlogController} = require('../../../controllers');
const firebaseAuth = require('../../../middlewares/firebaseAuth');

const router = express.Router();

router.post(
    "/workout/:workoutId",
    firebaseAuth('user'),
    userWorkoutController.toggleFavoriteWorkout
);

router.post(
    "/recipe/:recipeId",
    firebaseAuth('user'),
    userRecipeController.toggleFavoriteRecipe
);

router.post(
    "/blog/:blogId",
    firebaseAuth('user'),
    userBlogController.toggleFavoriteBlog
);

router.get(
    "/getFavorites",
    firebaseAuth('user'),
    userFavorites.getAllFavoritesByModule
);
router.get(
    "/getFavoritesIds",
    firebaseAuth('user'),
    userFavorites.getFavoriteItemIdsByType
);

module.exports = router;