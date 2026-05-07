# CSV Import-Export System

A Node.js application to handle bulk product data management through CSV files. This system allows you to upload product catalogs, automatically normalize variants, store them in MongoDB, and export filtered data back to CSV.

## 🚀 Features

- **Bulk CSV Upload**: Upload large CSV files with product information.
- **Smart Normalization**: Merges rows with the same "Handle" into a single product with multiple variants (Color, Size, etc.).
- **MongoDB Integration**: Uses Mongoose for schema management and efficient "upsert" (update or insert) operations.
- **Filtering System**: Filter products by Color, Size, or Category via query parameters.
- **CSV Export**: Download filtered product data as a clean, structured CSV file.
- **Unit Testing**: Includes tests for core utility functions using Jest.

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB (Mongoose)
- **View Engine**: EJS
- **CSV Processing**: `csv-parser`, `json2csv`
- **File Upload**: `multer`
- **Testing**: `jest`

## 📁 Project Structure

```text
├── controllers/      # Business logic and CSV processing
├── models/           # Mongoose schemas
├── public/           # Static assets (CSS, JS, Uploads)
├── routes/           # API and Page routes
├── tests/            # Unit tests
├── views/            # EJS templates
├── app.js            # Entry point
└── package.json      # Dependencies and scripts
```

## ⚙️ Setup Instructions

1. **Prerequisites**: Ensure you have Node.js and MongoDB installed.
2. **Install Dependencies**:
   ```bash
   npm install
   ```
3. **Database Configuration**:
   The app connects to `mongodb://localhost:27017/myStore` by default. You can change this in `app.js`.
4. **Run the App**:
   ```bash
   npm start
   ```
5. **Access the App**:
   Open `http://localhost:3000` in your browser.

## 🧪 Running Tests

To run the unit tests:
```bash
npm test
```

## 🔗 API Endpoints

- `GET /`: Home page
- `GET /upload`: Upload page
- `POST /upload`: Handle CSV file upload
- `GET /products`: Get all products (JSON)
- `GET /products?format=csv`: Export products to CSV
- `GET /products?color=red&size=M`: Filter products by color and size
