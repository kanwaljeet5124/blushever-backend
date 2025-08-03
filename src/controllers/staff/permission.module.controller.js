const catchAsync = require('../../utils/catchAsync');
const permissionModuleService = require("../../services/staff/permission.modules.service");
const httpStatus = require('http-status');
const ApiError = require('../../utils/ApiError');

const getPermissionModules = catchAsync(async (req,res) => {
    try{
        const perMods = await permissionModuleService.getAllPermissions();
        res.status(200).send({
            status: true,
            data: perMods
        });
    }
    catch(e){
        console.log(e);
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, "Error while fetching the permissions");
    }
})

const getOnePermissionModule = catchAsync(async (req, res) => {

})

const addPermissionModule = catchAsync(async (req, res) => {
    const {module, order} = req.body;
    try{
        const newPerm = await permissionModuleService.createPermission({module, order});
        res.status(200).send({
            status: true,
            data: newPerm,
            message: "Permission created successfully"
        });
    }
    catch(e){
        console.log(e);
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, "Error while adding new permission module");
    }
    
})

const deletePermissionModule = catchAsync(async () => {

})

const updatePermissionModule = catchAsync(async () => {

})

module.exports = {
    getPermissionModules,
    getOnePermissionModule,
    addPermissionModule,
    deletePermissionModule,
    updatePermissionModule
}