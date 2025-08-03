const {Trainers} = require('../../models');
const buildQuery = require('../../utils/queryBuilder');

const getAllTrainers = async (req) => {
    const { page, skip, limit, sort, filters, fields } = buildQuery(req);
    let query = Trainers.find(filters).sort(sort)
    if (fields) {
        query = query.select(fields);
    }
    const data = await query.lean().exec();
    return {
        data
    };
}

const getOneTrainer = async (trainer) => {
    return Trainers.findOne({_id: trainer}).populate([
        {
            path: 'addedBy',
            select: '_id name email', // Select only _id, name, and email
        },
        {
            path: 'lastUpdatedBy',
            select: '_id name email', // Select only _id, name, and email
        },
    ]);
}

const getTrainersByFilter = async (filter = {}) => {
    return Trainers.find(filter);
};

const createTrainer = async (trainer) => {
    const newTrainer = new Trainers(trainer);
    return newTrainer.save();
}

const deleteTrainer = async (trainerId) => {
    return Trainers.findOneAndDelete({_id: trainerId});
}

const updateTrainer = async (trainerId, data) => {
    return Trainers.findOneAndUpdate(trainerId, data, {new: true});
}

const updateTrainerCount = async (id, option, session) => {
    try {
        let incrementValue = 0;
        if (option === "INC") {
            incrementValue = 1;
        } else if (option === "DEC") {
            incrementValue = -1;
        } else {
            throw new Error("Invalid option. Use 'Inc' or 'Dec'.");
        }

        const updatedCategory = await Trainers.findOneAndUpdate(
            { _id: id },
            { $inc: { count: incrementValue } },
            { new: true, session }
        );

        if (!updatedCategory) {
            throw new Error("Trainer not found");
        }

        return true;
    } catch (e) {
        console.error("Error updating trainer count:", e);
        return false;
    }
};

module.exports = {
    getAllTrainers,
    createTrainer,
    deleteTrainer,
    getOneTrainer,
    updateTrainer,
    getTrainersByFilter,
    updateTrainerCount
}