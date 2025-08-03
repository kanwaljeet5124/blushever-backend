const { UserLog } = require('../models');
const _ = require('lodash');

const shouldSkipLogging = (path) => {
  // More comprehensive admin route detection
  const adminPatterns = [
    /^\/v1\/admin/,       // /v1/admin routes
    /^\/admin/,           // /admin routes (without v1)
    /^\/v1\/staff/,       // Staff routes
    /healthcheck/,        // Health checks
    /metrics/,            // Metrics endpoints
    /^\/docs/,            // Documentation
    /\.(ico|css|js|png)$/ // Static files
  ];

  return adminPatterns.some(pattern => pattern.test(path));
};

const sanitizeData = (data) => {
  if (!data) return null;
  const sensitiveFields = ['password', 'token', 'accessToken', 'refreshToken', "fcmToken"];
  return _.omit(data, sensitiveFields);
};

const logUserRequest = async (req, res, next) => {
  if (shouldSkipLogging(req.path)) {
    return next();
  }

  const startTime = Date.now();
  const originalSend = res.send;
  const originalJson = res.json;

  // Capture response data
  res.send = function (body) {
    res.locals.responseBody = body;
    originalSend.call(this, body);
  };

  res.json = function (body) {
    res.locals.responseBody = body;
    originalJson.call(this, body);
  };

  res.on('finish', async () => {
    try {
      const duration = Date.now() - startTime;

      const logData = {
        method: req.method,
        endpoint: req.originalUrl,
        ipAddress: req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        userId: req.user?._id || null,
        responseTime: duration,
        requestBody: sanitizeData(req.body),
        queryParams: sanitizeData(req.query)
      };
      await UserLog.create(logData);      
    } catch (error) {
      console.error('Request logging failed:', error.message);
    }
  });

  next();
};

module.exports = logUserRequest;