window.DIRA_PAYMENT = {
  number: '0794940193',
  name: 'YOUR M-PESA NAME',
};

(() => {
  const phoneErrorMessage = 'Enter a valid Kenyan mobile number, such as 07XX XXX XXX, 01XX XXX XXX, 2547… or +2541….';
  const codeErrorMessage = 'Enter a valid M-Pesa transaction code (8–20 letters or numbers).';

  function normalizeKenyanPayerPhone(value) {
    const digits = value.replace(/\D/g, '');
    const normalized = digits.startsWith('0') && digits.length === 10
      ? `254${digits.slice(1)}`
      : digits.startsWith('254') && digits.length === 12
        ? digits
        : '';
    return /^254[17]\d{8}$/.test(normalized) ? normalized : '';
  }

  function normalizeMpesaCode(value) {
    return value.trim().toUpperCase();
  }

  function isValidMpesaCode(value) {
    return /^[A-Z0-9]{8,20}$/.test(value);
  }

  function isRecipientPhone(phone, recipientNumber) {
    return phone === normalizeKenyanPayerPhone(recipientNumber);
  }

  function recipientPhoneErrorMessage(number) {
    return `${number} is the DIRA PULSE recipient number. Enter the payer’s own M-Pesa mobile number instead.`;
  }

  window.DIRAPaymentValidation = Object.freeze({
    normalizeKenyanPayerPhone,
    normalizeMpesaCode,
    isValidMpesaCode,
    isRecipientPhone,
    phoneErrorMessage,
    codeErrorMessage,
    recipientPhoneErrorMessage,
  });
})();

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-pay-number]').forEach((element) => {
    element.textContent = window.DIRA_PAYMENT.number;
  });
  document.querySelectorAll('[data-pay-name]').forEach((element) => {
    element.textContent = window.DIRA_PAYMENT.name;
  });

  const resetTimers = new WeakMap();
  document.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-copy-number]');
    if (!button) return;

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard access is unavailable in this browser.');
      }
      await navigator.clipboard.writeText(window.DIRA_PAYMENT.number);
      button.textContent = 'Copied ✓';
    } catch (error) {
      console.error('Could not copy the M-Pesa number:', error);
      button.textContent = 'Copy failed';
    }

    window.clearTimeout(resetTimers.get(button));
    resetTimers.set(button, window.setTimeout(() => {
      button.textContent = 'Copy number';
    }, 2000));
  });
}, { once: true });
