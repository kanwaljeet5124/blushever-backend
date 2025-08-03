const {Favorite, Workouts, Recipes, Blogs} = require('../../models');
const catchAsync = require('../../utils/catchAsync');
const buildQuery = require('../../utils/queryBuilder');

const getOneFavoriteRecord = async (filters) => {
    return Favorite.findOne(filters);
}

const deleteOneFavoriteRecord = async (existingFavorite, session) => {
    return Favorite.deleteOne({_id: existingFavorite}).session(session);
}

const updateWorkoutFavoriteCount = async (id, option, session) => {
    try {
        let incrementValue = 0;
        if (option === "INC") {
            incrementValue = 1;
        } else if (option === "DEC") {
            incrementValue = -1;
        } else {
            throw new Error("Invalid option. Use 'Inc' or 'Dec'.");
        }

        const updatedCategory = await Workouts.findOneAndUpdate(
            { _id: id },
            { $inc: { countFavorite: incrementValue } },
            { new: true, session }
        );

        if (!updatedCategory) {
            throw new Error("Workout not found");
        }

        return true;
    } catch (e) {
        console.error("Error updating workout count:", e);
        return false;
    }
};

const getFavoritesByItemType = async (req) => {
    const { page, skip, limit, sort, filters, fields } = buildQuery(req);
    const selectFieldsByType = {
        Workouts: {
            path: 'item',
            select: 'name _id duration image categories',
            populate: {
                path: 'categories',
                select: 'name _id'
            }
        },
        Recipes: {
            path: 'item',
            select: 'name _id preperationTime image mealTime categories',
            populate: {
                path: 'categories',
                select: 'name _id'
            }
        },
        Blogs: {
            path: 'item',
            select: 'title _id image category',
            populate: {
                path: 'category',
                select: 'name _id'
            }
        }
    };
    // return await Favorite.find({ user: userId, itemType });

    if(!filters || !filters.itemType){
        filters = {...filters, itemType: "Workouts"}
    }
    let query = Favorite.find({ ...filters, user: req.user.id });
    const [data, total] = await Promise.all([
        query
            .sort(sort)
            .populate(selectFieldsByType[filters.itemType])
            .skip(skip)
            .limit(limit)
            .lean(),
        Favorite.countDocuments(filters),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
        data,
        pagination: {
            page,
            limit,
            total,
            totalPages,
            sent: data.length
        },
    };
};

const getAllFavorites = async (userId) => {
    return await Favorite.find({ user: userId }).select('item itemType');
}

const updateRecipeFavoriteCount = async (id, option, session) => {
    try {
        let incrementValue = 0;
        if (option === "INC") {
            incrementValue = 1;
        } else if (option === "DEC") {
            incrementValue = -1;
        } else {
            throw new Error("Invalid option. Use 'Inc' or 'Dec'.");
        }

        const updatedCategory = await Recipes.findOneAndUpdate(
            { _id: id },
            { $inc: { countFavorite: incrementValue } },
            { new: true, session }
        );

        if (!updatedCategory) {
            throw new Error("Recipe not found");
        }

        return true;
    } catch (e) {
        console.error("Error updating recipe count:", e);
        return false;
    }
};

const updateBlogFavoriteCount = async (id, option, session) => {
    try {
        let incrementValue = 0;
        if (option === "INC") {
            incrementValue = 1;
        } else if (option === "DEC") {
            incrementValue = -1;
        } else {
            throw new Error("Invalid option. Use 'Inc' or 'Dec'.");
        }

        const updatedCategory = await Blogs.findOneAndUpdate(
            { _id: id },
            { $inc: { countFavorite: incrementValue } },
            { new: true, session }
        );

        if (!updatedCategory) {
            throw new Error("Blog not found");
        }

        return true;
    } catch (e) {
        console.error("Error updating recipe count:", e);
        return false;
    }
};

module.exports = {
    getOneFavoriteRecord,
    deleteOneFavoriteRecord,
    getFavoritesByItemType,
    getAllFavorites,
    updateWorkoutFavoriteCount,
    updateRecipeFavoriteCount,
    updateBlogFavoriteCount
}