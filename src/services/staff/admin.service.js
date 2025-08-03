const {Staff} = require("../../models");
const buildQuery = require('../../utils/queryBuilder');

const getAllStaffUsers = async (req) => {
    const { page, skip, limit, sort, filters } = buildQuery(req);
    const query = Staff.find(filters)
        .skip(skip)
        .limit(limit)
        .sort(sort);

    query.populate({
        path: 'permissions',
        select: 'allow _id',
        populate: {
          path: 'permissionModuleId',
          select: 'module',
        },
    });


    const data = await query.exec();

    const total = await Staff.countDocuments(filters);

    const totalPages = Math.ceil(total / limit);

    return {
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          sent: data.length
        },
    };
};

const getUserById = async (id) => {
    return Staff.findById(id).populate({
        path: 'permissions',
        select: 'allow _id',
        populate: {
          path: 'permissionModuleId',
          select: 'module',
        },
    });;
}

const getUserByEmail = async (email) => {
    return Staff.findOne({email}).populate([
        {
            path: "permissions",
            populate: "permissionModuleId"
        }
    ]);
}

const createStaffMember = async (member) => {
    const newMember = new Staff(member);
    return newMember.save();
}

const updateStaffMember = async (id, updateData) => {
    const staffMember = await Staff.findById(id);
    Object.keys(updateData).forEach((key) => {
        staffMember[key] = updateData[key];
    });
    const updatedStaffMember = await staffMember.save();
    return updatedStaffMember;
};


module.exports = {
    getUserById,
    getUserByEmail,
    createStaffMember,
    getAllStaffUsers,
    updateStaffMember
}