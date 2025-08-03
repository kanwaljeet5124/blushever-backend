const {Equipments} = require('../../models');
const buildQuery = require('../../utils/queryBuilder');

const getAllEquipments = async (req) => {
    const { page, skip, limit, sort, filters } = buildQuery(req);
  
    const [data] = await Promise.all([
        Equipments.find(filters)
            .sort(sort)
            .exec()
    ]);

    return {
        data
    };
}

const createEquipment = async (equip) => {
    const equipment = new Equipments(equip);
    return equipment.save();
}

const getEquipmentsByFilter = async (filter = {}) => {
    return Equipments.find(filter);
};

const getSingleEquipment = async (eqpId) => {
    return Equipments.findOne({_id: eqpId});
};

const deleteEquipment = async (id) => {
    return await Equipments.deleteOne({_id: id});
}

const updateEquipment = async (id, data) => {
    return await Equipments.findOneAndUpdate(id, data, {new: true});
}

const updateEquipmentCount = async (id, option, session) => {
    try {
        let incrementValue = 0;
        if (option === "INC") {
            incrementValue = 1;
        } else if (option === "DEC") {
            incrementValue = -1;
        } else {
            throw new Error("Invalid option. Use 'Inc' or 'Dec'.");
        }

        const updatedCategory = await Equipments.findOneAndUpdate(
            { _id: id },
            { $inc: { count: incrementValue } },
            { new: true, session }
        );

        if (!updatedCategory) {
            throw new Error("Category not found");
        }

        return true;
    } catch (e) {
        console.error("Error updating category count:", e);
        return false;
    }
};

module.exports = {
    getAllEquipments,
    createEquipment,
    getEquipmentsByFilter,
    deleteEquipment,
    updateEquipment,
    updateEquipmentCount,
    getSingleEquipment
}