const mongoose = require("mongoose");
const {paginate} = require("./plugins/paginate");

const equipmentSchema = new mongoose.Schema(
    {
        equipment: {
            type: String,
            required: true,
            unique: true
        },
        image: {
            type: mongoose.Schema.Types.Mixed,
            default: null,
        },
        order: {
            type: Number,
            default: 100
        },
        description: {
            type: String,
            default: null
        },
        count: {
            type: Number,
            default: 0
        },
        isActive: {
            type: Boolean,
            default: false
        },
    },
    {timestamps: true}
);

equipmentSchema.plugin(paginate);
const Equipments = mongoose.model("Equipments", equipmentSchema);
module.exports = { Equipments };