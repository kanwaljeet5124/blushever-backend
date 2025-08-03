const catchAsync = require('../../utils/catchAsync');
const {topicService} = require('../../services');
const httpStatus = require('http-status');

const addTopic = catchAsync(async (req, res) => {
    try {
        const { name, category } = req.body;
        const newCategory = await topicService.createTopic({
            name,
            category
        });

        return res.status(200).json({
            status: true,
            data: newCategory,
            message: "Topic added successfully.",
        });
    } catch (error) {
      console.log(error);
      res.status(500).json({
        status: false,
        message: error.message,
      });
    }
});

const getAllTopics = catchAsync(async (req, res) => {
    try{
        const {data} =  await topicService.getAllTopics(req);
        res.status(200).send({
            status: true,
            data,
            message: "Topics fetched successfully."
        });
    }
    catch(e){
        console.log(e)
        res.status(httpStatus.INTERNAL_SERVER_ERROR).send({
            status: false,
            message: "Error while fetching the topics."
        });
    }
});

const getOneTopic = catchAsync(async (req, res) => {
    try{
        const categoryId = req.params.topicId;
        const data =  await topicService.getOneTopic(categoryId);
        res.status(200).send({
            status: true,
            data,
            message: "Topic fetched successfully."
        });
    }
    catch(e){
        console.log(e)
        res.status(httpStatus.INTERNAL_SERVER_ERROR).send({
            status: false,
            message: "Error while fetching the topic."
        });
    }
});

const deleteTopic = catchAsync(async (req, res) => {
    try {
        const categoryId = req.params.topicId;
        const category = await topicService.getOneTopic(categoryId);
        if (!category) {
            return res.status(404).json({
                status: false,
                message: "Topic not found.",
            });
        }
    
        // Topic should not be delete if it is used in any of the blog record: We will add that later on.

        // if(category.count > 0){
        //     return res.status(httpStatus.CONFLICT).json({
        //         status: false,
        //         message: "Topic cannot be deleted, as it is associate with one or more records",
        //     });
        // }

        const deletedRecord = await topicService.deleteOneTopic(categoryId);
    
        res.status(200).json({
            status: true,
            message: "Topic deleted successfully.",
        });
    } catch (e) {
      console.log(e);
      res.status(400).json({
        status: false,
        message: "Error while deleting topic.",
      });
    }
});

const updateTopic = catchAsync(async (req, res) => {
    try{
        const { name, order, category, isActive, isPopular, isFeatured } = req.body;
        const categoryId = req.params.topicId;

        const updatedCategory = await topicService.updateTopic({_id: categoryId}, {
            name, order, category, isActive, isPopular, isFeatured
        });

        if(!updatedCategory){
            return res.status(404).json({
                status: false,
                message: "Topic not found.",
            });
        }
    
        return res.status(httpStatus.OK).json({
            status: true,
            message: "Topic Updated successfully.",
        });

    }catch(e){
        console.log(e);
        res.status(400).json({
            status: false,
            message: "Error while updating topic.",
        });
    }
});

module.exports = {
    addTopic,
    getAllTopics,
    getOneTopic,
    deleteTopic,
    updateTopic
}