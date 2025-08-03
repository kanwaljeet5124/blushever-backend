const {Workouts} = require('../../models');
const { shouldFilterField } = require('../../utils/helpers');
const buildQuery = require('../../utils/queryBuilder');

// This function serves the public users with specific fields and without pagination
const fetchAllWorkoutsForPopularCategories = async (categories, req) => {
    const { sort, filters, fields } = buildQuery(req);
    filters.categories = { $in: categories.map((item, ind) => item._id)};
    const workoutsQuery = Workouts.find({...filters, isDeleted: false}).sort(sort).populate({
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
                workouts: workoutsForCategory
            });
        }
    });

    return {
        data: groupedCategories
    };
};

const fetchAllWorkoutsWithoutPagination = async (req) => {
    const { sort, filters, fields } = buildQuery(req);
    

    const workoutsQuery = Workouts.find({...filters, isDeleted: false}).sort(sort).populate({
        path: 'categories',
        select: 'name',
    });
    if (fields) {
        workoutsQuery.select(fields);
    }
    const data = await workoutsQuery.lean().exec();
    return {
        data
    };
}

const fetchAllWorkoutsWithPagination = async (req) => {
    const { page, skip, limit, sort, filters, fields } = buildQuery(req);

    let query = Workouts.find({ ...filters, isPublished: true, isDeleted: false });

    if (fields) {
        query = query.select(fields);
    }

    const [data, total] = await Promise.all([
        query
            .sort(sort)
            .populate([
                { path: 'categories', select: 'name _id' },
                { path: 'trainer', select: 'name _id' },
                { path: 'equipments', select: 'equipment _id' },
                { path: 'targets', select: 'title _id' }
            ])
            .skip(skip)
            .limit(limit)
            .lean(),
        Workouts.countDocuments({ ...filters, isPublished: true, isDeleted: false }),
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

const getWorkoutById = async (id) => {
    return Workouts.findOne({_id: id, isPublished: true, isDeleted: false}).populate([
        {
            path: 'trainer',
            select: '_id name image',
        },
        {
            path: 'categories',
            select: '_id name',
        },
        {
            path: 'equipments',
            select: '_id equipment',
        },
        {
            path: 'targets',
            select: '_id title',
        },
    ]);
}

module.exports = {
    fetchAllWorkoutsWithPagination,
    fetchAllWorkoutsWithoutPagination,
    fetchAllWorkoutsForPopularCategories,
    getWorkoutById
}