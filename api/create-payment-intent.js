const Stripe = require('stripe');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ userError: 'Method Not Allowed. Please use POST.' });
  }

  try {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      console.error("CRITICAL: STRIPE_SECRET_KEY is missing from the .env file.");
      return res.status(500).json({ userError: 'Payment gateway misconfiguration.' });
    }

    const stripe = Stripe(secretKey);
    const { total, isGuest, email } = req.body;

    // Safety Catch: Stripe will crash if you try to charge $0 or less.
    if (!total || total <= 0) {
      return res.status(400).json({ userError: 'Your cart total must be greater than zero to proceed.' });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(total * 100), 
      currency: 'usd',
      receipt_email: email || undefined,
      automatic_payment_methods: { enabled: true },
      metadata: { isGuest: String(isGuest) }
    });

    res.status(200).json({ clientSecret: paymentIntent.client_secret });

  } catch (error) {
    // Keep technical errors in the Vercel logs
    console.error('--- STRIPE SERVER ERROR ---', error.message);
    
    // Send a friendly, non-technical error to the customer
    res.status(500).json({ 
      userError: 'Our payment provider is currently experiencing issues. Please try again in a moment.' 
    });
  }
};