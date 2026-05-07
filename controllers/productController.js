const fs = require("fs");
const csv = require("csv-parser");
const Product = require("../models/product");
const {
  normalizeCsvRow,
  mergeProductRows,
  buildQuery,
  normalizeProductForExport,
  buildExportCsv,
} = require("./productUtils");

exports.uploadCsv = (req, res) => {
  if (!req.file) return res.status(400).send("Koi file upload nahi ki gayi.");

  const productMap = {};
  let invalidRows = 0;
  let totalRows = 0;

  fs.createReadStream(req.file.path)
    .pipe(csv())
    .on("data", (row) => {
      totalRows += 1;
      const normalized = normalizeCsvRow(row);
      if (!normalized) {
        invalidRows += 1;
        return;
      }

      const existing = productMap[normalized.handle];
      productMap[normalized.handle] = existing
        ? mergeProductRows(existing, normalized)
        : normalized;
    })
    .on("end", async () => {
      try {
        const finalData = Object.values(productMap);
        if (finalData.length === 0) {
          return res.status(400).send("Koi valid product data nahi mila. Title aur Handle required hain.");
        }

        let insertedCount = 0;
        let updatedCount = 0;

        // Use upsert to handle both new and existing products
        for (const product of finalData) {
          const result = await Product.updateOne(
            { handle: product.handle },
            { $set: product },
            { upsert: true }
          );
          if (result.upsertedId) {
            insertedCount++;
          } else if (result.modifiedCount > 0) {
            updatedCount++;
          }
        }

        fs.unlinkSync(req.file.path);

        res.send(`
          <h1>Success!</h1>
          <p>New products: ${insertedCount}</p>
          <p>Updated products: ${updatedCount}</p>
          <p>Invalid rows skipped: ${invalidRows} / ${totalRows}</p>
          <a href=\"/upload\">Wapas jayein</a>
        `);
      } catch (err) {
        res.status(500).send("DB Error: " + err.message);
      }
    });
};



exports.getProducts = async (req, res) => {
  try {
    const { color, size, category, format } = req.query;
    const query = buildQuery({ color, size, category });
    const products = await Product.find(query).lean();

    const normalizedProducts = products
      .map((product) => normalizeProductForExport(product, { color, size }))
      .filter((product) => {
        if (!color && !size) return true;
        return product.variants && product.variants.length > 0;
      });
      // console.log(normalizedProducts)
    if (format === "csv") {
      const csvContent = buildExportCsv(normalizedProducts);
      const filePath = "public/getdata/filtered_products.csv";
      fs.writeFileSync(filePath, csvContent);
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=\"filtered_products.csv\"");
      return res.send(csvContent);
    }

    return res.json(normalizedProducts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
