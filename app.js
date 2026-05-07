const express = require('express');
const mongoose = require('mongoose');
const productRoutes = require('./routes/productRoutes');

const app = express();
mongoose.connect('mongodb://localhost:27017/myStore')
.then(() => console.log("DB Connected"))
.catch((err) => console.log("Error :", err))

app.set('view engine', 'ejs');
app.use(express.static('public'));

app.use('/', productRoutes);

app.listen(3000, () => console.log(`Server running on  http://localhost:3000`));