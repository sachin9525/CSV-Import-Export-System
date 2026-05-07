const express = require("express");
const router = express.Router();
const multer = require("multer");
const productController = require("../controllers/productController");
// const Product = require("../models/product");

// Multer Storage Setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "public/uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

// Routes
router.get("/", (req, res) => {
  res.render("home");
});

router.get("/upload", (req, res) => {
  res.render("upload");
});

// Handle Post Request from Frontend
router.post("/upload", upload.single("file"), productController.uploadCsv);

// GET /products with optional query parameters
router.get("/products", productController.getProducts);

module.exports = router;
