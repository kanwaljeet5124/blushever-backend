const {Topics} = require('../../models');
const buildQuery = require('../../utils/queryBuilder');

const createTopic = async (payload) => {
    const newTarget = new Topics(payload);
    return newTarget.save();
}

const getAllTopics = async (req) => {
    const { page, skip, limit, sort, filters, fields } = buildQuery(req);
    let query = Topics.find(filters).sort(sort).populate({
        path: 'category',
        select: 'name _id',
    });
    if (fields) {
        query = query.select(fields);
    }
    const data = await query.lean().exec();
    return {
        data
    };
}

const getOneTopic = async (catId) => {
    return await Topics.findOne({_id: catId});
}

const deleteOneTopic = async (catId) => {
    return await Topics.deleteOne({_id: catId});
}

const updateTopic = async (id, data) => {
    return await Topics.findOneAndUpdate(id, data, {new: true});
}

const getTopicsByFilter = async (filters) => {
    return await Topics.find(filters);
}
module.exports = {
    createTopic,
    getAllTopics,
    getOneTopic,
    deleteOneTopic,
    updateTopic,
    getTopicsByFilter
}