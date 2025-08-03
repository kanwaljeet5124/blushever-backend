const mongoose = require('mongoose');

const permissionSchema = new mongoose.Schema({
        module: {
            type: String,
            required: true
        },
        order: {
            type: Number,
            default: 100
        }
    },
    {timestamps: true}
);

const PermissionModules = mongoose.model("PermissionModules", permissionSchema);

module.exports = {
    PermissionModules
};