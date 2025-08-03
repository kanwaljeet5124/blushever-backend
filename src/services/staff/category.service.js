const {Categories} = require('../../models');
const buildQuery = require('../../utils/queryBuilder');

const createCategory = async (target) => {
    const newTarget = new Categories(target);
    return newTarget.save();
}

const getAllCategories = async (req) => {
    const { page, skip, limit, sort, filters, fields } = buildQuery(req);
    let query = Categories.find(filters).sort(sort)
    if (fields) {
        query = query.select(fields);
    }
    const data = await query.lean().exec();
    return {
        data
    };
}

const getSingleCategory = async (catId) => {
    return await Categories.findOne({_id: catId});
}

const deleteOneCategory = async (catId) => {
    return await Categories.deleteOne({_id: catId});
}

const getCategoriesByFilter = async (filter = {}) => {
    return Categories.find(filter);
};

const updateCategory = async (id, data) => {
    return await Categories.findOneAndUpdate(id, data, {new: true});
}

const updateCategoryCount = async (id, option, session) => {
    try {
        let incrementValue = 0;
        if (option === "INC") {
            incrementValue = 1;
        } else if (option === "DEC") {
            incrementValue = -1;
        } else {
            throw new Error("Invalid option. Use 'Inc' or 'Dec'.");
        }

        const updatedCategory = await Categories.findOneAndUpdate(
            { _id: id },
            { $inc: { count: incrementValue } },
            { new: true, session }
        );

        if (!updatedCategory) {
            throw new Error("Category not found");
        }

        return true;
    } catch (e) {
        console.error("Error updating category count:", e);
        return false;
    }
};

module.exports = {
    getAllCategories,
    getSingleCategory,
    createCategory,
    deleteOneCategory,
    getCategoriesByFilter,
    updateCategory,
    updateCategoryCount
}