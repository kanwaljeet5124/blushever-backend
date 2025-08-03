const {Recipes} = require('../../models');
const buildQuery = require('../../utils/queryBuilder');

const fetchAllRecipes = async (req) => {
    const { page, skip, limit, sort, filters } = buildQuery(req);
    
    const [data, total] = await Promise.all([
        Recipes.find({...filters, isDeleted: false})
            .skip(skip)
            .limit(limit)
            .sort(sort)
            .populate({
                path: 'categories',
                select: 'name _id',
            })
            .lean(),
        Recipes.countDocuments(filters), // Get total count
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
    return Recipes.findOne({_id: id, isDeleted: false}).populate([
        {
            path: 'createdBy',
            select: '_id name email',
        },
        {
            path: 'lastUpdatedBy',
            select: '_id name email',
        },
        {
            path: 'categories',
            select: '_id name',
        }
    ]);
}

const createRecipe = async (recipe, session) => {
    const newRecipe = new Recipes(recipe);
    return await newRecipe.save({ session });
};

const deleteRecipe = async (recipeId) => {
    return Recipes.deleteOne({_id: recipeId});
}

const updateRecipe = async (recipeId, data, session) => {
    return Recipes.findOneAndUpdate({_id: recipeId}, data, {new: true, session});
}

const advancedNameSearchRecipes = async (req) => {
    const { page = 1, skip = 0, limit = 10, sort = { createdAt: -1 } } = buildQuery(req);
    const searchTerm = req.query.keyword?.trim();
    
    if (!searchTerm) {
        return fetchAllRecipes(req); // Fallback to regular fetch if no search term
    }

    // Phase 1: Strict match - names that START with search term
    const startsWithFilter = {
        name: new RegExp(`^${escapeRegex(searchTerm)}`, 'i')
    };

    const [startsWithData, startsWithTotal] = await Promise.all([
        Recipes.find(startsWithFilter)
            .skip(skip)
            .limit(limit)
            .sort(sort)
            .populate({
                path: 'categories',
                select: 'name _id',
            })
            .lean(),
        Recipes.countDocuments(startsWithFilter)
    ]);

    let data = startsWithData;
    let total = startsWithTotal;

    // Phase 2: If we need more results, find names that CONTAIN the term
    if (data.length < limit) {
        const remainingLimit = limit - data.length;
        
        const containsFilter = {
            $and: [
                { name: new RegExp(escapeRegex(searchTerm), 'i') },
                { name: { $not: new RegExp(`^${escapeRegex(searchTerm)}`, 'i') } }
            ]
        };

        const [containsData, containsTotal] = await Promise.all([
            Recipes.find(containsFilter)
                .skip(0)
                .limit(remainingLimit)
                .sort(sort)
                .populate({
                    path: 'categories',
                    select: 'name _id',
                })
                .lean(),
            Recipes.countDocuments(containsFilter)
        ]);

        data = [...data, ...containsData];
    }

    return {
        recipes: data
    };
};

// Helper to escape special regex characters
function escapeRegex(string) {
    return string.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
}

module.exports = {
    fetchAllRecipes,
    getRecipeById, 
    createRecipe,
    deleteRecipe,
    updateRecipe,
    advancedNameSearchRecipes
}