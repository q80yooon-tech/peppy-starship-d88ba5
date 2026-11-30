
(() => {
  const $ = (id) => document.getElementById(id);

  const form = $('authForm');
  const recoveryForm = $('recoveryForm');
  const forms = $('authForms');
  const stateBox = $('accountState');
  const message = $('message');
  const submit = $('submitBtn');
  const emailInput = $('email');
  const passwordInput = $('password');

  let mode = 'signin';
  let client = null;
  let activeUser = null;

  function showMessage(text, type = 'info') {
    message.textContent = text;
    message.className = `message show ${type}`;
  }

  function setMode(next) {
    mode = next;

    $('tabSignin').classList.toggle('active', mode === 'signin');
    $('tabSignup').classList.toggle('active', mode === 'signup');

    submit.textContent =
      mode === 'signin' ? 'Sign in' : 'Create account';

    passwordInput.autocomplete =
      mode === 'signin' ? 'current-password' : 'new-password';

    message.className = 'message';
  }

  function renderSession(session) {
    activeUser = session?.user || null;

    if (activeUser) {
      forms.classList.add('hide');
      stateBox.classList.add('show');

      $('userEmail').textContent =
        activeUser.email || 'Signed-in user';

      loadMembership();
    } else {
      forms.classList.remove('hide');
      stateBox.classList.remove('show');

      $('membershipStatus').textContent =
        'Sign in to view your membership.';
    }
  }

  // --------------------------------------------------
  // 1. Load membership from Supabase
  // --------------------------------------------------

  async function loadMembership() {
    if (!activeUser || !client) return;

    const statusEl = $('membershipStatus');
    const planChoices = $('planChoices');
    const freePlanLink = $('freePlanLink');

    statusEl.textContent = 'Checking your membership…';

    try {
      const { data: rows, error } = await client
        .from('membership_subscriptions')
        .select(
          'tier,status,paypal_subscription_id,created_at,updated_at'
        )
        .eq('user_id', activeUser.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      const records = Array.isArray(rows) ? rows : [];

      const activeTiers = ['premium', 'plus', 'pro'];

      const activeRecord = records.find((row) => {
        const tier = String(row.tier || '').toLowerCase();
        const status = String(row.status || '').toLowerCase();

        return (
          status === 'active' &&
          activeTiers.includes(tier)
        );
      });

      const data = activeRecord || records[0] || null;

      if (!data) {
        statusEl.textContent =
          'FREE PLAN — No paid membership yet.';

        statusEl.className = 'free';
        planChoices.hidden = false;

        freePlanLink.textContent = 'Continue with Free Plan';

        return;
      }

      const status = String(
        data.status || 'pending'
      ).toLowerCase();

      const tier = String(
        data.tier || ''
      ).toLowerCase();

      const isActive =
        status === 'active' &&
        activeTiers.includes(tier);

      const displayTier = tier.toUpperCase();

      statusEl.textContent = isActive
        ? `${displayTier} MEMBERSHIP ACTIVE`
        : `${displayTier || 'PAID'} membership status: ${status.replace('_', ' ')}.`;

      statusEl.className = isActive ? 'active' : 'inactive';

      // Prevent another paid checkout while a membership is active.
      planChoices.hidden = isActive;

      freePlanLink.textContent = isActive
        ? 'Continue to Tools'
        : 'Continue with Free Plan';

    } catch (error) {
      statusEl.textContent =
        'Could not load membership status. Please refresh and try again.';

      showMessage(
        error.message || 'Could not load membership status.',
        'error'
      );
    }
  }

  // --------------------------------------------------
  // 2. Verify PayPal subscription after returning
  // --------------------------------------------------

  async function verifyReturnedSubscription() {
    const params = new URLSearchParams(location.search);

    if (params.get('subscription') !== 'success') {
      return;
    }

    const subscriptionId = params.get('subscription_id');

    if (!subscriptionId) {
      showMessage(
        'PayPal returned without a subscription ID. Please contact support.',
        'error'
      );

      return;
    }

    const {
      data: { session },
      error
    } = await client.auth.getSession();

    if (error) throw error;

    if (!session?.access_token) {
      showMessage(
        'Please sign in to verify your PayPal subscription.',
        'error'
      );

      return;
    }

    showMessage(
      'Payment received. Verifying your PREMIUM membership…',
      'info'
    );

    const response = await fetch(
      '/.netlify/functions/paypal-verify-subscription',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          subscription_id: subscriptionId
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || 'Could not verify your PayPal subscription.'
      );
    }

    if (
      result.tier !== 'premium' &&
      result.tier !== 'plus' &&
      result.tier !== 'pro'
    ) {
      throw new Error('Unexpected membership plan returned.');
    }

    if (result.status === 'active') {
      showMessage(
        'Your PREMIUM membership is now active. Welcome!',
        'success'
      );
    } else {
      showMessage(
        `Your PayPal subscription is currently ${result.status}. Membership activation is pending.`,
        'info'
      );
    }

    await loadMembership();

    // Remove the completed subscription parameters.
    params.delete('subscription');
    params.delete('subscription_id');

    const cleanUrl =
      `${location.pathname}${params.toString() ? `?${params}` : ''}`;

    history.replaceState({}, '', cleanUrl);
  }

  // --------------------------------------------------
  // 3. Start PREMIUM subscription
  // --------------------------------------------------

  async function startSubscription(button) {
    if (!client) return;

    if (!activeUser) {
      showMessage(
        'Please sign in before choosing PREMIUM.',
        'error'
      );

      return;
    }

    const {
      data: { session }
    } = await client.auth.getSession();

    if (!session?.access_token) {
      showMessage(
        'Please sign in again before choosing a plan.',
        'error'
      );

      return;
    }

    button.disabled = true;

    const oldText = button.textContent;

    button.textContent = 'Connecting to PayPal…';

    try {
      const response = await fetch(
        '/.netlify/functions/paypal-create-subscription',
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${session.access_token}`
          },
          body: JSON.stringify({
            tier: 'premium'
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || 'Could not start PayPal subscription.'
        );
      }

      if (!result.approval_url) {
        throw new Error(
          'PayPal did not return an approval link.'
        );
      }

      if (result.tier !== 'premium') {
        throw new Error(
          'Unexpected membership plan returned.'
        );
      }

      location.assign(result.approval_url);

    } catch (error) {
      showMessage(
        error.message || 'Could not connect to PayPal.',
        'error'
      );

      button.disabled = false;
      button.textContent = oldText;
    }
  }

  // --------------------------------------------------
  // 4. Initialize Supabase
  // --------------------------------------------------

  async function init() {
    try {
      const configResponse = await fetch(
        '/.netlify/functions/public-config',
        {
          cache: 'no-store'
        }
      );

      if (!configResponse.ok) {
        throw new Error(
          'Account service is not configured yet. Please try again later.'
        );
      }

      const config = await configResponse.json();

      if (!window.supabase?.createClient) {
        throw new Error(
          'The account library could not load. Refresh the page and try again.'
        );
      }

      client = window.supabase.createClient(
        config.url,
        config.publishableKey,
        {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
          }
        }
      );

      const { data, error } = await client.auth.getSession();

      if (error) throw error;

      renderSession(data.session);

      client.auth.onAuthStateChange((event, session) => {
        renderSession(session);

        if (event === 'PASSWORD_RECOVERY') {
          forms.classList.remove('hide');
          stateBox.classList.remove('show');

          form.hidden = true;
          recoveryForm.hidden = false;

          showMessage(
            'Choose a new password for your account.',
            'info'
          );
        }
      });

      // Handle PayPal return
      const params = new URLSearchParams(location.search);

      if (params.get('subscription') === 'cancelled') {
        showMessage(
          'PayPal approval was cancelled. No subscription was started.',
          'info'
        );

        params.delete('subscription');

        const cleanUrl =
          `${location.pathname}${params.toString() ? `?${params}` : ''}`;

        history.replaceState({}, '', cleanUrl);
      }

      if (params.has('error_description')) {
        params.delete('error_description');
        params.delete('subscription_id');

        const cleanUrl =
          `${location.pathname}${params.toString() ? `?${params}` : ''}`;

        history.replaceState({}, '', cleanUrl);
      }

      if (params.get('subscription') === 'success') {
        if (activeUser) {
          await verifyReturnedSubscription();
        } else {
          showMessage(
            'Please sign in to verify your PayPal membership.',
            'info'
          );
        }
      }

    } catch (error) {
      showMessage(
        error.message || 'Could not initialize account services.',
        'error'
      );

      submit.disabled = true;
    }
  }

  // --------------------------------------------------
  // 5. Authentication tabs
  // --------------------------------------------------

  $('tabSignin').addEventListener('click', () => {
    setMode('signin');
  });

  $('tabSignup').addEventListener('click', () => {
    setMode('signup');
  });

  // --------------------------------------------------
  // 6. PREMIUM buttons
  // --------------------------------------------------

  document.querySelectorAll('.plan-button').forEach((button) => {
    button.addEventListener('click', () => {
      startSubscription(button);
    });
  });

  // --------------------------------------------------
  // 7. Password recovery
  // --------------------------------------------------

  recoveryForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!client) return;

    try {
      const { error } = await client.auth.updateUser({
        password: $('newPassword').value
      });

      if (error) throw error;

      recoveryForm.hidden = true;
      form.hidden = false;

      showMessage(
        'Your password has been updated. You are signed in.',
        'success'
      );

    } catch (error) {
      showMessage(
        error.message || 'Could not update your password.',
        'error'
      );
    }
  });

  // --------------------------------------------------
  // 8. Sign in and create account
  // --------------------------------------------------

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!client) return;

    submit.disabled = true;
    submit.textContent = 'Please wait…';

    message.className = 'message';

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    try {
      if (mode === 'signup') {
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo:
              `${location.origin}/account.html`
          }
        });

        if (error) throw error;

        if (data.session) {
          showMessage(
            'Your account is ready and you are signed in.',
            'success'
          );
        } else {
          showMessage(
            'Account created. Check your email and click the confirmation link before signing in.',
            'success'
          );
        }

      } else {
        const { error } = await client.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        showMessage(
          'Signed in successfully.',
          'success'
        );
      }

    } catch (error) {
      showMessage(
        error.message || 'Something went wrong. Please try again.',
        'error'
      );

    } finally {
      submit.disabled = false;

      submit.textContent =
        mode === 'signin' ? 'Sign in' : 'Create account';
    }
  });

  // --------------------------------------------------
  // 9. Forgot password
  // --------------------------------------------------

  $('forgotBtn').addEventListener('click', async () => {
    if (!client) return;

    const email = emailInput.value.trim();

    if (!email) {
      showMessage(
        'Enter your email address first, then choose Forgot password.',
        'info'
      );

      return;
    }

    try {
      const { error } =
        await client.auth.resetPasswordForEmail(
          email,
          {
            redirectTo: `${location.origin}/account.html`
          }
        );

      if (error) throw error;

      showMessage(
        'If an account exists for this email, a password reset link has been sent.',
        'success'
      );

    } catch (error) {
      showMessage(
        error.message || 'Could not send the reset email.',
        'error'
      );
    }
  });

  // --------------------------------------------------
  // 10. Sign out
  // --------------------------------------------------

  $('signoutBtn').addEventListener('click', async () => {
    if (!client) return;

    const { error } = await client.auth.signOut();

    if (error) {
      showMessage(error.message, 'error');
    } else {
      showMessage(
        'You have signed out.',
        'success'
      );
    }
  });

  // Start application
  init();

})();
