const express = require('express');
const {userRecipeController} = require('../../../controllers');
const router = express.Router();

router.get(
    "/page-data",
    userRecipeController.getRecipePageData
);

router.get(
    "/:recipeId",
    userRecipeController.getOneRecipe
);

router.get(
    "/",
    userRecipeController.getAllRecipes
);

module.exports = router;