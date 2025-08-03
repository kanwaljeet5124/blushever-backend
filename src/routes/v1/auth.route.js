const express = require('express');
const router = express.Router();
const firebaseAuth = require('../../middlewares/firebaseAuth');
// const authValidation = require('../../validations/auth.validation');

const {authController} = require('../../controllers');
const { fileUploaderService } = require('../../microservices');

router.post('/login', firebaseAuth('user'), authController.loginUser);

router.post(
  '/register',
  fileUploaderService.upload.single("profilePic"),
  firebaseAuth('user'),
  // validate(authValidation.register),
  authController.registerUser
);

// router.post("/generate-token/:uid",generateToken);

module.exports = router;
