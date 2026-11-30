
import {
  json,
  required,
  paypalBase,
  paypalAccessToken,
  supabaseUserFromRequest,
  supabaseAdmin,
} from './_shared.mjs';

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return json(405, {
      error: 'Method not allowed',
    });
  }

  try {
    // 1. Verify signed-in user
    const user = await supabaseUserFromRequest(event);

    if (!user?.id) {
      return json(401, {
        error: 'Please sign in first.',
      });
    }

    // 2. Parse request
    let payload;

    try {
      payload = JSON.parse(event.body || '{}');
    } catch {
      return json(400, {
        error: 'Invalid request body.',
      });
    }

    // 3. New memberships use PREMIUM only.
    // Legacy PLUS and PRO subscriptions remain untouched.

    if (
      payload.tier &&
      String(payload.tier).toLowerCase() !== 'premium'
    ) {
      return json(400, {
        error: 'Only the PREMIUM membership is available for new subscriptions.',
        available_tier: 'premium',
      });
    }

    const tier = 'premium';

    // 4. Select the configured PREMIUM PayPal plan
    const planId = required('PAYPAL_PLAN_PREMIUM').trim();

    const siteUrl = required('SITE_URL').replace(/\/+$/, '');

    // 5. Get PayPal access token
    const token = await paypalAccessToken();

    // 6. Create subscription in PayPal
    const response = await fetch(
      `${paypalBase()}/v1/billing/subscriptions`,
      {
        method: 'POST',
        headers: {
          authorization: `Bearer ${token}`,
          'content-type': 'application/json',
          accept: 'application/json',
          prefer: 'return=representation',
        },
        body: JSON.stringify({
          plan_id: planId,
          custom_id: user.id,

          application_context: {
            brand_name: 'Pink PDF Plus',
            locale: 'en-US',
            user_action: 'SUBSCRIBE_NOW',

            payment_method: {
              payer_selected: 'PAYPAL',
              payee_preferred: 'IMMEDIATE_PAYMENT_REQUIRED',
            },

            return_url:
              `${siteUrl}/account.html?subscription=success`,

            cancel_url:
              `${siteUrl}/account.html?subscription=cancelled`,
          },
        }),
      }
    );

    const paypalData = await response.json();

    if (!response.ok) {
      console.error(
        'PayPal subscription creation failed:',
        response.status
      );

      return json(502, {
        error: 'PayPal could not create the subscription.',
        paypal_status_code: response.status,
      });
    }

    // 7. Validate PayPal response
    const subscriptionId = paypalData.id;

    if (
      typeof subscriptionId !== 'string' ||
      !/^I-[A-Z0-9]+$/i.test(subscriptionId)
    ) {
      return json(502, {
        error: 'PayPal returned an invalid subscription ID.',
      });
    }

    const approvalLink = (paypalData.links || []).find(
      (link) =>
        link.rel === 'approve' &&
        link.method === 'GET'
    );

    if (!approvalLink?.href) {
      return json(502, {
        error: 'PayPal did not return an approval URL.',
      });
    }

    // 8. Save pending PREMIUM subscription in Supabase
    const savedSubscription = await supabaseAdmin(
      'membership_subscriptions',
      {
        method: 'POST',
        headers: {
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
          user_id: user.id,
          paypal_subscription_id: subscriptionId,
          paypal_plan_id: planId,
          tier: 'premium',
          status: 'pending',
        }),
      }
    );

    if (
      !Array.isArray(savedSubscription) ||
      savedSubscription.length === 0
    ) {
      console.error(
        'Subscription was created in PayPal but not confirmed in Supabase.'
      );

      return json(500, {
        error: 'PayPal created the subscription, but saving it in the database failed. Please contact support before trying again.',
        subscription_id: subscriptionId,
        database_saved: false,
      });
    }

    // 9. Return approval URL to account.js
    return json(200, {
      success: true,
      tier: 'premium',
      subscription_id: subscriptionId,
      approval_url: approvalLink.href,
      status: 'pending',
      database_saved: true,
    });

  } catch (error) {
    console.error(
      'PayPal subscription creation error:',
      error.message
    );

    return json(500, {
      error: 'Could not create the PREMIUM subscription.',
    });
  }
};
