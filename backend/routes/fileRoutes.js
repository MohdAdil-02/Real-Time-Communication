const express = require("express");
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Storage config - files saved with random names to avoid collisions/guessing
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, "..", "uploads")),
  filename: (req, file, cb) => {
    const uniqueName = crypto.randomBytes(16).toString("hex") + path.extname(file.originalname);
    cb(null, uniqueName);
  },
});

// Limit file size to 25MB, restrict a few risky extensions
const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const blocked = [".exe", ".bat", ".sh", ".msi"];
    if (blocked.includes(path.extname(file.originalname).toLowerCase())) {
      return cb(new Error("File type not allowed"));
    }
    cb(null, true);
  },
});

// @route  POST /api/files/upload  (protected)
router.post("/upload", protect, upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });

  res.json({
    fileName: req.file.originalname,
    url: `/uploads/${req.file.filename}`,
    size: req.file.size,
    uploadedBy: req.user.name,
  });
});

module.exports = router;
