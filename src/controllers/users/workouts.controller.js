const catchAsync = require('../../utils/catchAsync');
const {workoutService, equipmentService, targetService, trainerService, categoryService, userTrainerService, userWorkoutService, favoriteService} = require('../../services');
const httpStatus = require('http-status');
const {Favorite} = require('../../models');
const mongoose = require('mongoose');

const getWorkoutPageData = catchAsync(async (req, res) => {
    const categoryQuery = {
        sort: '-order',
        isActive: 'true',
        count:"gt:0",
        module: "workout",
        fields: "name,_id,hasNew,image,isFeatured,isPopular,isActive,module"
    };
    const workoutQuery = {
        sort: '-order',
        isPublished: 'true',
        isPopular: "true",
        fields: "_id,name,image,duration,intensity,categories,isFeatured,isPublished,isDeleted"
    };
    const featuredWorkoutQuery = {
        sort: '-order',
        isPublished: 'true',
        isFeatured: 'true',
        fields: "_id,name,image,duration,intensity,categories,isFeatured,isPublished,isDeleted"
    };
    const trainerQuery = {
        sort: "-order",
        isActive: "true",
        count:"gt:0",
        isFeatured:"true",
        fields: "name,image,isActive"
    }

    const bodyPartsQuery = {
        sort: "-order",
        isActive: "true",
        fields: "title,image"
    }

    const categories = await categoryService.getAllCategories({query:categoryQuery});
    const featuredCategories = categories.data.filter((item, index) => item.isFeatured);
    const popularCategories = categories.data.filter((item, index) => item.isPopular);

    const featuredWorkout = await userWorkoutService.fetchAllWorkoutsWithoutPagination({query: featuredWorkoutQuery});
    const workouts = await userWorkoutService.fetchAllWorkoutsForPopularCategories(popularCategories, {query:workoutQuery})
    const trainers = await trainerService.getAllTrainers({query:trainerQuery})
    const bodyParts = await targetService.getAllTargets({query:bodyPartsQuery})

    const results = {
        featuredWorkouts: featuredWorkout.data,
        categories: featuredCategories,
        popular: workouts.data,
        trainers: trainers.data,
        targets: bodyParts.data
    }
    res.status(200).json({
        status: true,
        data: results,
        message: "Workouts page data fetched successfully."
    });
});

const getOneWorkout = catchAsync(async (req, res) => {
    try{
        const workoutId = req.params.workoutId;
        if (!mongoose.Types.ObjectId.isValid(workoutId)) {
            return res.status(400).send({
                status: false,
                message: "Invalid workout ID format"
            });
        }
        const workouts =  await userWorkoutService.getWorkoutById(workoutId);
        if(workouts){   
            res.status(200).send({
                status: true,
                data: workouts
            });
        }
        else{
            res.status(404).send({
                status: false,
                message: "Workout not found"
            });
        }
    }
    catch(e){
        console.log(e);
        res.status(500).send({
            status: false,
            message: "Error while fetching the workouts."
        });
    }
});

