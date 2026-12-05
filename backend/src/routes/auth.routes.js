const express = require("express");
const router = express.Router();
const { 
  register,
  login,
  logout,
  getMe
 } = require("../controllers/auth.controller");
const { protect } = require("../middlewares/auth.middleware");



router.post("/register", (req, res, next) => {

  register(req, res, next);
});

router.post("/login", (req, res, next) => {

  login(req, res, next);
});

router.post("/logout", (req, res, next) => {
  console.log("LOGOUT ROUTE REACHED");
  next();
}, protect, logout);

router.get("/me", protect, getMe);


module.exports = router;