const catchAsync = require('../../utils/catchAsync');
const {trainerService} = require('../../services');
const {fileUploaderService} = require('../../microservices')

const httpStatus = require('http-status');

const addTrainer = catchAsync(async (req, res) => {
    try {
        const { name, order, description, instagramHandler } = req.body;
        const { _id: staffId } = req.staff;
        const imageFile = req.files['image']?.[0];
        const bannerImageFile = req.files['bannerImage']?.[0];
    
        const newTrainer = await trainerService.createTrainer({
            name,
            description,
            instagramHandler,
            order,
            addedBy: staffId,
            lastUpdatedBy: staffId,
        });
    
        console.log(newTrainer)
        const uploadPromises = [];
        if (imageFile) {
            const folderName = `trainers/${newTrainer._id}`;
            uploadPromises.push(
                fileUploaderService.uploadToSpaces(imageFile, "trainer_profile", newTrainer.name, folderName)
                    .then(uploadedImage => ({ image: uploadedImage }))
            );
        }
        if (bannerImageFile) {
            const bannerFolderName = `trainers/${newTrainer._id}/banners`;
            uploadPromises.push(
                fileUploaderService.uploadToSpaces(bannerImageFile, "trainer_banner", newTrainer.name, bannerFolderName)
                    .then(uploadedBanner => ({ bannerImage: uploadedBanner }))
            );
        }
    
        const uploadResults = await Promise.all(uploadPromises);
    
        const uploadData = uploadResults.reduce((acc, result) => ({ ...acc, ...result }), {});

        const updatedTrainer = uploadResults.length > 0
            ? await trainerService.updateTrainer({ _id: newTrainer._id }, uploadData)
            : newTrainer;
    
        res.status(httpStatus.OK).json({
            status: true,
            data: updatedTrainer,
            message: "Trainer added successfully.",
        });
    } catch (error) {
        console.log(error)
        res.status(500).json({
            status: false,
            message: error.message
        });
    }
})

const getAllTrainers = catchAsync(async (req, res) => {
    try{
        const {data} =  await trainerService.getAllTrainers(req);
        res.status(200).send({
            status: true,
            data,
            message: "Trainers fetched successfully."
        });
    }
    catch(e){
        res.status(httpStatus.INTERNAL_SERVER_ERROR).send({
            status: false,
            message: "Error while fetching the trainers."
        });
    }
});

const getOneTrainer = catchAsync(async (req, res) => {
    try{
        const trainerId = req.params.trainerId
        const trainer =  await trainerService.getOneTrainer(trainerId);
        res.status(200).send({
            status: true,
            data: trainer
        });
    }
    catch(e){
        res.status(200).send({
            status: false,
            message: "Error while fetching the trainer."
        });
    }
});

const deleteTrainer = catchAsync(async (req, res) => {
    try{
        const trainerId = req.params.trainerId;

        const trainer = await trainerService.getOneTrainer(trainerId);
        if (!trainer) {
            return res.status(404).json({
                status: false,
                message: "Trainer not found.",
            });
        }
        if(trainer.count > 0){
            return res.status(httpStatus.CONFLICT).json({
                status: false,
                message: "Trainer cannot be deleted, as it is associate with some records",
            });
        }

        const deletePromises = [];

        if (trainer.bannerImage) {
            const bannerFolderName = `trainers/${trainerId}/banners`;
            const bannerKeys = Object.values(trainer.bannerImage).map((variant) => variant.key);
            deletePromises.push(fileUploaderService.deleteFromSpaces(bannerKeys));
            deletePromises.push(fileUploaderService.deleteFolderFromSpaces(bannerFolderName));
        }

        if (trainer.image) {
            const imageFolderName = `trainers/${trainerId}`;
            const imageKeys = Object.values(trainer.image).map((variant) => variant.key);
            deletePromises.push(fileUploaderService.deleteFromSpaces(imageKeys));
            deletePromises.push(fileUploaderService.deleteFolderFromSpaces(imageFolderName));
        }
        await Promise.all(deletePromises);
        await trainerService.deleteTrainer(trainerId);

        res.status(200).json({
            status: true,
            message: "Trainer deleted successfully.",
        });
    }
    catch(e){
        console.log(e);
        res.status(400).send({
            status: false,
            message: "Error while deleting trainer."
        });
    }
});

