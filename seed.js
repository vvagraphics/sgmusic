// seed.js
const path = require('path');
const admin = require('firebase-admin');
const fs = require('fs');

// 1. Point this to your downloaded Firebase Admin key JSON file
const serviceAccount = require('./firebase-admin-key.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// 2. Read the products from your JSON file
const productsRaw = fs.readFileSync('./products.json');
const products = JSON.parse(productsRaw);

async function seedDatabase() {
  console.log(`Starting bulk upload of ${products.length} products to Firestore...`);
  const batch = db.batch();

  products.forEach(product => {
    // We use the product.id from the JSON as the document ID to prevent duplicates
    // on subsequent runs.
    const docRef = db.collection('products').doc(product.id);
    batch.set(docRef, product);
  });

  try {
    await batch.commit();
    console.log('Successfully uploaded all products to Firestore!');
  } catch (error) {
    console.error('Error uploading to Firestore:', error);
  }
}

seedDatabase();