(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function setStatus(element, message, state = '') {
    if (!element) return;
    element.textContent = message;
    element.dataset.state = state;
  }

  function updateServiceDirectory() {
    const search = $('#service-search');
    const result = $('#service-results');
    const cards = $$('[data-service-card]');
    const filterButtons = $$('.service-filter');
    if (!search || !result || !cards.length || !filterButtons.length) return;

    let activeCategory = 'all';
    const update = () => {
      const query = search.value.trim().toLocaleLowerCase();
      let visible = 0;
      for (const card of cards) {
        const categoryMatches = activeCategory === 'all' || card.dataset.serviceCategory === activeCategory;
        const searchText = `${card.dataset.serviceSearch || ''} ${card.textContent}`.toLocaleLowerCase();
        const searchMatches = !query || searchText.includes(query);
        card.hidden = !(categoryMatches && searchMatches);
        if (!card.hidden) visible += 1;
      }
      result.textContent = visible === 0
        ? 'No services match your search. Try another term or choose All.'
        : `${visible} ${visible === 1 ? 'service' : 'services'} shown`;
    };

    search.addEventListener('input', update);
    for (const button of filterButtons) {
      button.addEventListener('click', () => {
        activeCategory = button.dataset.serviceFilter || 'all';
        for (const filter of filterButtons) {
          const isActive = filter === button;
          filter.classList.toggle('is-active', isActive);
          filter.setAttribute('aria-pressed', String(isActive));
        }
        update();
      });
    }

    for (const link of $$('[data-service-inquiry]')) {
      const card = link.closest('[data-service-card]');
      const service = $('h3', card)?.textContent.trim() || 'a DIRA PULSE service';
      const category = $('.service-card-kicker', card)?.textContent.trim();
      const message = `Hi DIRA PULSE, I'm interested in ${service}${category ? ` (${category})` : ''}. Please share the next steps and any applicable pricing.`;
      link.href = `https://wa.me/254742562742?text=${encodeURIComponent(message)}`;
    }

    update();
  }

  function initializePlatformToolLinks() {
    const status = $('#service-action-status');
    for (const button of $$('[data-platform-tool]')) {
      button.addEventListener('click', async () => {
        try {
          if (!window.DIRATools?.openTool) {
            throw new Error('The digital tools are still loading. Please try again in a moment.');
          }
          await window.DIRATools.openTool(button.dataset.platformTool);
          setStatus(status, '');
        } catch (error) {
          console.error('Could not open service tool:', error);
          setStatus(status, error.message || 'This tool could not be opened. Please try again.', 'error');
        }
      });
    }
  }

  function initializeHeroRotation() {
    const highlight = $('#hero-highlight');
    if (!highlight || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const phrases = [
      'with everyday services.',
      'with creative, 3D and web projects.',
      'with fast payment tools.',
    ];
    let index = 0;
    window.setInterval(() => {
      index = (index + 1) % phrases.length;
      highlight.classList.add('is-changing');
      window.setTimeout(() => {
        highlight.textContent = phrases[index];
        highlight.classList.toggle('is-gold', index === 1);
        highlight.classList.remove('is-changing');
      }, 180);
    }, 4200);
  }

  function initializeWhatsAppGenerator() {
    const form = $('#free-whatsapp-form');
    const status = $('#free-whatsapp-status');
    const result = $('#free-whatsapp-result');
    if (!form || !status || !result) return;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      let digits = String(form.elements.phone.value || '').replace(/\D/g, '');
      if (digits.startsWith('0')) digits = `254${digits.slice(1)}`;
      else if (digits.startsWith('7') || digits.startsWith('1')) digits = `254${digits}`;
      if (!/^254[17]\d{8}$/.test(digits)) {
        result.hidden = true;
        setStatus(status, 'Enter a valid Kenyan mobile number, such as 0712 345 678.', 'error');
        return;
      }
      const message = String(form.elements.message.value || '').trim();
      const url = new URL(`https://wa.me/${digits}`);
      if (message) url.searchParams.set('text', message);
      result.href = url.toString();
      result.hidden = false;
      setStatus(status, 'Your WhatsApp link is ready. It has not been opened yet.', 'success');
    });
  }

  function initializeQrGenerator() {
    const form = $('#free-qr-form');
    const content = $('#free-qr-content');
    const status = $('#free-qr-status');
    const output = $('#free-qr-output');
    const download = $('#free-qr-download');
    if (!form || !content || !status || !output || !download) return;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const text = content.value.trim();
      if (!text) {
        setStatus(status, 'Enter text or a URL to create a QR code.', 'error');
        return;
      }
      if (typeof window.QRCode !== 'function') {
        setStatus(status, 'The QR library is unavailable right now. Please try again later.', 'error');
        return;
      }
      output.replaceChildren();
      download.hidden = true;
      try {
        new window.QRCode(output, {
          text,
          width: 240,
          height: 240,
          colorDark: '#050505',
          colorLight: '#FFFFFF',
          correctLevel: window.QRCode.CorrectLevel?.H,
        });
        const canvas = $('canvas', output);
        const image = $('img', output);
        const imageUrl = canvas?.toDataURL('image/png') || image?.src || '';
        if (!imageUrl) {
          setStatus(status, 'The QR code could not be prepared for download. Please try again.', 'error');
          return;
        }
        download.href = imageUrl;
        download.hidden = false;
        setStatus(status, 'QR code generated in your browser. Nothing was uploaded.', 'success');
      } catch (error) {
        console.error('QR generation failed:', error);
        output.replaceChildren();
        setStatus(status, 'The QR code could not be generated. Try a shorter text or URL.', 'error');
      }
    });
  }

  function initializeAgeCalculator() {
    const form = $('#free-age-form');
    const status = $('#free-age-status');
    if (!form || !status) return;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = form.elements.birthdate.value;
      const birth = new Date(`${value}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (!value || Number.isNaN(birth.getTime()) || birth > today) {
        setStatus(status, 'Choose a valid date of birth that is not in the future.', 'error');
        return;
      }

      let years = today.getFullYear() - birth.getFullYear();
      let months = today.getMonth() - birth.getMonth();
      let days = today.getDate() - birth.getDate();
      if (days < 0) {
        months -= 1;
        days += new Date(today.getFullYear(), today.getMonth(), 0).getDate();
      }
      if (months < 0) {
        years -= 1;
        months += 12;
      }

      let nextBirthday = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
      if (nextBirthday <= today) nextBirthday = new Date(today.getFullYear() + 1, birth.getMonth(), birth.getDate());
      const daysUntilBirthday = Math.ceil((Date.UTC(nextBirthday.getFullYear(), nextBirthday.getMonth(), nextBirthday.getDate())
        - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000);
      setStatus(status, `Age: ${years} years, ${months} months and ${days} days. Next birthday in ${daysUntilBirthday} days.`, 'success');
    });
  }

  function initializeDiscountCalculator() {
    const form = $('#free-discount-form');
    const status = $('#free-discount-status');
    if (!form || !status) return;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const amount = Number(form.elements.amount.value);
      const rate = Number(form.elements.rate.value);
      if (!Number.isFinite(amount) || amount < 0 || !Number.isFinite(rate) || rate < 0 || rate > 100) {
        setStatus(status, 'Enter a price of zero or more and a discount from 0 to 100%.', 'error');
        return;
      }
      const discount = amount * rate / 100;
      const finalPrice = amount - discount;
      const format = (value) => new Intl.NumberFormat('en-KE', { maximumFractionDigits: 2 }).format(value);
      setStatus(status, `Discount: KES ${format(discount)}. Final price: KES ${format(finalPrice)}.`, 'success');
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    updateServiceDirectory();
    initializePlatformToolLinks();
    initializeHeroRotation();
    initializeWhatsAppGenerator();
    initializeQrGenerator();
    initializeAgeCalculator();
    initializeDiscountCalculator();
  });
})();
