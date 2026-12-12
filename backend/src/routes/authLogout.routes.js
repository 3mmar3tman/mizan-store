const express = require("express");

const { logout } = require("../controllers/auth.controller");

const router = express.Router();

// Clearing a cookie never needs the database. Keeping this route outside the
// ensureDB-protected auth router means a database outage cannot trap users in
// a session.
router.post("/logout", logout);

module.exports = router;
