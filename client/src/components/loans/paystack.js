const loadPaystack = () =>
  new Promise((resolve, reject) => {
    if (window.PaystackPop) return resolve();
    const script = document.createElement('script');
    script.src = 'https://js.paystack.co/v2/inline.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load the payment window. Check your connection.'));
    document.body.appendChild(script);
    return undefined;
  });

/** Opens Paystack for a transaction the server already created. */
export async function openPaystack(accessCode, handlers) {
  await loadPaystack();
  new window.PaystackPop().resumeTransaction(accessCode, handlers);
}