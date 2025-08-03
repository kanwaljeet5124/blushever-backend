const catchAsync = require('../../utils/catchAsync');
const {permissionModuleService, adminService, staffModulePermisssion} = require('../../services');
const {JWT_SECRET} = require('../../config/config');
const httpStatus = require('http-status');
const ApiError = require('../../utils/ApiError');
const bcrypt = require("bcrypt");
const jwt = require('jsonwebtoken');

const registerStaffMember = catchAsync(async (req, res) => {
    const {name, email, password, isAdmin, permissions} = req.body;

    try{
        const staff = await adminService.getUserByEmail(email);
        if(staff){
            return res.status(404).send({
                status: false,
                message: "Staff member already exist.",
            });
        }
        
        const newStaffMember = await adminService.createStaffMember({
            name,
            email,
            password,
            isAdmin
        });


        for(const perm in permissions){
            const isPermissionExist = await permissionModuleService.getOnePermissionModule(permissions[perm].module);
            if(!isPermissionExist){
                continue;
            }
            else{
                const allow = permissions[perm].allow;
                const newStaffModulePermission = await staffModulePermisssion.addStaffPermission({
                    staff: newStaffMember._id,
                    permissionModuleId: isPermissionExist._id,
                    allow: allow
                })
                newStaffMember.permissions.push(newStaffModulePermission._id);
                await newStaffMember.save();
            }
        }

        res.status(200).json({
            status: true,
            message: "Staff member created.",
            data: newStaffMember
        });
    }catch(error){
        console.log(error);
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, "Error while registering the staff member");
    }
});

const loginStaffMember = catchAsync(async (req, res) => {
    const {email, password} = req.body;

    try{
        const member = await adminService.getUserByEmail(email);
        if(!member){
            return res.status(400).json({
                status: false,
                message: "Invalid email or password"
            });
        }

        // Compare provided password with the stored hashed password
        const isPasswordValid = await bcrypt.compare(password, member.password);

        if (!isPasswordValid) {
            return res.status(400).json({
                status: false,
                message: "Invalid email or password"
            });
        }

        // If admin found and password is correct, generate a JWT token
        const token = jwt.sign({ id: member._id, email: member.email }, JWT_SECRET, {
            expiresIn:  '24h',
        });

        res.status(httpStatus.OK).json({
            status: true,
            token: token,
            data: member,
            message: "User logged in successfully."
        })
    }
    catch(e){
        console.log(e);
        res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            status: false,
            message: "Internal Server Error while try to login."
        })
    }
});

const getAllStaffMembers = catchAsync(async (req, res) => {
    try{    
        const {data, pagination} = await adminService.getAllStaffUsers(req);
        res.status(httpStatus.OK).json({
            status: true,
            data,
            pagination,
            message: "Staff members fetched successfully."
        });
    }
    catch(e){
        console.log(e);
        res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            status: false,
            message: "Internal Server Error while try to fetch all staff members."
        })
    }
});

const getSingleStaffMember = catchAsync(async (req, res) => {
    try{
        const { id } = req.params;
        const data = await adminService.getUserById(id);
        res.status(httpStatus.OK).json({
            status: true,
            data,
            message: "Staff members fetched successfully."
        });
    }
    catch(e){
        console.log(e);
        res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            status: false,
            message: "Internal Server Error while try to fetch all staff members."
        })
    }
});

const getPermissions = catchAsync(async (req, res) => {
    try{
        res.status(httpStatus.OK).json({
            status: true,
            data: req.staff.permissions,
            message: "Permissions fetched successfully."
        });
    }
    catch(e){
        console.log(e);
        res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            status: false,
            message: "Internal Server Error while try to fetch permissions."
        })
    }
});

const updateStaffPermissions = async (staffId, permissions) => {
    // Get all existing permissions for this staff member
    const existingPermissions = await staffModulePermisssion.getAllPermissionsByStaffId(staffId);

    // Create a set of module IDs from the incoming payload for quick lookup
    const payloadModuleIds = new Set(permissions.map(p => p.module));

    // First, remove any permissions that exist but aren't in the payload
    for (const existingPerm of existingPermissions) {
        if (!payloadModuleIds.has(existingPerm.permissionModuleId.toString())) {
            await staffModulePermisssion.deleteStaffPermission(existingPerm._id);
        }
    }

    // Then update or create the permissions from the payload
    for (const permission of permissions) {
        const { module, allow } = permission;

        // Check if the permission already exists
        const existingPermission = existingPermissions.find(
            (p) => p.permissionModuleId.toString() === module
        );

        if (existingPermission) {
            await staffModulePermisssion.updateStaffPermission(existingPermission._id, { allow });
        } else {
            // Create a new permission
            await staffModulePermisssion.addStaffPermission({
                staff: staffId,
                permissionModuleId: module,
                allow,
            });
        }
    }

    // Return all current permissions after update
    return await staffModulePermisssion.getAllPermissionsByStaffId(staffId);
};

const updateStaffMembers = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { permissions, ...updateData } = req.body;

    try {
        const isUserExist = await adminService.getUserById(id);
        if(!isUserExist){
            res.status(httpStatus.NOT_FOUND).json({
                status: false,
                message: "User does not exist"
            });
        }

        const updatedStaffMember = await adminService.updateStaffMember(id, updateData);

        // If permissions are provided, update them
        if (permissions) {
            console.log("I am inside the permission editing part");
            await updateStaffPermissions(id, permissions);
            
            // Get all updated permissions for this staff member
            const allPermissions = await staffModulePermisssion.getAllPermissionsByStaffId(id);
            
            // Update the staff member's permissions array with the permission IDs
            updatedStaffMember.permissions = allPermissions.map(p => p._id);
            await updatedStaffMember.save();
        }

        res.status(httpStatus.OK).json({
            status: true,
            data: updatedStaffMember,
            message: "Staff member updated successfully.",
        });
    } catch (error) {
        console.log(error);
        res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            status: false,
            message: "Internal Server Error while trying to update the staff member.",
        });
    }
});

module.exports = {
    registerStaffMember,
    loginStaffMember,
    getPermissions,
    getAllStaffMembers,
    updateStaffMembers,
    getSingleStaffMember
}