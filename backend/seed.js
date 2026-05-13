const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Product = require('./models/Product');
const User = require('./models/User');

dotenv.config();

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/lalashop';
const CSV_PATH = path.join(__dirname, '..', 'product.csv');

async function seed() {
    console.log('Seed process started...');

    const products = [];
    console.log('Reading CSV from:', CSV_PATH);

    fs.createReadStream(CSV_PATH)
        .pipe(csv())
        .on('data', (row) => {
            let priceStr = row['Price'] || '0';
            let cleanPrice = parseFloat(priceStr.replace(/[^\d.-]/g, ''));
            if (isNaN(cleanPrice)) cleanPrice = 0;

            products.push({
                _id: `prod_${Date.now()}_${products.length}`,
                name: row['Product Name'],
                description: row['Description'] || row['Product Name'],
                price: cleanPrice,
                category: 'other',
                images: [row['Image']],
                stock: 100,
                approvalStatus: 'approved',
                isActive: true
            });
        })
        .on('end', async () => {
            console.log(`Parsed ${products.length} products.`);

            // Save to local JSON for zero-config fallback
            const JSON_PATH = path.join(__dirname, '..', 'products.json');
            fs.writeFileSync(JSON_PATH, JSON.stringify(products, null, 2));
            console.log('Saved to local JSON backup.');

            try {
                console.log('Connecting to:', MONGO_URI);
                // Short timeout for local connect
                await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
                console.log('Connected to MongoDB');

                // 1. Ensure an admin user exists to be the seller
                let admin = await User.findOne({ role: 'admin' });
                if (!admin) {
                    console.log('Creating default admin user...');
                    admin = new User({
                        name: 'System Admin',
                        email: 'admin@lalashop.com',
                        password: 'adminpassword123',
                        role: 'admin',
                        approvalStatus: 'approved'
                    });
                    await admin.save();
                }

                console.log('Clearing existing products...');
                await Product.deleteMany({});

                // Add seller ID to products before inserting to DB
                products.forEach(p => p.seller = admin._id);

                const chunkSize = 100;
                for (let i = 0; i < products.length; i += chunkSize) {
                    const chunk = products.slice(i, i + chunkSize);
                    await Product.insertMany(chunk);
                    console.log(`Inserted ${i + chunk.length}/${products.length} products into DB...`);
                }
                console.log('Seeding to DB successful!');
                process.exit(0);
            } catch (err) {
                console.error('MongoDB error:', err.message);
                console.log('Application will use products.json as fallback.');
                process.exit(0);
            }
        });
}

seed();