const getAllWorkouts = catchAsync(async (req, res) => {
    try{
        // console.log('Query params received:', req.query);
        const defaultFields = "_id,name,image,duration,intensity,categories,videoWorkout,isDeleted,isPublished,isFeatured,isPopular";
        
        // Check if in test mode and if user provided fields
        const isTestMode = process.env.NODE_ENV === 'test';
        const userFields = isTestMode && req.query.fields ? req.query.fields : '';
        
        // Merge fields (remove duplicates, comma-separated)
        const mergedFields = [
            ...new Set(
                `${defaultFields},${userFields}`
                    .split(',')
                    .filter(Boolean)
            )
        ].join(',');

        const workoutQuery = {
            fields: mergedFields
        };
        
        const {data, pagination} = await userWorkoutService.fetchAllWorkoutsWithPagination({query: {...req.query, ...workoutQuery}});
        res.status(200).send({
            status: true,
            data,
            pagination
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

const getSingleTrainer = catchAsync(async (req, res) => {
    try{
        const trainerId = req.params.trainerId;
        const trainerQuery = {
            sort: '-order',
            isPublished: 'true',
            isDeleted: "false",
            fields: "_id,name,image,duration,intensity,categories,isDeleted,isPublished,isFeatured",
            page:1,
            limit: 100,
            trainer: String(trainerId)
        };
        const [trainer, workouts] = await Promise.all([
            userTrainerService.getOneTrainer(trainerId),
            userWorkoutService.fetchAllWorkoutsWithPagination({query: trainerQuery})
        ]);

        if(!trainer){   
            return res.status(404).send({
                status: false,
                message: "Trainer not found"
            });
        }

        if(!trainer.isActive){   
            return res.status(404).send({
                status: false,
                message: "Trainer not found"
            });
        }

        return res.status(200).send({
            status: true,
            data:{
                trainer,
                workouts: workouts.data,
                pagination: workouts.pagination
            }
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

const getAllTrainers = catchAsync(async (req, res) => {
    try{
        const trainerQuery = {
            sort: '-order',
            isActive: "true",
            fields: "_id,name,image,isActive"
        };

        const [trainers] = await Promise.all([
            userTrainerService.getAllTrainers({query: {...req.query, ...trainerQuery}}),
        ]);

        res.status(200).send({
            status: true,
            data: trainers.data,
            pagination: trainers.pagination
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

const getFilterOptions = catchAsync(async (req, res) => {
    try{
        const categoryQuery = {
            sort: '-order',
            isActive: 'true',
            module: "workout",
            count:"gt:0",
            fields: "name,_id,image,isFeatured,isPopular,isActive"
        };
        const equipmentQuery = {
            sort: '-order',
            isActive: 'true',
            fields: "equipment,_id,isActive"
        };
        const trainerQuery = {
            sort: '-order',
            isActive: 'true',
            fields: "_id,name,image,isActive"
        };
        const targetQuery = {
            sort: '-order',
            isActive: 'true',
            fields: "_id,title,image,isActive"
        };

        const [categories, equipments, trainer, targets] = await Promise.all([
            categoryService.getAllCategories({query:categoryQuery}),
            equipmentService.getAllEquipments({query: equipmentQuery}),
            trainerService.getAllTrainers({query: trainerQuery}),
            targetService.getAllTargets({query: targetQuery})
        ]);

        res.status(200).send({
            status: true,
            data:{
                categories: categories.data,
                equipments: equipments.data,
                trainers: trainer.data,
                targets: targets.data
            }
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

const toggleFavoriteWorkout = catchAsync(async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try{
        const userId = req.user.id;
        const workoutId = req.params.workoutId;
        // Check if the workout exists
        const workout = await userWorkoutService.getWorkoutById(workoutId);
        if (!workout) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({status: false, message: "Workout not found" });
        }
    
        // Check if the favorite already exists
        const existingFavorite = await favoriteService.getOneFavoriteRecord({
            user: userId,
            item: workoutId,
            itemType: 'Workouts'
        });

        if (existingFavorite) {
            // Remove favorite
            await favoriteService.deleteOneFavoriteRecord(existingFavorite._id, session);
        
            // Decrement countFavorite in the workout
            await favoriteService.updateWorkoutFavoriteCount(workoutId, "DEC", session);
            await session.commitTransaction();
            session.endSession();
            return res.status(200).json({
                status: true, 
                data:{
                    isFavorite: false
                },
                message: "Workout removed from favorites" });
          } 
          else {
            await Favorite.create([{
              user: userId,
              item: workoutId,
              itemType: 'Workouts'
            }], {session});
        
            // Increment countFavorite in the workout
            await favoriteService.updateWorkoutFavoriteCount(workoutId, "INC", session);
            await session.commitTransaction();
            session.endSession();
            return res.status(200).json({ 
                status: true, 
                data:{
                    isFavorite: true
                }, 
                message: "Workout added to favorites" });
          }
    }
    catch(e){
        await session.abortTransaction();
        session.endSession();
        console.log(e);
        return res.status(500).json({status: false, message: "Something went wrong while toggling favorite workout" });
    }
});

module.exports = {
    getWorkoutPageData,
    getOneWorkout,
    getAllWorkouts,
    getSingleTrainer,
    getAllTrainers,
    getFilterOptions,
    toggleFavoriteWorkout
}