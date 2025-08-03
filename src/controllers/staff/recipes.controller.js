const catchAsync = require('../../utils/catchAsync');
const {recipeService, categoryService} = require('../../services');
const {fileUploaderService} = require('../../microservices')
const mongoose = require('mongoose');

// Recipe Routes starts from here
const addRecipe = catchAsync(async (req, res) => {
    const session = await mongoose.startSession();
    if (!session) {
        return res.status(500).json({ message: "Failed to start database session" });
    }
    session.startTransaction();

    let newRecipe;
    let uploadedImages;
    let folderName;

    try {
        const {
            name,
            description,
            videoRecipe,
            categories,
            mealTime,
            preperationTime,
            servings,
            calories,
            order,
        } = req.body;

        const file = req.file;

        // Validate categories
        if (categories && categories.length > 0) {
            const categoriesExist = await categoryService.getCategoriesByFilter({ _id: { $in: categories } });
            if (categoriesExist.length !== categories.length) {
                await session.abortTransaction();
                session.endSession();
                return res.status(404).json({ message: "One or more categories not found" });
            }
        }

        // Create the new recipe
        newRecipe = await recipeService.createRecipe({
            name,
            description,
            videoRecipe,
            categories,
            mealTime,
            preperationTime,
            servings,
            calories,
            order,
            createdBy: req.staff._id,
            lastUpdatedBy: req.staff._id
        }, session);

        // Handle file upload if a file is provided
        if (file) {
            folderName = `recipes/${newRecipe._id}`;
            uploadedImages = await fileUploaderService.uploadToSpaces(file, "nutrition", newRecipe.name, folderName);
            await recipeService.updateRecipe({ _id: newRecipe._id }, { image: uploadedImages }, session);
        }

        // Update counts for categories
        if (categories && categories.length > 0) {
            for (const categoryId of categories) {
                await categoryService.updateCategoryCount(categoryId, "INC", session);
            }
        }

        // Commit the transaction
        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({
            status: true,
            data: newRecipe,
            message: "Recipe added successfully."
        });

    } catch (error) {
        await session.abortTransaction();
        session.endSession();

        console.log("Error adding recipe:", error);

        // Rollback file upload if files were uploaded
        if (uploadedImages && folderName) {
            console.log("Rolling back file upload...");
            try {
                const imageKeys = Object.values(uploadedImages).map((variant) => variant.key);
                await fileUploaderService.deleteFromSpaces(imageKeys);
                await fileUploaderService.deleteFolderFromSpaces(folderName);
                console.log("Files deleted successfully.");
            } catch (rollbackError) {
                console.error("Failed to rollback file upload:", rollbackError);
            }
        }

        // Rollback workout creation if the workout was created
        if (newRecipe) {
            console.log("Rolling back workout creation...");
            try {
                await recipeService.deleteRecipe(newRecipe._id);
                console.log("Recipe deleted successfully.");
            } catch (rollbackError) {
                console.error("Failed to rollback workout creation:", rollbackError);
            }
        }

        res.status(500).json({
            status: false,
            message: error.message
        });
    }
});

const getAllRecipes = catchAsync(async (req, res) => {
    try{
        const {data, pagination} =  await recipeService.fetchAllRecipes(req);
        res.status(200).json({
            status: true,
            data,
            pagination,
            message: "Recipes fetched successfully."
        });
    }
    catch(e){
        console.log(e);
        res.status(500).json({
            status: false,
            message: "Error while fetching the recipes."
        });
    }
});

const getOneRecipe = catchAsync(async (req, res) => {
    try{
        const recipeId = req.params.recipeId;
        const workouts =  await recipeService.getRecipeById(recipeId);
        if(workouts){
            res.status(200).json({
                status: true,
                data: workouts
            });
        }
        else{
            res.status(404).json({
                status: false,
                message: "No Recipe found."
            });
        }
    }
    catch(e){
        console.log(e);
        res.status(200).json({
            status: false,
            message: "Error while fetching the recipe."
        });
    }
});

