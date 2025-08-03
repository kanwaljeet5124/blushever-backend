const { Authors } = require('../../models');
const buildQuery = require('../../utils/queryBuilder');

const createAuthor = async (author) => {
    const newAuthor = new Authors(author);
    return newAuthor.save();
}

const getAllAuthors = async (req) => {
    const { page, skip, limit, sort, filters, fields } = buildQuery(req);
    let query = Authors.find(filters).sort(sort)
    if (fields) {
        query = query.select(fields);
    }
    const data = await query.lean().exec();
    return {
        data
    };
}

const getOneAuthor = async (author) => {
    return Authors.findOne({_id: author}).populate([
        {
            path: 'addedBy',
            select: '_id name email', // Select only _id, name, and email
        },
        {
            path: 'lastUpdatedBy',
            select: '_id name email', // Select only _id, name, and email
        },
    ]);
}

const getAuthorsByFilter = async (filter = {}) => {
    return Authors.find(filter);
};

const deleteAuthor = async (authorId) => {
    return Authors.findOneAndDelete({_id: authorId});
}

const updateAuthor = async (authorId, data) => {
    return Authors.findOneAndUpdate(authorId, data, {new: true});
}

module.exports = {
    createAuthor,
    getAllAuthors,
    getOneAuthor,
    deleteAuthor,
    updateAuthor,
    getAuthorsByFilter
}