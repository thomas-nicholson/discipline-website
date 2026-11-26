(() => {
  'use strict';

  const form = document.getElementById('waitlist-form');
  if (!form) return;
  const email = document.getElementById('email');
  const button = document.getElementById('waitlist-submit');
  const status = document.getElementById('waitlist-status');
  const title = document.getElementById('status-title');
  const message = document.getElementById('status-message');
  const javascriptNote = document.getElementById('javascript-note');
  if (!email || !button || !status || !title || !message || !javascriptNote) return;
  if (!window.fetch || !window.AbortController) {
    javascriptNote.textContent = 'This browser can’t submit the form. Please use a current browser or contact Support.';
    return;
  }

  const endpoint = 'https://clarity-api.tjagent.cc/discipline/v1/waitlist';
  const deadlineMs = 12000;
  let pending = false;
  let joined = false;

  function showStatus(state, heading, detail, focusTarget = status) {
    form.dataset.state = state;
    title.textContent = heading;
    message.textContent = detail;
    focusTarget.focus({ preventScroll: true });
  }

  email.addEventListener('input', () => {
    email.removeAttribute('aria-invalid');
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || joined) return;
    email.value = email.value.trim();
    if (!email.checkValidity() || email.value.length > 254) {
      email.setAttribute('aria-invalid', 'true');
      showStatus('error', 'Check your email.', 'Enter a valid email address to join.', email);
      return;
    }

    pending = true;
    email.readOnly = true;
    button.disabled = true;
    button.textContent = 'Joining…';
    form.dataset.state = 'loading';
    form.setAttribute('aria-busy', 'true');
    title.textContent = '';
    message.textContent = 'Sending your signup…';
    const controller = new AbortController();
    let timer;

    try {
      // Race the entire operation: both headers and JSON body have one deadline.
      // The timer still settles the UI if an implementation ignores abort.
      const operation = (async () => {
        const response = await fetch(endpoint, {
          method: 'POST',
          mode: 'cors',
          credentials: 'omit',
          redirect: 'error',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ email: email.value, source: 'discipline', consent: true, website: '' }),
          signal: controller.signal,
        });
        // Explicit rejection statuses do not depend on a parseable body.
        if (response.status === 400 || response.status === 429) return { status: response.status };
        const body = await response.json();
        return { status: response.status, body };
      })();
      const result = await Promise.race([
        operation,
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            reject(new Error('Signup deadline exceeded'));
            controller.abort();
          }, deadlineMs);
        }),
      ]);

      if (result.status === 200 && result.body && result.body.accepted === true) {
        joined = true;
        button.textContent = 'Joined waitlist';
        showStatus('success', 'You’re on the list.', 'We’ll email you when Discipline is ready.');
      } else if (result.status === 400) {
        email.setAttribute('aria-invalid', 'true');
        showStatus('error', 'Check your email.', 'Check the email address and try again.', email);
      } else if (result.status === 429) {
        showStatus('error', 'Please wait.', 'Too many attempts. Please wait a few minutes, then try again.');
      } else {
        throw new Error('Signup not confirmed');
      }
    } catch {
      showStatus('error', 'Signup not confirmed.', 'We couldn’t confirm your signup. You may have been added. Try again or contact Support.');
    } finally {
      clearTimeout(timer);
      pending = false;
      form.removeAttribute('aria-busy');
      email.readOnly = joined;
      button.disabled = joined;
      if (!joined) button.textContent = 'Join waitlist';
    }
  });

  // Default HTML is fail-closed, including implicit keyboard submissions.
  email.disabled = false;
  button.disabled = false;
  javascriptNote.hidden = true;
})();
