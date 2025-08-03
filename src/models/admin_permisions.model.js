const mongoose = require("mongoose");

const staffPermissionsSchema = new mongoose.Schema(
    {
        staff: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Staff"
        },
        permissionModuleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "PermissionModules"
        },
        allow: {
            create: {
                type: Boolean,
                default: false
            },
            read: {
                type: Boolean,
                default: false
            },
            update: {
                type: Boolean,
                default: false
            },
            delete: {
                type: Boolean,
                default: false
            },
            settings: {
                type: Boolean,
                default: false
            },
            canPublish: {
                type: Boolean,
                default: false
            }
        }
    },
    {timestamps: true}
);

const StaffPermissions = mongoose.model("StaffPermissions", staffPermissionsSchema);

module.exports = { StaffPermissions };