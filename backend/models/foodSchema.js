const mongoose = require("mongoose");

let foodSchema = mongoose.Schema({
    name: {
        type: String,
        required: [true, "Food name is required"],
        unique: true,
        minlength: [2, "Food name must contain at least 2 characters"]
    },
    category: {
        type: String,
        required: [true, "Category is required"]
    },
    image: {
        type: String,
        required: [true, "Image URL is required"]
    },
    servingSize: {
        type: Number,
        required: true,
        min: [1, "Serving size must be positive"]
    },
    servingUnit: {
        type: String,
        required: true
    },
    calories: {
        type: Number,
        required: true,
        min: 0
    },
    protein: {
        type: Number,
        required: true,
        min: 0
    },
    carbs: {
        type: Number,
        required: true,
        min: 0
    },
    fats: {
        type: Number,
        required: true,
        min: 0
    },
    fiber: {
        type: Number,
        required: true,
        min: 0
    },
    sugar: {
        type: Number,
        required: true,
        min: 0
    },
    saturatedFat: {
        type: Number,
        required: true,
        min: 0
    },
    cholesterol: {
        type: Number,
        required: true,
        min: 0
    },
    sodium: {
        type: Number,
        required: true,
        min: 0
    },
    potassium: {
        type: Number,
        required: true,
        min: 0
    },
    vitaminC: {
        type: Number,
        required: true,
        min: 0
    },
    calcium: {
        type: Number,
        required: true,
        min: 0
    },
    iron: {
        type: Number,
        required: true,
        min: 0
    },
    foodType: {
        type: String,
        required: true,
        enum: ["Vegetarian", "Non-Vegetarian"]
    }
});

let foodModel = mongoose.model("foods", foodSchema);

module.exports = foodModel;