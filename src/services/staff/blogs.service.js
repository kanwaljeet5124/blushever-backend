const {Blogs, Categories} = require('../../models');
const buildQuery = require('../../utils/queryBuilder');

const createBlog = async (blog, session) => {
    const newBlog = new Blogs(blog);
    return await newBlog.save({ session });
};

const fetchAllBlogs = async (req) => {
    const { page, skip, limit, sort, filters, fields } = buildQuery(req);
    
    let query = Blogs.find({ ...filters, isPublished: true, isDeleted: false });
    if (fields) {
        query = query.select(fields);
    }

    const [data, total] = await Promise.all([
        query
            .skip(skip)
            .limit(limit)
            .sort(sort)
            .populate([
                {
                    path: 'category',
                    select: 'name _id',
                },
                {
                    path: 'topics',
                    select: 'name _id',
                },
                {
                    path: 'author',
                    select: 'name _id',
                }
            ])
            .lean(),
            Blogs.countDocuments({...filters, isPublished: true, isDeleted: false}), // Get total count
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

const fetchAllBlogsForAdmin = async (req) => {
    const { page, skip, limit, sort, filters } = buildQuery(req);
    
    const [data, total] = await Promise.all([
        Blogs.find({...filters, isDeleted: false})
            .skip(skip)
            .limit(limit)
            .sort(sort)
            .populate([
                {
                    path: 'category',
                    select: 'name _id',
                },
                {
                    path: 'topics',
                    select: 'name _id',
                },
                {
                    path: 'author',
                    select: 'name _id',
                }
            ])
            .lean(),
            Blogs.countDocuments(filters), // Get total count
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

const countRecordsByAuthor = async (filters) => {
    return await Blogs.countDocuments(filters)
}

const fetchSingleBlogForAdmin = async (catId) => {
    return await Blogs.findOne({_id: catId, isDeleted: false}).populate([
        {
            path: 'category',
            select: 'name _id'
        },
        {
            path: 'topics',
            select: 'name _id'
        },
        {
            path: 'author',
            select: 'name _id image bio',
        }
    ]).lean();
}

const fetchSingleBlog = async (catId) => {
    return await Blogs.findOne({_id: catId, isPublished: true, isDeleted: false}).populate([
        {
            path: 'category',
            select: 'name _id'
        },
        {
            path: 'topics',
            select: 'name _id'
        },
        {
            path: 'author',
            select: 'name _id image bio',
        }
    ]).lean();
}

const deleteOneBlog = async (catId) => {
    return await Blogs.deleteOne({_id: catId});
}

const getCategoriesByFilter = async (filter = {}) => {
    return Categories.find(filter);
};

const updateBlog = async (id, data, session) => {
    return await Blogs.findOneAndUpdate({_id: id}, data, {new: true, session});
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

const advancedNameSearchBlogs = async (req) => {
    const { page = 1, skip = 0, limit = 10, sort = { createdAt: -1 } } = buildQuery(req);
    const searchTerm = req.query.keyword?.trim();
    
    if (!searchTerm) {
        return fetchAllBlogs(req); // Fallback to regular fetch if no search term
    }

    // Phase 1: Strict match - titles that START with search term
    const startsWithFilter = {
        title: new RegExp(`^${escapeRegex(searchTerm)}`, 'i')
    };

    const [startsWithData, startsWithTotal] = await Promise.all([
        Blogs.find(startsWithFilter)
            .skip(skip)
            .limit(limit)
            .sort(sort)
            .populate([
                {
                    path: 'category',
                    select: 'name _id',
                },
                {
                    path: 'topics',
                    select: 'name _id',
                },
                {
                    path: 'author',
                    select: 'name _id',
                }
            ])
            .lean(),
        Blogs.countDocuments(startsWithFilter)
    ]);

    let data = startsWithData;
    let total = startsWithTotal;

    // Phase 2: If we need more results, find titles that CONTAIN the term
    if (data.length < limit) {
        const remainingLimit = limit - data.length;
        
        const containsFilter = {
            $and: [
                { title: new RegExp(escapeRegex(searchTerm), 'i') },
                { title: { $not: new RegExp(`^${escapeRegex(searchTerm)}`, 'i') } }
            ]
        };

        const [containsData, containsTotal] = await Promise.all([
            Blogs.find(containsFilter)
                .skip(0)
                .limit(remainingLimit)
                .sort(sort)
                .populate([
                    {
                        path: 'category',
                        select: 'name _id',
                    },
                    {
                        path: 'topics',
                        select: 'name _id',
                    },
                    {
                        path: 'author',
                        select: 'name _id',
                    }
                ])
                .lean(),
            Blogs.countDocuments(containsFilter)
        ]);

        data = [...data, ...containsData];
        total += containsTotal;
    }

    return {
        blogs: data,
    };
};

// Helper to escape special regex characters
function escapeRegex(string) {
    return string.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
}

module.exports = {
    createBlog,
    fetchAllBlogs,
    fetchAllBlogsForAdmin,
    fetchSingleBlog,
    fetchSingleBlogForAdmin,
    deleteOneBlog,
    getCategoriesByFilter,
    updateBlog,
    updateCategoryCount,
    advancedNameSearchBlogs,
    countRecordsByAuthor
}