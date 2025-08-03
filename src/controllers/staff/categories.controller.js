const catchAsync = require('../../utils/catchAsync');
const {categoryService} = require('../../services');
const {fileUploaderService} = require('../../microservices')
const httpStatus = require('http-status');

const addCategory = catchAsync(async (req, res) => {
    try {
        const { name, order, module } = req.body;
        const file = req.file;
        const newCategory = await categoryService.createCategory({
            name,
            order,
            module
        });

        if(file){
            const folderName = `categories/${module}/${newCategory._id}`;
            const uploadedImages  = await fileUploaderService.uploadToSpaces(file, "category", newCategory.name, folderName);
            const updatedCategory = await categoryService.updateCategory({_id: newCategory._id}, {
                image: uploadedImages,
            });
            
            return res.status(200).json({
                status: true,
                data: updatedCategory,
                message: "Category added successfully.",
            });
        }
        
        return res.status(200).json({
            status: true,
            data: newCategory,
            message: "Category added successfully.",
        });
    } catch (error) {
      console.log(error);
      res.status(500).json({
        status: false,
        message: error.message,
      });
    }
});

const getAllCategories = catchAsync(async (req, res) => {
    try{
        const {data} =  await categoryService.getAllCategories(req);
        res.status(200).send({
            status: true,
            data,
            message: "Categories fetched successfully."
        });
    }
    catch(e){
        console.log(e)
        res.status(httpStatus.INTERNAL_SERVER_ERROR).send({
            status: false,
            message: "Error while fetching the categories."
        });
    }
});

const getOneCategory = catchAsync(async (req, res) => {
    try{
        const categoryId = req.params.categoryId;
        const data =  await categoryService.getSingleCategory(categoryId);
        res.status(200).send({
            status: true,
            data,
            message: "Category fetched successfully."
        });
    }
    catch(e){
        console.log(e)
        res.status(httpStatus.INTERNAL_SERVER_ERROR).send({
            status: false,
            message: "Error while fetching the category."
        });
    }
});

const deleteCategory = catchAsync(async (req, res) => {
    try {
        const categoryId = req.params.categoryId;
        const category = await categoryService.getSingleCategory(categoryId);
        if (!category) {
            return res.status(404).json({
                status: false,
                message: "Category not found.",
            });
        }
        
        const module = category.module;
        if(category.count > 0){
            return res.status(httpStatus.CONFLICT).json({
                status: false,
                message: "Category cannot be deleted, as it is associate with some records",
            });
        }

        if (category.image) {
            const folderName = `categories/${module}/${categoryId}`;
            const imageKeys = Object.values(category.image).map((variant) => variant.key);
            await fileUploaderService.deleteFromSpaces(imageKeys);
            await fileUploaderService.deleteFolderFromSpaces(folderName);
        }

        const deletedRecord = await categoryService.deleteOneCategory(categoryId);
    
        res.status(200).json({
            status: true,
            message: "Category deleted successfully.",
        });
    } catch (e) {
      console.log(e);
      res.status(400).json({
        status: false,
        message: "Error while deleting category.",
      });
    }
});

const updateCategory = catchAsync(async (req, res) => {
    try{
        const { name, order, hasNew, isActive, isPopular, isFeatured } = req.body;
        const categoryId = req.params.id;
        const file = req.file;

        const updatedCategory = await categoryService.updateCategory({_id: categoryId}, {
            name, order, hasNew, isActive, isPopular, isFeatured
        });

        if(!updatedCategory){
            return res.status(404).json({
                status: false,
                message: "Category not found.",
            });
        }
        const module = updatedCategory.module;
        if(file){
            const folderName = `categories/${module}/${categoryId}`;
            if (updatedCategory.image) {
                const imageKeys = Object.values(updatedCategory.image).map((variant) => variant.key);
                await fileUploaderService.deleteFromSpaces(imageKeys);
                await fileUploaderService.deleteFolderFromSpaces(folderName);
            }
            const uploadedImages  = await fileUploaderService.uploadToSpaces(file, "category", updatedCategory.name, folderName);
            const updatedCategoryWithNewImage = await categoryService.updateCategory({_id: updatedCategory._id}, {
                image: uploadedImages,
            });
        }
        return res.status(httpStatus.OK).json({
            status: true,
            message: "Category Updated successfully.",
        });
    }catch(e){
        console.log(e);
        res.status(400).json({
            status: false,
            message: "Error while updating category.",
        });
    }
});

module.exports = {
    addCategory,
    getAllCategories,
    deleteCategory,
    updateCategory,
    getOneCategory
}