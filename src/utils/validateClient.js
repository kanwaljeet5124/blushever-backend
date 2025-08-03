const config = require('../config/config');
const validApiKeys = config.ALLOWED_API_KEYS ? config.ALLOWED_API_KEYS.split(',') : [];

const validateClient = (req, res, next) => {
    const apiKey = req.get('x-api-key');
    const origin = req.get('origin'); // Will be present in browser requests

    if (origin) {
        return next();
    }

    if (!apiKey || !validApiKeys.includes(apiKey)) {
        return res.status(403).json({
            status: false,
            message: 'Access Denied. You are not allowed to access the API.'
        });
    }

    next();
};

module.exports = { validateClient };
