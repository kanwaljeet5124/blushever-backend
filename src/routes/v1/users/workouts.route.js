const express = require('express');
const {userWorkoutController} = require('../../../controllers');
const firebaseAuth = require('../../../middlewares/firebaseAuth');

const router = express.Router();

router.get(
    "/page-data",
    userWorkoutController.getWorkoutPageData
);

router.get(
    "/",
    userWorkoutController.getAllWorkouts
);

router.get(
    "/filter-options",
    userWorkoutController.getFilterOptions
);

router.get(
    "/trainers",
    userWorkoutController.getAllTrainers
);

router.get(
    "/:workoutId",
    userWorkoutController.getOneWorkout
);

router.get(
    "/trainer/:trainerId",
    userWorkoutController.getSingleTrainer
);

module.exports = router