const express = require('express');
const {globalController} = require('../../../controllers');

const router = express.Router();

router.get(
    "/search",
    globalController.globalSearch
);

module.exports = router;