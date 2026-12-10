const Settings = require("../models/settings.model");

const SETTINGS_KEY = "store";

const serializeSettings = (settings) => ({
  storeName: settings.storeName,
  storeDescription: {
    en: settings.storeDescription?.en || "",
    ar: settings.storeDescription?.ar || "",
  },
  supportEmail: settings.supportEmail || "",
  supportPhone: settings.supportPhone || "",
  lowStockThreshold: settings.lowStockThreshold,
  updatedAt: settings.updatedAt,
});

const getSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne({ key: SETTINGS_KEY });

    if (!settings) {
      settings = await Settings.create({ key: SETTINGS_KEY });
    }

    res.status(200).json({
      success: true,
      settings: serializeSettings(settings),
    });
  } catch (error) {
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const settings = await Settings.findOneAndUpdate(
      { key: SETTINGS_KEY },
      {
        $set: {
          storeName: req.body.storeName,
          storeDescription: req.body.storeDescription,
          supportEmail: req.body.supportEmail,
          supportPhone: req.body.supportPhone,
          lowStockThreshold: req.body.lowStockThreshold,
        },
        $setOnInsert: {
          key: SETTINGS_KEY,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    res.status(200).json({
      success: true,
      message: "Settings updated successfully",
      settings: serializeSettings(settings),
    });
  } catch (error) {
    next(error);
  }
};

// Public, non-sensitive display settings only.
const getPublicSettings = async (req, res, next) => {
  try {
    const settings = await Settings.findOne({ key: SETTINGS_KEY }).lean();

    res.status(200).json({
      success: true,
      settings: {
        storeName: settings?.storeName || "MIZAN",
        storeDescription: {
          en: settings?.storeDescription?.en || "",
          ar: settings?.storeDescription?.ar || "",
        },
        supportEmail: settings?.supportEmail || "",
        supportPhone: settings?.supportPhone || "",
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSettings,
  updateSettings,
  getPublicSettings,
};
