const {Trainers} = require('../../models');
const buildQuery = require('../../utils/queryBuilder');


const getOneTrainer = async (trainer) => {
    return Trainers.findOne({_id: trainer});
}

const getAllTrainers = async (req) => {
    const { page, skip, limit, sort, filters, fields } = buildQuery(req);
    let query = Trainers.find({...filters});

    if (fields) {
        query = query.select(fields);
    }

    const [data, total] = await Promise.all([
        query
            .skip(skip)
            .limit(limit)
            .sort(sort)
            .lean(),
            Trainers.countDocuments({...filters}),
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

module.exports = {
    getOneTrainer,
    getAllTrainers
};