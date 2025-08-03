const {TargetAreas} = require('../../models');
const buildQuery = require('../../utils/queryBuilder');

const getAllTargets = async (req) => {
    const { page, skip, limit, sort, filters } = buildQuery(req);
  
    const [data] = await Promise.all([
        TargetAreas.find(filters)
            .sort(sort)
            .exec()
    ]);

    return {
        data
    };
}

const createTarget = async (target) => {
    const newTarget = new TargetAreas(target);
    return newTarget.save();
}

const getTargetsByFilter = async (filter = {}) => {
    return TargetAreas.find(filter);
};

const getSingleTarget = async (tarId) => {
    return TargetAreas.findOne({_id:tarId});
};

const deleteTarget = async (id) => {
    return await TargetAreas.deleteOne({_id: id});
}

const updateTarget = async (id, data) => {
    return await TargetAreas.findOneAndUpdate(id, data, {new: true});
}

const updateTargetCount = async (id, option, session) => {
    try {
        let incrementValue = 0;
        if (option === "INC") {
            incrementValue = 1;
        } else if (option === "DEC") {
            incrementValue = -1;
        } else {
            throw new Error("Invalid option. Use 'Inc' or 'Dec'.");
        }

        const updatedCategory = await TargetAreas.findOneAndUpdate(
            { _id: id },
            { $inc: { count: incrementValue } },
            { new: true, session }
        );

        if (!updatedCategory) {
            throw new Error("Target area not found");
        }

        return true;
    } catch (e) {
        console.error("Error updating target area count:", e);
        return false;
    }
};

module.exports = {
    getAllTargets,
    createTarget,
    getTargetsByFilter,
    deleteTarget,
    updateTarget,
    updateTargetCount,
    getSingleTarget
}