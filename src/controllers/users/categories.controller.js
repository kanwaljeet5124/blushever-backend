const catchAsync = require('../../utils/catchAsync');
const {userCategories} = require('../../services');
const httpStatus = require('http-status');

const getAllCategories = catchAsync(async (req, res) => {
    try{
        const workoutQuery = {
            sort: '-order',
            fields: "_id,name,image,hasNew"
        };
        const {data} = await userCategories.fetchAllCategories({query: {...req.query, ...workoutQuery}});
        res.status(200).send({
            status: true,
            data
        });
    }
    catch(e){
        console.log(e);
        res.status(500).send({
            status: false,
            message: "Error while fetching the workouts."
        }); 
    }
});


module.exports = {
    getAllCategories,
}