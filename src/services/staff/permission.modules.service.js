const { PermissionModules } = require('../../models');

const getAllPermissions = async () => {
    return PermissionModules.find({});
}

const getOnePermissionModule = async (id) => {
    return await PermissionModules.findOne({_id: id});
}

const createPermission = async (newPermission) => {
    return await PermissionModules.create(newPermission);
}

module.exports = {
    getAllPermissions,
    createPermission,
    getOnePermissionModule
}