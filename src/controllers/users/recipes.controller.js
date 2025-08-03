const catchAsync = require('../../utils/catchAsync');
const { categoryService, userRecipeService, favoriteService} = require('../../services');
const {Favorite} = require('../../models');
const mongoose = require('mongoose');
const getRecipePageData = catchAsync(async (req, res) => {
    const categoryQuery = {
        sort: '-order',
        isActive: 'true',
        module: 'nutrition',
        count:"gt:0",
        fields: "name,_id,hasNew,image,isFeatured,isPopular,isActive,module"
    };
    const recipeQuery = {
        sort: '-order',
        isPublished: 'true',
        isPopular: "true",
        fields: "_id,name,image,servings,preperationTime,mealTime,isPublished,isDeleted,isFeatured"
    };
    const featuredRecipeQuery = {
        sort: '-order',
        isPublished: 'true',
        isFeatured: 'true',
        fields: "_id,name,image,servings,preperationTime,mealTime,isPublished,isDeleted,isFeatured"
    };

    const categories = await categoryService.getAllCategories({query:categoryQuery});
    const featuredCategories = categories.data.filter((item, index) => item.isFeatured);
    const popularCategories = categories.data.filter((item, index) => item.isPopular);

    const featuredWorkout = await userRecipeService.fetchAllRecipesWithoutPagination({query: featuredRecipeQuery});
    const workouts = await userRecipeService.fetchAllRecipesForPopularCategories(popularCategories, {query:recipeQuery})

    const results = {
        featuredRecipes: featuredWorkout.data,
        categories: featuredCategories,
        popular: workouts.data,
    }
    res.status(200).json({
        status: true,
        data: results,
        message: "Recipes page data fetched successfully."
    });
});

const getOneRecipe = catchAsync(async (req, res) => {
    try{
        const workoutId = req.params.recipeId;
        if (!mongoose.Types.ObjectId.isValid(workoutId)) {
            return res.status(400).send({
                status: false,
                message: "Invalid recipe ID format"
            });
        }

        const workouts =  await userRecipeService.getRecipeById(workoutId);
        
        if(workouts){
            res.status(200).send({
                status: true,
                data: workouts
            });
        }
        else{
            res.status(404).send({
                status: false,
                message: "Recipe not found"
            });
        }
    }
    catch(e){
        console.log(e);
        res.status(500).send({
            status: false,
            message: "Error while fetching the recipe."
        });
    }
});

const getAllRecipes = catchAsync(async (req, res) => {
    try{
        const workoutQuery = {
            sort: '-order',
            fields: "_id,name,image,servings,preperationTime,mealTime,isPublished,isDeleted,isFeatured,isPopular"
        };
        const {data, pagination} = await userRecipeService.fetchAllRecipesWithPagination({query: {...req.query, ...workoutQuery}});
    
        res.status(200).send({
            status: true,
            data,
            pagination
        });
    }
    catch(e){
        console.log(e);
        res.status(500).send({
            status: false,
            message: "Error while fetching the recipes."
        }); 
    }
});

const toggleFavoriteRecipe = catchAsync(async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try{
        const userId = req.user.id;
        const recipeId = req.params.recipeId;
        // Check if the workout exists
        const recipe = await userRecipeService.getRecipeById(recipeId);
        if (!recipe) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ status: false, message: "Recipe not found" });
        }
    
        // Check if the favorite already exists
        const existingFavorite = await favoriteService.getOneFavoriteRecord({
            user: userId,
            item: recipeId,
            itemType: 'Recipes'
        });

        if (existingFavorite) {
            // Remove favorite
            await favoriteService.deleteOneFavoriteRecord(existingFavorite._id, session);
        
            // Decrement countFavorite in the workout
            await favoriteService.updateRecipeFavoriteCount(recipeId, "DEC", session);
            await session.commitTransaction();
            session.endSession();
            return res.status(200).json({ 
                status: true, 
                data:{
                    isFavorite: false
                }, 
                message: "Recipe removed from favorites" });
          } 
          else {
            await Favorite.create([{
              user: userId,
              item: recipeId,
              itemType: 'Recipes'
            }], {session});
        
            // Increment countFavorite in the workout
            await favoriteService.updateRecipeFavoriteCount(recipeId, "INC", session);
            await session.commitTransaction();
            session.endSession();
            return res.status(200).json({ 
                status: true, 
                data:{
                    isFavorite: true
                }, 
                message: "Recipe added to favorites" });
          }
    }
    catch(e){
        await session.abortTransaction();
        session.endSession();
        console.log(e);
        return res.status(500).json({ status: false, message: "Something went wrong while toggling favorite recipe" });
    }
});

module.exports = {
    getRecipePageData,
    getOneRecipe,
    getAllRecipes,
    toggleFavoriteRecipe
}