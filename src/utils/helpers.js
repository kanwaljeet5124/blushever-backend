const shouldFilterField = (filters, fields, fieldName) => {
    // Check if field exists in filters
    if (filters && filters[fieldName] !== undefined) {
        return true;
    }

    return false;
};

module.exports = { shouldFilterField };