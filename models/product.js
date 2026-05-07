const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: "" },
    vendor: { type: String, default: "" },
    productType: { type: String, default: "" },
    handle: { type: String, required: true, unique: true, trim: true },
    tags: { type: [String], default: [] },
    status: { type: String, default: "active" },
    options: [{ name: String, values: [String] }],
    variants: [
      {
        title: { type: String, default: "" },
        price: { type: Number, required: true, min: 0, default: 0 },
        compareAtPrice: { type: Number, min: 0 },
        sku: { type: String, default: "" },
        options: {
          color: { type: String, default: "" },
          size: { type: String, default: "" },
        },
        inventory: {
          quantity: { type: Number, required: true, min: 0, default: 0 },
        },
      },
    ],
    images: [{ src: String }],
  },
  { timestamps: false },
);

productSchema.index({ productType: 1 });
productSchema.index({ tags: 1 });
productSchema.index({ 'variants.options.color': 1 });

module.exports = mongoose.model("Product", productSchema);
