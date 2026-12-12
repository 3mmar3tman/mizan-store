const express = require("express");
const router = express.Router();

const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getUploadSignature,
} = require("../controllers/product.controller");

const { protect } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");
const { validate } = require("../middlewares/validate.middleware");

const {
  createProductSchema,
  updateProductSchema,
} = require("../utils/product.validation");

const upload = require("../middlewares/upload.middleware");
// Public Routes
router.get("/", getAllProducts);


// Admin Routes
router.get(
  "/admin/all",
  protect,
  authorize("admin"),
  (req, res, next) => {
    req.adminView = true;
    next();
  },
  getAllProducts
);

router.get(
  "/admin/:id",
  protect,
  authorize("admin"),
  (req, res, next) => {
    req.adminView = true;
    next();
  },
  getProductById
);

router.get("/:id", getProductById);

router.post(
  "/admin/upload-signature",
  protect,
  authorize("admin"),
  getUploadSignature
);

router.post(
  "/",
  protect,
  authorize("admin"),
  upload.array("images", 5),
  validate(createProductSchema),
  createProduct
);

router.patch(
  "/:id",
  protect,
  authorize("admin"),
  upload.array("images", 5),
  validate(updateProductSchema),
  updateProduct
);

router.delete(
  "/:id",
  protect,
  authorize("admin"),
  deleteProduct
);

module.exports = router;