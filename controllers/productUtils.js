const { Parser } = require("json2csv");

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeCsvRow(row) {
  const handle = row.Handle || row.handle;
  const title = row.Title || row.title;
  if (!handle || !title) return null;

  // Handle both original format and exported CSV format
  const price = parseFloat(
    row["Variant Price"] ||
      row["Variant_Price"] ||
      row.variant_price ||
      row.price ||
      "",
  );
  const quantity = parseInt(
    row["Variant Inventory Qty"] ||
      row["Variant_Inventory_Qty"] ||
      row.variant_inventory_qty ||
      row.quantity ||
      "0",
    10,
  );
  if (!Number.isFinite(price)) return null;

  const variant = {
    title: row["Variant Title"] || row.variant_title || row.variantTitle || "",
    price,
    compareAtPrice:
      parseFloat(
        row["Variant Compare At Price"] ||
          row.variant_compare_at_price ||
          row.compareAtPrice ||
          "",
      ) || undefined,
    sku: row["Variant SKU"] || row.variant_sku || row.sku || "",
    options: {
      size:
        row["Option1 Value"] ||
        row.option1Value ||
        row.option1_value ||
        row.size ||
        "",
      color:
        row["Option2 Value"] ||
        row.option2Value ||
        row.option2_value ||
        row.color ||
        "",
    },
    inventory: {
      quantity: Number.isFinite(quantity) && quantity >= 0 ? quantity : 0,
    },
  };

  // Handle tags - can be comma-separated string or already formatted
  let tags = [];
  if (row.Tags) {
    tags = row.Tags.split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
  }

  // Handle images - can be comma-separated URLs or already formatted
  const images = [];
  const imageSrc =
    row["Image Src"] ||
    row.image_src ||
    row.imageSrc ||
    row.image ||
    row.images ||
    "";
  if (imageSrc) {
    imageSrc.split(",").forEach((src) => {
      const trimmedSrc = src.trim();
      if (trimmedSrc) images.push({ src: trimmedSrc });
    });
  }

  return {
    handle,
    title,
    description: row["Body (HTML)"] || row.body_html || row.description || "",
    vendor: row.Vendor || row.vendor || "",
    productType: row["Product Type"] || row.productType || "",
    tags,
    status: row.status || "active",
    options: [],
    variants: [variant],
    images,
  };
}

function mergeProductRows(existing, incoming) {
  if (!existing || !incoming) return existing || incoming;
  existing.tags = Array.from(
    new Set([...(existing.tags || []), ...(incoming.tags || [])]),
  );
  existing.images = [
    ...(existing.images || []),
    ...(incoming.images || []),
  ].filter(
    (img, index, arr) =>
      img && img.src && arr.findIndex((item) => item.src === img.src) === index,
  );
  existing.variants = [
    ...(existing.variants || []),
    ...(incoming.variants || []),
  ];
  return existing;
}

function buildQuery({ color, size, category }) {
  const query = {};
  if (category) {
    query.productType = {
      $regex: new RegExp(`^${escapeRegExp(category)}$`, "i"),
    };
  }
  if (color || size) {
    const elemMatch = {};
    if (color)
      elemMatch["options.color"] = {
        $regex: new RegExp(`^${escapeRegExp(color)}$`, "i"),
      };
    if (size)
      elemMatch["options.size"] = {
        $regex: new RegExp(`^${escapeRegExp(size)}$`, "i"),
      };
    query.variants = { $elemMatch: elemMatch };
  }
  return query;
}

function stripInternalIds(value) {
  if (Array.isArray(value)) {
    return value.map(stripInternalIds);
  }
  if (value && typeof value === "object") {
    const result = {};
    for (const key of Object.keys(value)) {
      if (key === "_id" || key === "__v") continue;
      result[key] = stripInternalIds(value[key]);
    }
    return result;
  }
  return value;
}

function variantMatches(variant, { color, size }) {
  if (!variant || !variant.options) return false;
  if (
    color &&
    !(variant.options.color || "")
      .toString()
      .match(new RegExp(`^${escapeRegExp(color)}$`, "i"))
  )
    return false;
  if (
    size &&
    !(variant.options.size || "")
      .toString()
      .match(new RegExp(`^${escapeRegExp(size)}$`, "i"))
  )
    return false;
  return true;
}

function normalizeProductForExport(product, filters = {}) {
  const normalized = stripInternalIds(product);
  normalized.tags = Array.isArray(normalized.tags) ? normalized.tags : [];
  normalized.images = Array.isArray(normalized.images)
    ? normalized.images.map((img) => ({ src: img.src || "" }))
    : [];
  normalized.options = Array.isArray(normalized.options)
    ? normalized.options
    : [];
  normalized.variants = Array.isArray(normalized.variants)
    ? normalized.variants.map((variant) => ({
        title: variant.title || "",
        price: variant.price != null ? Number(variant.price) : 0,
        compareAtPrice:
          variant.compareAtPrice != null
            ? Number(variant.compareAtPrice)
            : undefined,
        sku: variant.sku || "",
        options: {
          color: variant.options?.color || "",
          size: variant.options?.size || "",
        },
        inventory: {
          quantity:
            variant.inventory?.quantity != null
              ? Number(variant.inventory.quantity)
              : 0,
        },
      }))
    : [];

  if (filters.color || filters.size) {
    normalized.variants = normalized.variants.filter((variant) =>
      variantMatches(variant, filters),
    );
  }

  return normalized;
}

function buildExportCsv(products) {
  const rows = [];
  products.forEach((product) => {
    const tags = Array.isArray(product.tags) ? product.tags.join(", ") : "";
    const images = Array.isArray(product.images)
      ? product.images.map((img) => img.src).join(", ")
      : "";
    product.variants.forEach((variant) => {
      rows.push({
        title: product.title,
        description: product.description,
        vendor: product.vendor,
        productType: product.productType,
        handle: product.handle,
        status: product.status,
        tags,
        "Image Src": images,
        variantTitle: variant.title,
        color: variant.options.color,
        size: variant.options.size,
        price: variant.price,
        compareAtPrice: variant.compareAtPrice || "",
        sku: variant.sku,
        quantity: variant.inventory.quantity,
      });
    });
  });
  const parser = new Parser({
    fields: [
      "title",
      "description",
      "vendor",
      "productType",
      "handle",
      "status",
      "tags",
      "Image Src",
      "variantTitle",
      "color",
      "size",
      "price",
      "compareAtPrice",
      "sku",
      "quantity",
    ],
  });
  return parser.parse(rows);
}

module.exports = {
  normalizeCsvRow,
  mergeProductRows,
  buildQuery,
  normalizeProductForExport,
  buildExportCsv,
};
