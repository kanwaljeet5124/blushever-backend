const {Categories} = require('../../models');
const buildQuery = require('../../utils/queryBuilder');

const fetchAllCategories = async (req) => {
    const { sort, filters, fields } = buildQuery(req);
    
    const workoutsQuery = Categories.find({...filters, isActive: true}).sort(sort);
    if (fields) {
        workoutsQuery.select(fields);
    }
    const data = await workoutsQuery.lean().exec();
    
    return {
        data
    };
}




module.exports = {
    fetchAllCategories,
}