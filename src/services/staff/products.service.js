const {Products} = require('../../models');
const buildQuery = require('../../utils/queryBuilder');

const fetchAllProducts = async (req) => {
    const { page, skip, limit, sort, filters } = buildQuery(req);
    
    const [data, total] = await Promise.all([
        Products.find({...filters, isDeleted: false})
            .skip(skip)
            .limit(limit)
            .sort(sort)
            .populate({
                path: 'categories',
                select: 'name _id',
            })
            .lean(),
        Products.countDocuments({...filters, isDeleted: false}), // Get total count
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

const getProductById = async (id, session = null) => {
    const query = Products.findOne({_id: id, isDeleted: false}).populate([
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
        },
    ]);

    if (session) {
        query.session(session);
    }

    return query;
}

const createProduct = async (product, session) => {
    const newProduct = new Products(product);
    return await newProduct.save({ session });
};

const deleteProduct = async (productId) => {
    return Products.deleteOne({_id: productId});
}

const updateProduct = async (productId, data, session = null) => {
    const query = Products.findOneAndUpdate({_id: productId}, data, {new: true});
    
    if (session) {
        query.session(session);
    }

    return query;
}

const advancedNameSearchProducts = async (req) => {
    const { page = 1, skip = 0, limit = 10, sort = { createdAt: -1 } } = buildQuery(req);
    const searchTerm = req.query.keyword?.trim(); // Get and trim search term
    
    if (!searchTerm) {
        return []; // Fallback to regular fetch if no search term
    }

    // Phase 1: Strict match - names that START with search term
    const startsWithFilter = {
        name: new RegExp(`^${escapeRegex(searchTerm)}`, 'i'),
        isDeleted: false,
        isPublished: true
    };

    const [startsWithData, startsWithTotal] = await Promise.all([
        Products.find(startsWithFilter)
            .skip(skip)
            .limit(limit)
            .sort(sort)
            .populate({
                path: 'categories',
                select: 'name _id',
            })
            .lean(),
        Products.countDocuments(startsWithFilter)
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
            Products.find({...containsFilter, isDeleted: false, isPublished: true})
                .skip(0)
                .limit(remainingLimit)
                .sort(sort)
                .populate({
                    path: 'categories',
                    select: 'name _id',
                })
                .lean(),
            Products.countDocuments(containsFilter)
        ]);

        data = [...data, ...containsData];
    }

    return {
        products: data
    };
};

// Helper to escape special regex characters
function escapeRegex(string) {
    return string.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
}

module.exports = {
    fetchAllProducts,
    getProductById, 
    createProduct,
    deleteProduct,
    updateProduct,
    advancedNameSearchProducts
}