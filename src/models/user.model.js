const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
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
      trim: true
    },
    profilePic: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    providerProfilePic: {
      type: String,
      default: null,
    },
    dob: {
      type: Date,
      default: null,
    },
    gender: {
      type: String,
      default: "",
      enum: ["male", "female", "others", ""]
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
    ip: {
      type: String,
      default: null
    }
  },
  {timestamps: true}
);

const User = mongoose.model('User', userSchema);
module.exports = {
  User
};
