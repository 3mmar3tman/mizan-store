
const cloudinary = require("../config/cloudinary");
const {
  MAX_PRODUCT_IMAGE_BYTES,
  PRODUCT_IMAGE_FOLDER,
  PRODUCT_IMAGE_FORMATS,
} = require("./productImages");

const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: PRODUCT_IMAGE_FOLDER,
        allowed_formats: PRODUCT_IMAGE_FORMATS,
        max_file_size: MAX_PRODUCT_IMAGE_BYTES,
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result.secure_url);
      }
    );

    uploadStream.end(buffer);
  });
};

module.exports = uploadToCloudinary;
