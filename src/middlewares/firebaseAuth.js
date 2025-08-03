const admin = require('../config/firebase.config');
const httpStatus = require('http-status');
const { authService } = require('../services');

const firebaseAuth = (allowUserType = 'All') => async (req, res, next) => {
  const token = req.headers?.authorization?.split(' ')[1];

  // token not found
  if (!token) {
    return res.status(httpStatus.BAD_REQUEST).json({
      status: false,
      message: 'Please authenticate first!',
    });
  }

  try {
    const payload = await admin.auth().verifyIdToken(token, true);
  
    const user = await authService.getUserByFirebaseUId(payload.uid);

    if (!user) {
      if (['/register'].includes(req.path)) {
        req.newUser = payload;
        req.routeType = allowUserType;
      } else {
        return res.status(httpStatus.NOT_FOUND).json({
          status: false,
          message: "User doesn't exist. Please create account first.",
        });
      }
    } else {
      if (!user.isActive) {
        return res.status(httpStatus.FORBIDDEN).json({
          status: false,
          message: 'The account has been blocked.',
        });
      }
      if (user.isDeleted) {
        return res.status(httpStatus.GONE).json({
          status: false,
          message: "User doesn't exist anymore.",
        });
      }
      req.user = user;
    }
    next();
  } catch (err) {
    console.log('FirebaseAuthError:', err);

    if (err.code === 'auth/id-token-expired') {
      return res.status(httpStatus.UNAUTHORIZED).json({
        status: false,
        message: 'Session is expired',
      });
    }

    return res.status(httpStatus.UNAUTHORIZED).json({
      status: false,
      message: 'Failed to authenticate',
      error: err.message
    });
  }
};

module.exports = firebaseAuth;
