const mongoose = require('mongoose');
const {paginate} = require('./plugins/paginate');
const bcrypt = require('bcrypt');

const staffSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            trim: true,
            required: true,
        },
        email: {
            type: String,
            trim: true,
            required: true,
            unique: true
        },
        password: {
            type: String,
            default: null,
            required: true
        },
        resetPasswordToken: {
            type: String,
            default: null
        },
        resetPasswordTokenExpiry: {
            type: String,
            default: null
        },
        isAdmin: {
            type: Boolean,
            default: false
        },
        permissions: [
            {
                type: mongoose.SchemaTypes.ObjectId,
                ref: 'StaffPermissions'
            }
        ],
        isActive: {
            type: Boolean,
            default: true
        },
        isDeleted: {
            type: Boolean,
            default: false,
        },
    },
    {timestamps: true}
);

staffSchema.pre('save', async function(next) {
    const staff = this;
    if (!staff.isModified('password')) return next();

    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(staff.password, salt);
        staff.password = hashedPassword;
        next();
    } catch (error) {
        return next(error);
    }
});

staffSchema.plugin(paginate);
const Staff = mongoose.model("Staff", staffSchema);

module.exports = {Staff}
