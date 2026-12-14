
const json = (statusCode, body) => ({
  statusCode,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  },
  body: JSON.stringify(body),
});

// --------------------------------------------------
// Environment variables
// --------------------------------------------------

function required(name) {
  const value = process.env[name];

  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(
      `Missing environment variable: ${name}`
    );
  }

  return value.trim();
}

// --------------------------------------------------
// Header helper
// --------------------------------------------------

function getHeader(headers, name) {
  const key = Object.keys(headers || {}).find(
    (item) => item.toLowerCase() === name.toLowerCase()
  );

  return key ? headers[key] : null;
}

// --------------------------------------------------
// PayPal configuration
// --------------------------------------------------

function paypalBase() {
  const mode = required('PAYPAL_MODE').toLowerCase();

  if (mode === 'sandbox') {
    return 'https://api-m.sandbox.paypal.com';
  }

  if (mode === 'live') {
    return 'https://api-m.paypal.com';
  }

  throw new Error(
    'PAYPAL_MODE must be sandbox or live'
  );
}

// --------------------------------------------------
// PayPal access token
// --------------------------------------------------

async function paypalAccessToken() {
  const client = required('PAYPAL_CLIENT_ID');
  const secret = required('PAYPAL_CLIENT_SECRET');

  const credentials = Buffer.from(
    `${client}:${secret}`
  ).toString('base64');

  const response = await fetch(
    `${paypalBase()}/v1/oauth2/token`,
    {
      method: 'POST',
      headers: {
        authorization: `Basic ${credentials}`,
        'content-type': 'application/x-www-form-urlencoded',
        accept: 'application/json',
      },
      body: 'grant_type=client_credentials',
    }
  );

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(
      `Invalid response from PayPal (${response.status})`
    );
  }

  if (!response.ok || !data.access_token) {
    throw new Error(
      `PayPal token request failed (${response.status})`
    );
  }

  return data.access_token;
}

// --------------------------------------------------
// Supabase authenticated user
// --------------------------------------------------

async function supabaseUserFromRequest(event) {
  const auth = getHeader(
    event?.headers,
    'authorization'
  ) || '';

  if (
    typeof auth !== 'string' ||
    !auth.startsWith('Bearer ')
  ) {
    return null;
  }

  const token = auth.slice(7).trim();

  if (!token) {
    return null;
  }

  const supabaseUrl = required(
    'SUPABASE_URL'
  ).replace(/\/+$/, '');

  const publishableKey = required(
    'SUPABASE_PUBLISHABLE_KEY'
  );

  const response = await fetch(
    `${supabaseUrl}/auth/v1/user`,
    {
      method: 'GET',
      headers: {
        apikey: publishableKey,
        authorization: `Bearer ${token}`,
        accept: 'application/json',
      },
    }
  );

  if (!response.ok) {
    return null;
  }

  let user;

  try {
    user = await response.json();
  } catch {
    return null;
  }

  if (
    !user ||
    typeof user.id !== 'string' ||
    !user.id
  ) {
    return null;
  }

  return user;
}

// --------------------------------------------------
// Supabase admin access
// --------------------------------------------------

async function supabaseAdmin(path, options = {}) {
  if (
    typeof path !== 'string' ||
    !path.trim()
  ) {
    throw new Error(
      'Invalid Supabase request path.'
    );
  }

  const secretKey = required(
    'SUPABASE_SECRET_KEY'
  );

  const supabaseUrl = required(
    'SUPABASE_URL'
  ).replace(/\/+$/, '');

  const cleanPath = path.replace(/^\/+/, '');

  const response = await fetch(
    `${supabaseUrl}/rest/v1/${cleanPath}`,
    {
      ...options,

      headers: {
        ...(options.headers || {}),

        // Never allow request options to replace
        // the server-side Supabase secret key.
        apikey: secretKey,

        'content-type': 'application/json',
        accept: 'application/json',
      },
    }
  );

  const body = await response.text();

  if (!response.ok) {
    console.error(
      'Supabase request failed:',
      response.status,
      cleanPath
    );

    throw new Error(
      `Supabase request failed (${response.status})`
    );
  }

  if (!body) {
    return null;
  }

  try {
    return JSON.parse(body);
  } catch {
    throw new Error(
      'Supabase returned an invalid response.'
    );
  }
}

// --------------------------------------------------
// Export shared functions
// --------------------------------------------------

export {
  json,
  required,
  paypalBase,
  paypalAccessToken,
  supabaseUserFromRequest,
  supabaseAdmin,
};