const editTrainer = catchAsync(async (req, res) => {
    try {
        const { name, order, description, instagramHandler, isActive, isPopular, isFeatured, hasImage, hasBannerImage } = req.body;
        const { _id: staffId } = req.staff;
        const trainerId = req.params.id; 
        const imageFile = req.files['image']?.[0];
        const bannerImageFile = req.files['bannerImage']?.[0];
    
        const trainer = await trainerService.getOneTrainer(trainerId);

        const deletePromises = [];
        const updateData = { name, order, description, instagramHandler, isActive, isPopular, isFeatured };

        // Handle banner image
        if (bannerImageFile && hasBannerImage.toLowerCase() === "true" && trainer.bannerImage) {
            const bannerFolderName = `trainers/${trainerId}/banners`;
            const bannerKeys = Object.values(trainer.bannerImage).map((variant) => variant.key);
            deletePromises.push(fileUploaderService.deleteFromSpaces(bannerKeys));
            deletePromises.push(fileUploaderService.deleteFolderFromSpaces(bannerFolderName));
        }
        else if(hasBannerImage && hasBannerImage.toLowerCase() === "false" && trainer.bannerImage){
            const bannerFolderName = `trainers/${trainerId}/banners`;
            const bannerKeys = Object.values(trainer.bannerImage).map((variant) => variant.key);
            deletePromises.push(fileUploaderService.deleteFromSpaces(bannerKeys));
            deletePromises.push(fileUploaderService.deleteFolderFromSpaces(bannerFolderName));
            updateData.bannerImage = null; // Set to null when hasBannerImage is false
        }

        // Handle profile image
        if (imageFile && hasImage.toLowerCase() === "true" && trainer.image) {
            const imageFolderName = `trainers/${trainerId}`;
            const imageKeys = Object.values(trainer.image).map((variant) => variant.key);
            deletePromises.push(fileUploaderService.deleteFromSpaces(imageKeys));
            deletePromises.push(fileUploaderService.deleteFolderFromSpaces(imageFolderName));
        }
        else if(hasImage && hasImage.toLowerCase() === "false" && trainer.image){
            const imageFolderName = `trainers/${trainerId}`;
            const imageKeys = Object.values(trainer.image).map((variant) => variant.key);
            deletePromises.push(fileUploaderService.deleteFromSpaces(imageKeys));
            deletePromises.push(fileUploaderService.deleteFolderFromSpaces(imageFolderName));
            updateData.image = null; // Set to null when hasImage is false
        }
        
        await Promise.all(deletePromises);
        
        const uploadPromises = [];
        if (imageFile && hasImage.toLowerCase() === "true") {
            const folderName = `trainers/${trainerId}`;
            uploadPromises.push(
                fileUploaderService.uploadToSpaces(imageFile, "trainer_profile", trainer.name, folderName)
                    .then(uploadedImage => ({ image: uploadedImage }))
            );
        }
        if (bannerImageFile && hasBannerImage.toLowerCase() === "true") {
            const bannerFolderName = `trainers/${trainerId}/banners`;
            uploadPromises.push(
                fileUploaderService.uploadToSpaces(bannerImageFile, "trainer_banner", trainer.name, bannerFolderName)
                    .then(uploadedBanner => ({ bannerImage: uploadedBanner }))
            );
        }
    
        const uploadResults = await Promise.all(uploadPromises);
    
        // Merge upload results with updateData
        const uploadData = uploadResults.reduce((acc, result) => ({ ...acc, ...result }), {});
        Object.assign(updateData, uploadData);

        const updatedTrainer = await trainerService.updateTrainer({ _id: trainerId }, updateData);

        res.status(httpStatus.OK).json({
            status: true,
            data: updatedTrainer,
            message: "Trainer updated successfully.",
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
    addTrainer,
    getAllTrainers,
    deleteTrainer,
    getOneTrainer,
    editTrainer
}