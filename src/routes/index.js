const express = require("express");
const router = express.Router();
const profileRoutes = require("./profile.routes");
const licenseTokenRoutes = require("./licenseToken.routes");

router.use("/auth", require("./auth.routes"));
router.use("/services", require("./service.routes"));
router.use("/doctors", require("./doctor.routes"));
router.use("/articles", require("./article.routes"));
router.use("/contacts", require("./contact.routes"));
router.use("/licenses", require("./license.routes"));
router.use("/profile", profileRoutes);
router.use("/license-tokens", licenseTokenRoutes);
router.use("/uploads", require("./upload.routes"));
router.use("/homepage", require("./homepage.routes"));

router.get("/health", (req, res) =>
  res.json({ success: true, message: "API is healthy", timestamp: new Date() }),
);

module.exports = router;
