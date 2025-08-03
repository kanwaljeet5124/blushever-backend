const express = require('express');

// const validate = require('../../../middlewares/validate');
const {adminAuth} = require('../../../middlewares/adminAuth');
// const {authValidation} = require('../../validations');

const { userReportController } = require('../../../controllers');

const router = express.Router();

// Register User 
router.get(
  '/getUserChart',
  adminAuth,
  userReportController.getUserRegistrationChart
);
router.get(
  '/getMatrices',
  adminAuth,
  userReportController.getMatrices
);
module.exports = router;
