const {Recipes} = require('../../models');
const buildQuery = require('../../utils/queryBuilder');

// This function serves the public users with specific fields and without pagination
const fetchAllRecipesForPopularCategories = async (categories, req) => {
    const { sort, filters, fields } = buildQuery(req);
    filters.categories = { $in: categories.map((item, ind) => item._id)};
    const workoutsQuery = Recipes.find({...filters, isPublished: true, isDeleted: false}).sort(sort).populate({
        path: 'categories',
        select: 'name',
    });
    if (fields) {
        workoutsQuery.select(fields);
    }
    const data = await workoutsQuery.lean().exec();
    
    const groupedCategories = [];
    categories.forEach(categoryItem => {
        const workoutsForCategory = data.filter(workout =>
            workout.categories.some(cat => cat._id.toString() === categoryItem._id.toString())
        );
        if (workoutsForCategory.length > 0) {
            groupedCategories.push({
                category: categoryItem.name,
                recipes: workoutsForCategory
            });
        }
    });

    return {
        data: groupedCategories
    };
};

const fetchAllRecipesWithoutPagination = async (req) => {
    const { sort, filters, fields } = buildQuery(req);
    
    const recipeQuery = Recipes.find({...filters, isPublished: true, isDeleted: false}).sort(sort).populate({
        path: 'categories',
        select: 'name',
    });
    if (fields) {
        recipeQuery.select(fields);
    }
    const data = await recipeQuery.lean().exec();
    
    return {
        data
    };
}

const fetchAllRecipesWithPagination = async (req) => {
    const { page, skip, limit, sort, filters, fields } = buildQuery(req);

    if (filters.intensity) {
        filters.intensity = filters.intensity.toLowerCase();
    }

    let query = Recipes.find({ ...filters, isPublished: true, isDeleted: false });

    if (fields) {
        query = query.select(fields);
    }

    const [data, total] = await Promise.all([
        query
            .skip(skip)
            .limit(limit)
            .sort(sort)
            .populate({
                path: 'categories',
                select: 'name _id',
            })
            .lean(),
            Recipes.countDocuments({ ...filters, isPublished: true, isDeleted: false }),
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
}

const getRecipeById = async (id) => {
    return Recipes.findOne({_id: id, isDeleted: false, isPublished: true}).populate([
        {
            path: 'categories',
            select: '_id name',
        }
    ]);
}


module.exports = {
    fetchAllRecipesWithPagination,
    fetchAllRecipesWithoutPagination,
    fetchAllRecipesForPopularCategories,
    getRecipeById
}