const deleteRecipe = catchAsync(async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    let existingRecipe;
    let deletedFiles = false;

    try {
        const recipeId = req.params.recipeId;

        existingRecipe = await recipeService.getRecipeById(recipeId, session);
        if (!existingRecipe) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ message: "Recipe not found" });
        }

        console.log("Existing Recipe:", existingRecipe);

        if (existingRecipe.image) {
            console.log("Deleting associated files...");
            const folderName = `recipes/${existingRecipe._id}`;
            const imageKeys = Object.values(existingRecipe.image).map((variant) => variant.key);
            await fileUploaderService.deleteFromSpaces(imageKeys);
            await fileUploaderService.deleteFolderFromSpaces(folderName);
            deletedFiles = true;
        }

        await recipeService.deleteRecipe(recipeId, session);

        if (existingRecipe.categories && existingRecipe.categories.length > 0) {
            for (const categoryId of existingRecipe.categories) {
                await categoryService.updateCategoryCount(categoryId, "DEC", session);
            }
        }

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({
            status: true,
            message: "Recipe deleted successfully."
        });

    } catch (error) {
        await session.abortTransaction();
        session.endSession();

        console.log("Error deleting workout:", error);

        // Rollback file deletion if files were deleted but the transaction failed
        if (deletedFiles && existingRecipe.image) {
            console.log("Attempting to restore deleted files...");
            try {
                const folderName = `recipes/${existingRecipe._id}`;
                const imageKeys = Object.values(existingRecipe.image).map((variant) => variant.key);
                await fileUploaderService.uploadToSpaces(existingRecipe.image, "workout", existingRecipe.name, folderName);
                console.log("Files restored successfully.");
            } catch (restoreError) {
                console.error("Failed to restore files:", restoreError);
            }
        }

        res.status(500).json({
            status: false,
            message: error.message
        });
    }
});

const softDeleteRecipe = catchAsync(async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    let existingRecipe;

    try {
        const recipeId = req.params.recipeId;

        existingRecipe = await recipeService.getRecipeById(recipeId, session);
        if (!existingRecipe) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ message: "Recipe not found" });
        }

        if (existingRecipe.categories && existingRecipe.categories.length > 0) {
            for (const categoryId of existingRecipe.categories) {
                if(existingRecipe.isDeleted){
                    await categoryService.updateCategoryCount(categoryId, "INC", session);
                }
                else{
                    await categoryService.updateCategoryCount(categoryId, "DEC", session);
                }
            }
        }
        const updateDeleteStatus = !existingRecipe.isDeleted;
        await recipeService.updateRecipe(recipeId, {isDeleted: updateDeleteStatus}, session);

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({
            status: true,
            message: "Recipe moved to trash successfully."
        });

    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        res.status(500).json({
            status: false,
            message: error.message
        });
    }
});

