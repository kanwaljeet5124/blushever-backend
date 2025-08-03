const catchAsync = require('../utils/catchAsync');

const loginUser = catchAsync(async (req, res) => {
    const user = req.user.__t === 'Student' ? await userService.getStudent(req.user._id) : req.user;
    res.status(200).send({data: req.user});
});