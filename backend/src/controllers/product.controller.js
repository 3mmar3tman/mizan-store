const Product = require("../models/product.model");
const AppError = require("../utils/AppError");
const uploadToCloudinary = require("../utils/uploadToCloudinary");
const {
  MAX_PRODUCT_IMAGES,
  assertValidProductImageUrls,
  createProductImageUploadSignature,
} = require("../utils/productImages");

const bodyImageUrls = (req) =>
  Array.isArray(req.body?.images) ? req.body.images : [];

// 1. Create Product

const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      category,
      stock,
    } = req.body;

    const uploadedImages = await Promise.all(
      (req.files || []).map((file) =>
        uploadToCloudinary(file.buffer)
      )
    );

    const providedImages = bodyImageUrls(req);

    // Validation already checks these, but enforce again here so the
    // controller remains safe if it is ever called without the middleware.
    assertValidProductImageUrls(providedImages);

    const images = [...uploadedImages, ...providedImages];

    if (images.length > MAX_PRODUCT_IMAGES) {
      throw new AppError(
        `A product can have at most ${MAX_PRODUCT_IMAGES} images`,
        400
      );
    }

    const product = await Product.create({
      name,
      description,
      price,
      category,
      images,
      stock,
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    next(error);
  }
};

const getAllProducts = async (req, res, next) => {
  try {
    const {
      page = "1",
      limit = "10",
      category,
      minPrice,
      maxPrice,
      search,
      sort = "newest",
    } = req.query;

    // 1. Validate Pagination
    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      !Number.isInteger(limitNumber) ||
      limitNumber < 1
    ) {
      return next(new AppError("Invalid pagination values", 400));
    }

    const safeLimit = Math.min(limitNumber, 50);
    const skip = (pageNumber - 1) * safeLimit;

    // 2. Validate Category
    const allowedCategories = ["coffee", "matcha", "equipment"];

    if (category && !allowedCategories.includes(category)) {
      return next(new AppError("Invalid product category", 400));
    }

    // 3. Validate Prices
    const min = minPrice !== undefined ? Number(minPrice) : undefined;
    const max = maxPrice !== undefined ? Number(maxPrice) : undefined;

    if (
      (min !== undefined && (!Number.isFinite(min) || min < 0)) ||
      (max !== undefined && (!Number.isFinite(max) || max < 0))
    ) {
      return next(new AppError("Invalid price values", 400));
    }

    if (min !== undefined && max !== undefined && min > max) {
      return next(
        new AppError("minPrice cannot be greater than maxPrice", 400)
      );
    }

    // 4. Build Filter
    const filter = req.adminView
  ? {}
  : { isActive: true };

    if (category) {
      filter.category = category;
    }

    if (min !== undefined || max !== undefined) {
      filter.price = {};

      if (min !== undefined) filter.price.$gte = min;
      if (max !== undefined) filter.price.$lte = max;
    }

    // 5. Validate Search
    if (search !== undefined) {
      if (
        typeof search !== "string" ||
        search.trim().length === 0 ||
        search.length > 100
      ) {
        return next(new AppError("Invalid search value", 400));
      }

      const escapedSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.name = {
        $regex: escapedSearch,
        $options: "i",
      };
    }

    // 6. Validate Sorting
    const sortOptions = {
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
    };

    if (!sortOptions[sort]) {
      return next(new AppError("Invalid sort option", 400));
    }

    // 7. Database Queries
    const [products, totalProducts] = await Promise.all([
      Product.find(filter)
        .sort(sortOptions[sort])
        .skip(skip)
        .limit(safeLimit),

      Product.countDocuments(filter),
    ]);

    // 8. Pagination Metadata
    const totalPages = Math.ceil(totalProducts / safeLimit);

    res.status(200).json({
      success: true,
      results: products.length,
      pagination: {
        currentPage: pageNumber,
        limit: safeLimit,
        totalProducts,
        totalPages,
        hasNextPage: pageNumber < totalPages,
        hasPrevPage: pageNumber > 1,
      },
      products,
    });
  } catch (error) {
    next(error);
  }
};

// 4. Update Product

const updateProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      category,
      stock,
      isActive,
    } = req.body;

    const updatedData = {};

    if (name !== undefined) updatedData.name = name;
    if (description !== undefined) updatedData.description = description;
    if (price !== undefined) updatedData.price = price;
    if (category !== undefined) updatedData.category = category;
    if (stock !== undefined) updatedData.stock = stock;
    if (isActive !== undefined) updatedData.isActive = isActive;

    const providedImages = bodyImageUrls(req);
    const hasNewImages =
      Boolean(req.files?.length) || providedImages.length > 0;

    if (hasNewImages) {
      const existingProduct = await Product.findById(req.params.id);

      if (!existingProduct) {
        throw new AppError("Product not found", 404);
      }

      assertValidProductImageUrls(providedImages);

      const uploadedImages = await Promise.all(
        (req.files || []).map((file) =>
          uploadToCloudinary(file.buffer)
        )
      );

      const images = [
        ...existingProduct.images,
        ...uploadedImages,
        ...providedImages,
      ];

      if (images.length > MAX_PRODUCT_IMAGES) {
        throw new AppError(
          `A product can have at most ${MAX_PRODUCT_IMAGES} images`,
          400
        );
      }

      updatedData.images = images;
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: updatedData },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!product) {
      throw new AppError("Product not found", 404);
    }

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    next(error);
  }
};




const getProductById = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };

    if (!req.adminView) {
      filter.isActive = true;
    }

    const product = await Product.findOne(filter);

    if (!product) {
      return next(new AppError("Product not found", 404));
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
};


// 5. Delete Product (Soft Delete)
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!product) {
      throw new AppError("Product not found", 404);
    }

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// 6. Admin Image Upload Signature
const getUploadSignature = (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      ...createProductImageUploadSignature(),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getUploadSignature,
};