const editRecipe = catchAsync(async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    let existingRecipe;
    let updatedRecipe;
    let uploadedImages;
    let folderName;

    let addedCategories = [];
    let removedCategories = [];

    try {
        const recipeId = req.params.id;
        const {
            name,
            hasImage,
            description,
            videoRecipe,
            categories,
            mealTime,
            preperationTime,
            servings,
            calories,
            order,
            isPublished,
            isPopular,
            isFeatured
        } = req.body;

        const file = req.file;

        // Fetch the existing recipe
        existingRecipe = await recipeService.getRecipeById(recipeId, session);
        if (!existingRecipe) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({
                status: false,
                message: "Recipe not found."
            });
        }

        // Helper function to parse fields
        const parseField = (field) => {
            if (typeof field === "string") {
                try {
                    const parsed = JSON.parse(field);
                    // Handle arrays specifically
                    if (Array.isArray(parsed)) {
                        return parsed.filter(item => item !== null && item !== undefined);
                    }
                    return parsed;
                } catch (error) {
                    // If it's a string but not JSON, handle accordingly
                    if (field.includes(',')) {
                        return field.split(',').map(item => item.trim()).filter(Boolean);
                    }
                    return field;
                }
            }
            return field;
        };

        // Parse fields
        const parsedCategories = parseField(categories);
        const parsedMealTime = parseField(mealTime);

        // Validate categories if provided
        if (parsedCategories !== undefined && parsedCategories.length > 0) {
            const categoriesExist = await categoryService.getCategoriesByFilter({ _id: { $in: parsedCategories } });
            if (categoriesExist.length !== parsedCategories.length) {
                await session.abortTransaction();
                session.endSession();
                return res.status(404).json({
                    status: false,
                    message: "One or more categories not found"
                });
            }
        }

        // Compare and update categories if provided
        if (parsedCategories !== undefined) {
            const existingCategories = existingRecipe.categories || [];
            const newCategories = Array.isArray(parsedCategories) ? parsedCategories : [];
            addedCategories = newCategories.filter((cat) => !existingCategories.includes(cat));
            removedCategories = existingCategories.filter((cat) => !newCategories.includes(cat));

            if (addedCategories.length > 0) {
                for (const categoryId of addedCategories) {
                    await categoryService.updateCategoryCount(categoryId, "INC", session);
                }
            }

            if (removedCategories.length > 0) {
                for (const categoryId of removedCategories) {
                    await categoryService.updateCategoryCount(categoryId, "DEC", session);
                }
            }
        }

        const normalizedVideoRecipe = (videoRecipe === undefined || videoRecipe.trim() === "") ? null : videoRecipe.trim();

        // Prepare the update object
        const updateData = {};
        if (name !== undefined) updateData.name = name;
        if (description !== undefined) updateData.description = description;
        if (videoRecipe !== undefined) updateData.videoRecipe = normalizedVideoRecipe;
        if (parsedCategories !== undefined) updateData.categories = parsedCategories;
        if (preperationTime !== undefined) updateData.preperationTime = preperationTime;
        if (calories !== undefined) updateData.calories = calories;
        if (order !== undefined) updateData.order = order;
        if (servings !== undefined) updateData.servings = servings;
        if (mealTime !== undefined) updateData.mealTime = parsedMealTime || [];
        if (isPublished !== undefined) updateData.isPublished = isPublished;
        if (isPopular !== undefined) updateData.isPopular = isPopular;
        if (isFeatured !== undefined) updateData.isFeatured = isFeatured;
        updateData.lastUpdatedBy = req.staff._id; // Always update lastUpdatedBy

        // Update the workout
        updatedRecipe = await recipeService.updateRecipe(recipeId, updateData, session);

        // Handle file upload if a file is provided
        if (file) {
            if (updatedRecipe.image) {
                folderName = `recipes/${updatedRecipe._id}`;
                const imageKeys = Object.values(updatedRecipe.image).map((variant) => variant.key);
                await fileUploaderService.deleteFromSpaces(imageKeys);
                await fileUploaderService.deleteFolderFromSpaces(folderName);
            }
            folderName = `recipes/${updatedRecipe._id}`;
            uploadedImages = await fileUploaderService.uploadToSpaces(file, "workout", updatedRecipe.name, folderName);
            updatedRecipe = await recipeService.updateRecipe({ _id: updatedRecipe._id }, { image: uploadedImages }, session);
        }
        else if(hasImage.toLowerCase() === "false"){
            if (updatedRecipe.image) {
                folderName = `recipes/${updatedRecipe._id}`;
                const imageKeys = Object.values(updatedRecipe.image).map((variant) => variant.key);
                await fileUploaderService.deleteFromSpaces(imageKeys);
                await fileUploaderService.deleteFolderFromSpaces(folderName);
            }
            updatedRecipe = await recipeService.updateRecipe({ _id: updatedRecipe._id }, { image: null }, session);
        }

        // Commit the transaction
        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({
            status: true,
            data: updatedRecipe,
            message: "Recipe updated successfully."
        });

    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        console.log("Error updating recipe:", error);

        // Rollback file upload if files were uploaded
        if (uploadedImages && folderName) {
            console.log("Rolling back file upload...");
            try {
                const imageKeys = Object.values(uploadedImages).map((variant) => variant.key);
                await fileUploaderService.deleteFromSpaces(imageKeys);
                await fileUploaderService.deleteFolderFromSpaces(folderName);
                console.log("Files deleted successfully.");
            } catch (rollbackError) {
                console.error("Failed to rollback file upload:", rollbackError);
            }
        }

        // Rollback count updates if the workout was updated
        if (existingRecipe) {
            console.log("Rolling back count updates...");
            if (addedCategories.length > 0) {
                for (const categoryId of addedCategories) {
                    await categoryService.updateCategoryCount(categoryId, "DEC");
                }
            }
            if (removedCategories.length > 0) {
                for (const categoryId of removedCategories) {
                    await categoryService.updateCategoryCount(categoryId, "INC");
                }
            }
        }

        res.status(500).json({
            status: false,
            message: error.message,
        });
    }
});

// Recipe Routes ends here


module.exports = {
    addRecipe,
    getAllRecipes,
    getOneRecipe,
    deleteRecipe,
    softDeleteRecipe,
    editRecipe
}