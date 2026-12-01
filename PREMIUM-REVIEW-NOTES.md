# Premium update review notes

This patch aligns the account page, PayPal checkout/verification, membership status, and client-side plan limits with one $4.99/month PREMIUM plan. Existing PLUS/PRO subscription records remain readable and verifiable when their legacy PayPal plan IDs are retained in Netlify environment variables.

## Important: FREE daily quota is not implemented here

The PDF/image tools in this project run in the visitor browser (`app.js` and the page scripts); the current project does not send each completed operation to a server processing endpoint. The current membership limit code only checks file size and batch count in the browser. It does not implement a tamper-resistant quota of 3 operations per day. A proper server-side daily quota needs a usage ledger in Supabase and a server authorization/reservation call before each tool operation, with a defined identity for visitors who are not signed in. Do not advertise the 3/day quota as server-enforced until that work is designed, integrated into every tool, and tested.

## Before production

1. Set `PAYPAL_PLAN_ID` to the exact plan ID created in the matching PayPal environment.
2. Keep `PAYPAL_MODE` aligned with that environment.
3. Keep old `PAYPAL_PLAN_PLUS` / `PAYPAL_PLAN_PRO` values only if old subscriptions must still be verified.
4. Run the updated `supabase/membership-schema.sql`.
5. Deploy and test checkout/verification using PayPal Sandbox before switching to Live.
