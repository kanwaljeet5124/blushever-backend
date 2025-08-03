// plugins/commonUserFields.js
module.exports = function commonUserFields(schema) {
    schema.add({
        name: {
            type: String,
            trim: true,
            required: true,
        },
        phone: {
            type: String,
            trim: true,
            default: null,
        },
        email: {
            type: String,
            trim: true,
            required: true,
        },
        firebaseUid: {
            type: String,
            required: true,
            unique: true,
        },
        firebaseSignInProvider: {
            type: String,
            required: true,
        },
        isActive: {
            type: Boolean,
            default: true
        },
        isDeleted: {
            type: Boolean,
            default: false,
        },
        registeredFrom: {
            type: String,
            enum: ["app", "web"],
            default: "app"
        }
    });

    schema.set('timestamps', true);
};