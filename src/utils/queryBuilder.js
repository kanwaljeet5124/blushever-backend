const buildQuery = (req) => {
    const { page = 1, limit = 10, fields, sort, ...filters } = req.query;
    
    const skip = (page - 1) * limit;
    let sortOptions = sort ? sort.split(',').join(' ') : '-createdAt';
    if (!sortOptions.includes('_id')) {
        sortOptions += ' _id';
    }
    
    const convertBooleanValue = (value) => {
        if (value === 'true') return true;
        if (value === 'false') return false;
        return value;
    };
    
    // Advanced filtering (e.g., gte, lte, gt, lt, eq, ne, multiple values)
    const queryFilters = {};
    for (const [key, value] of Object.entries(filters)) {
        if (value.includes(':')) {
            // Handle operator-based queries (count=gt:10, price=lte:200)
            const [operator, val] = value.split(':');
            switch (operator) {
                case 'gt':
                    queryFilters[key] = { $gt: parseFloat(val) };
                    break;
                case 'gte':
                    queryFilters[key] = { $gte: parseFloat(val) };
                    break;
                case 'lt':
                    queryFilters[key] = { $lt: parseFloat(val) };
                    break;
                case 'lte':
                    queryFilters[key] = { $lte: parseFloat(val) };
                    break;
                case 'eq':
                    queryFilters[key] = { $eq: convertBooleanValue(val) };
                    break;
                case 'ne':
                    queryFilters[key] = { $ne: convertBooleanValue(val) };
                    break;
                case 'null':
                    if (val === 'true') {
                        queryFilters[key] = {
                            $in: [null, ""]
                        };
                    } else if (val === 'false') {
                        queryFilters[key] = {
                            $nin: [null, ""]
                        };
                    } else {
                        throw new Error(`Invalid null value: ${val}. Use 'true' or 'false'`);
                    }
                    break;
                case 'contains':
                    queryFilters[key] = { $regex: val, $options: 'i' };
                    break;
                default:
                    throw new Error(`Invalid operator: ${operator}`);
            }
        } else if (value.includes('|')) {
            // Handle multiple values (e.g., trainer=John|Doe)
            const values = value.split('|');
            queryFilters[key] = { $in: values.map(val => convertBooleanValue(val)) };
        } else if (value.includes(',')) {
            // Handle range queries (e.g., price=100,200)
            const [gte, lte] = value.split(',');
            queryFilters[key] = { $gte: parseFloat(gte), $lte: parseFloat(lte) };
        } else {
            // Handle exact matches
            queryFilters[key] = convertBooleanValue(value);
        }
    }
    
    // Field selection (projection)
    let fieldSelection = {};
    if (fields) {
        // Split fields by comma and create a projection object
        fieldSelection = fields.split(',').reduce((acc, field) => {
            acc[field] = 1; // Include the field
            return acc;
        }, {});
    }
    
    return {
        skip,
        limit: parseInt(limit),
        page: parseInt(page),
        sort: sortOptions,
        filters: queryFilters,
        fields: fieldSelection
    };
};

module.exports = buildQuery;