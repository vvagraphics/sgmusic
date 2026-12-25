#!/bin/bash

# 1. Create the directory
mkdir -p src/environments

# 2. Create the "Dummy" development file (keeps TypeScript happy)
echo "export const environment = { 
  production: false, 
  stripePublicKey: '', 
  ticketmasterApiKey: '', 
  YOUR_TICKETMASTER_DEV_KEY: '', 
  GUARDIAN_API_KEY: '', 
  YOUR_GEMINI_API_KEY: '', 
  YOUR_POLLINATION_API_KEY: '', 
  firebaseConfig: {} 
};" > src/environments/environment.ts

# 3. Inject the real keys into the production file
# Note: Ensure these variable names match what you saved in Vercel
sed -i "s|STRIPE_PK_PLACEHOLDER|${STRIPE_PUBLIC_KEY}|g" src/environments/environment.prod.ts
sed -i "s|TM_API_PLACEHOLDER|${TICKETMASTER_API_KEY}|g" src/environments/environment.prod.ts
sed -i "s|TM_DEV_PLACEHOLDER|${YOUR_TICKETMASTER_DEV_KEY}|g" src/environments/environment.prod.ts
sed -i "s|GUARDIAN_PLACEHOLDER|${GUARDIAN_API_KEY}|g" src/environments/environment.prod.ts
sed -i "s|GEMINI_PLACEHOLDER|${GEMINI_API_KEY}|g" src/environments/environment.prod.ts
sed -i "s|POLLINATION_PLACEHOLDER|${POLLINATION_API_KEY}|g" src/environments/environment.prod.ts
sed -i "s|FIREBASE_KEY_PLACEHOLDER|${FIREBASE_API_KEY}|g" src/environments/environment.prod.ts