const {authService, userService} = require('../services');
const catchAsync = require('../utils/catchAsync');
const {fileUploaderService} = require('../microservices')
const {validateAndFormatDOB} =  require('../utils/dateHelpers');
const createNewUserObject = newUser => ({
  firebaseUid: newUser.uid,
  firebaseSignInProvider: newUser.firebase.sign_in_provider,
});

const loginUser = catchAsync(async (req, res) => {
  const user = req.user;

  res.status(200).json({
    status: true,
    data: user,
    message: 'User logged in successfully.',
  });
});

const registerUser = catchAsync(async (req, res) => {
  const existingUser = req.user;
  if (existingUser) {
    return res.status(401).send({ status: 401, data: existingUser, message: 'User already exists.' });
  }

  const provider = req.provider || req.newUser.firebase.sign_in_provider;
  const file = req.file;

  let userObj = {
    ...createNewUserObject(req.newUser),
    ...req.body,
  };

  try {
    if (req.body.dob) {
      userObj.dob = validateAndFormatDOB(req.body.dob);
    }
  } catch (error) {
    return res.status(400).json({
      status: false,
      message: error.message
    });
  }

  if (provider === 'google' || provider === 'google.com') {
    userObj = {
      ...userObj,
      name: req.newUser.name,
      email: req.newUser.email,
      providerProfilePic: req.newUser.picture,
    };
  }
  else if(provider === 'apple.com'){
    userObj = {
      ...userObj,
      email: req.newUser.email,
    };
  }
  else{
    userObj = {
      ...userObj,
      phone: req.newUser.phone_number,
    };
  }

  if(!userObj.name || userObj.name==""){
    return res.status(400).json({
      status: false,
      message: "Name should not be empty.",
    });
  }

  let createdUser = await authService.createUser(userObj);
  
  if (file) {
    const folderName = `users/${createdUser._id}/profile`;
    const uploadedImage = await fileUploaderService.uploadToSpaces(
      file,
      'users',
      createdUser.name || 'profile-pic',
      folderName
    );
    createdUser = await userService.updateUserById(createdUser._id, {
      profilePic: uploadedImage,
    });
  }

  res.status(201).json({
    status: true,
    data: createdUser,
    message: 'User registered successfully.',
  });
});

module.exports = {
  loginUser,
  registerUser,
};
