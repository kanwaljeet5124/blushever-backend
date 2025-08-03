const catchAsync = require('../../utils/catchAsync');
const {authorService, blogService} = require('../../services');
const {fileUploaderService} = require('../../microservices')

const httpStatus = require('http-status');

const addAuthor = catchAsync(async (req, res) => {
    try {
        const { name, order, bio, instagramHandler } = req.body;
        const { _id: staffId } = req.staff;
        const imageFile = req.files['image']?.[0];
    
        console.log(req.body);
        const newTrainer = await authorService.createAuthor({
            name,
            bio,
            instagramHandler,
            order,
            addedBy: staffId,
            lastUpdatedBy: staffId,
        });
    
        const uploadPromises = [];
        if (imageFile) {
            const folderName = `authors/${newTrainer._id}`;
            uploadPromises.push(
                fileUploaderService.uploadToSpaces(imageFile, "author", newTrainer.name, folderName)
                    .then(uploadedImage => ({ image: uploadedImage }))
            );
        }
    
        const uploadResults = await Promise.all(uploadPromises);
    
        const uploadData = uploadResults.reduce((acc, result) => ({ ...acc, ...result }), {});

        const updatedTrainer = uploadResults.length > 0
            ? await authorService.updateAuthor({ _id: newTrainer._id }, uploadData)
            : newTrainer;
    
        res.status(httpStatus.OK).json({
            status: true,
            data: updatedTrainer,
            message: "Author added successfully.",
        });
    } catch (error) {
        console.log(error)
        res.status(500).json({
            status: false,
            message: error.message
        });
    }
})

const getAllAuthors = catchAsync(async (req, res) => {
    try{
        const {data} =  await authorService.getAllAuthors(req);
        res.status(200).send({
            status: true,
            data,
            message: "Authors fetched successfully."
        });
    }
    catch(e){
        res.status(httpStatus.INTERNAL_SERVER_ERROR).send({
            status: false,
            message: "Error while fetching the trainers."
        });
    }
});

const getOneAuthor = catchAsync(async (req, res) => {
    try{
        const authorId = req.params.authorId
        const author =  await authorService.getOneAuthor(authorId);
        res.status(200).send({
            status: true,
            data: author
        });
    }
    catch(e){
        res.status(200).send({
            status: false,
            message: "Error while fetching the author."
        });
    }
});

const deleteAuthor = catchAsync(async (req, res) => {
    try{
        const authorId = req.params.authorId;

        const author = await authorService.getOneAuthor(authorId);
        if (!author) {
            return res.status(404).json({
                status: false,
                message: "Author not found.",
            });
        }

        const usedCount = await blogService.countRecordsByAuthor({author: authorId});

        if(usedCount > 0){
            return res.status(httpStatus.CONFLICT).json({
                status: false,
                message: "Author cannot be deleted, as it is associate with some records",
            });
        }

        const deletePromises = [];

        if (author.image) {
            const imageFolderName = `authors/${authorId}`;
            const imageKeys = Object.values(author.image).map((variant) => variant.key);
            deletePromises.push(fileUploaderService.deleteFromSpaces(imageKeys));
            deletePromises.push(fileUploaderService.deleteFolderFromSpaces(imageFolderName));
        }
        await Promise.all(deletePromises);
        await authorService.deleteAuthor(authorId);

        res.status(200).json({
            status: true,
            message: "Author deleted successfully.",
        });
    }
    catch(e){
        console.log(e);
        res.status(400).send({
            status: false,
            message: "Error while deleting author."
        });
    }
});

const editAuthor = catchAsync(async (req, res) => {
    try {
        const { name, order, bio, instagramHandler, isActive, hasImage } = req.body;
        
        const authorId = req.params.id; 
        const imageFile = req.files['image']?.[0];
    
        const author = await authorService.getAuthorsByFilter({ _id: authorId });

        const deletePromises = [];
        if (hasImage && imageFile && hasImage.toLowerCase() === "true" && author.image ) {
            const imageFolderName = `authors/${authorId}`;
            const imageKeys = Object.values(author.image).map((variant) => variant.key);
            deletePromises.push(fileUploaderService.deleteFromSpaces(imageKeys));
            deletePromises.push(fileUploaderService.deleteFolderFromSpaces(imageFolderName));
        }
        else if(hasImage && hasImage.toLowerCase() === "false" && author.image){
            const imageFolderName = `authors/${authorId}`;
            const imageKeys = Object.values(author.image).map((variant) => variant.key);
            deletePromises.push(fileUploaderService.deleteFromSpaces(imageKeys));
            deletePromises.push(fileUploaderService.deleteFolderFromSpaces(imageFolderName));
        }

        await Promise.all(deletePromises);

        const uploadPromises = [];
        if (imageFile && hasImage.toLowerCase() === "true") {
            const folderName = `authors/${authorId}`;
            uploadPromises.push(
                fileUploaderService.uploadToSpaces(imageFile, "author", name, folderName)
                    .then(uploadedImage => ({ image: uploadedImage }))
            );
        }
    
        const uploadResults = await Promise.all(uploadPromises);
    
        const uploadData = uploadResults.reduce((acc, result) => ({ ...acc, ...result }), {});

        let updatedAuthor;
        if(uploadResults.length > 0){
            updatedAuthor = await authorService.updateAuthor({ _id: authorId }, {name, order, bio, instagramHandler, isActive, ...uploadData})
        }
        else{
            hasImage.toLowerCase() === "true"?
                await authorService.updateAuthor({ _id: authorId }, {name, order, bio, isActive, instagramHandler})
                : 
                await authorService.updateAuthor({ _id: authorId }, {name, order, bio, isActive, instagramHandler, image: null});
        }

        res.status(httpStatus.OK).json({
            status: true,
            data: updatedAuthor,
            message: "Author updated successfully.",
        });
    } catch (error) {
        console.log(error)
        res.status(500).json({
            status: false,
            message: error.message
        });
    }
});

module.exports = {
    addAuthor,
    getAllAuthors,
    getOneAuthor,
    deleteAuthor,
    editAuthor
}