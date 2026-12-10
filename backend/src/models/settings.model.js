const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    // Single settings document for the store.
    key: {
      type: String,
      required: true,
      unique: true,
      default: "store",
      immutable: true,
    },

    storeName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      default: "MIZAN",
    },

    storeDescription: {
      en: {
        type: String,
        trim: true,
        maxlength: 600,
        default: "",
      },
      ar: {
        type: String,
        trim: true,
        maxlength: 600,
        default: "",
      },
    },

    supportEmail: {
      type: String,
      trim: true,
      maxlength: 254,
      default: "",
    },

    supportPhone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "",
    },

    lowStockThreshold: {
      type: Number,
      min: 1,
      max: 1000,
      default: 5,
    },
  },
  {
    timestamps: true,
  }
);

const Settings = mongoose.model("Settings", settingsSchema);

module.exports = Settings;
