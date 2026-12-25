const admin = require('firebase-admin');

if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // Replaces escaped newlines with actual line breaks for Vercel
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
    console.log("Firebase Admin Initialized Successfully");
  } catch (initError) {
    console.error("Firebase Initialization Error:", initError.message);
  }
}

const db = admin.firestore();

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { customer, items, paymentIntentId, userId, total } = req.body;

    // Validation to prevent Firestore "undefined" errors
    if (!customer || !items || total === undefined) {
      return res.status(400).json({ error: 'Missing required order data (customer, items, or total)' });
    }

    const orderData = {
      userId: userId || 'guest',
      customerEmail: customer.email,
      shippingAddress: customer.address || 'N/A',
      items: items,
      totalAmount: total, // Now receiving the numeric value from Angular
      stripePaymentId: paymentIntentId,
      status: 'paid',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    // Save to the "orders" collection
    const orderRef = await db.collection('orders').add(orderData);
    
    res.status(200).json({ success: true, orderId: orderRef.id });
  } catch (error) {
    console.error('SERVER-SIDE ERROR:', error);
    res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
};