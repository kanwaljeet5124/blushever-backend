const { StaffPermissions } = require('../../models');

const addStaffPermission = async (staffPermission) => {
    return StaffPermissions.create(staffPermission);
}

const getStaffPermission = async (staff, permissionModuleId) => {
    return StaffPermissions.findOne({staff, permissionModuleId});
}

const getAllPermissionsByStaffId = async (staff) => {
    return StaffPermissions.find({staff});
}

const updateStaffPermission = async (id, allow) => {
    return StaffPermissions.findByIdAndUpdate(id, allow);
}

const deleteStaffPermission = async (id) => {
    return StaffPermissions.findByIdAndDelete(id);
}

module.exports = {
    addStaffPermission,
    getStaffPermission,
    getAllPermissionsByStaffId,
    updateStaffPermission,
    deleteStaffPermission
};