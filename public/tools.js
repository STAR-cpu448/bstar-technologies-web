(() => {
  'use strict';

  const FEE = 10;
  const PREVIEW_PRINT_NOTICE = 'Complete KES 10 payment to print or export without watermark';
  const UNPAID_PREVIEW_SELECTOR = '.tools-document-preview:not([data-paid="true"]),.tools-preview-frame:not([data-paid="true"]),.tools-text-preview:not([data-paid="true"])';
  const THEME_STORAGE_KEY = 'dira-theme';
  const STORAGE_PHONE = 'bstar-tools-phone-v1';
  const CHECKLIST_KEY = 'bstar-tools-checklists-v1';
  const RENDER_TOOLS_API_BASE_URL = 'https://bstar-technologies-web-azkl.onrender.com';
  const configuredToolsApiBaseUrl = window.DIRA_API_BASE_URL || window.BSTAR_CONFIG?.imageApiBaseUrl;
  const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const useSameOriginToolsApi = (isLocalHost && ['5000', '10000'].includes(window.location.port))
    || window.location.hostname === 'bstar-technologies-web-azkl.onrender.com';

  function resolveToolsApiBaseUrl(value) {
    const fallback = useSameOriginToolsApi ? window.location.origin : RENDER_TOOLS_API_BASE_URL;
    if (typeof value !== 'string' || !value.trim()) return fallback;
    let url;
    try {
      url = new URL(value.trim(), window.location.origin);
    } catch {
      console.warn('[DIRA security diagnostics] Invalid tools API base URL; using the configured HTTPS backend.');
      return fallback;
    }
    const isLoopbackTarget = ['localhost', '127.0.0.1', '::1'].includes(url.hostname);
    const isAllowedHttp = url.protocol === 'http:'
      && (url.origin === window.location.origin || (isLocalHost && isLoopbackTarget));
    if (url.protocol !== 'https:' && !isAllowedHttp) {
      console.warn('[DIRA security diagnostics] Refusing insecure tools API base URL; using the configured HTTPS backend.');
      return fallback;
    }
    return `${url.origin}${url.pathname}`.replace(/\/+$/, '');
  }

  const toolsApiBaseUrl = resolveToolsApiBaseUrl(configuredToolsApiBaseUrl);
  const STUDIO_CANVAS_PRESETS = [
    ['1200x900', 'Landscape · 1200 × 900'],
    ['1080x1080', 'Square post · 1080 × 1080'],
    ['1080x1920', 'Story · 1080 × 1920'],
    ['1920x1080', 'Widescreen · 1920 × 1080'],
  ];
  const TOOL_GROUPS = [
    { name: 'PDF', tools: [
      ['compress-pdf', 'Compress PDF', 'Reduce PDF size with browser-side page rendering.', '▤'],
      ['pdf-to-jpg', 'PDF to JPG', 'Render PDF pages and download them as JPEG images.', '▧'],
      ['image-to-pdf', 'Image to PDF', 'Combine images into an A4 PDF document.', '▣'],
      ['pdf-merge', 'Merge PDFs', 'Join multiple PDF files into one document.', '⊕'],
      ['pdf-split', 'Split PDF', 'Extract selected page numbers into a new PDF.', '⊟'],
    ] },
    { name: 'Images', tools: [
      ['passport-photo', 'Passport Photo', 'Create 2×2 inch or 35×45 mm passport photos.', '▣'],
      ['image-compress', 'Image Compressor', 'Compress an image to JPEG and tune its file size.', '◩'],
      ['image-resize', 'Image Resizer', 'Resize an image to exact pixel dimensions.', '⤢'],
      ['format-converter', 'Format Converter', 'Convert images between PNG, JPEG, and WebP.', '⇄'],
      ['image-crop', 'Image Cropper', 'Drag a crop selection over an image and save it.', '⌗'],
    ] },
    { name: 'Everyday', tools: [
      ['whatsapp-link', 'WhatsApp Link', 'Create a wa.me link with a prefilled message.', '↗'],
      ['qr-generator', 'QR Generator', 'Create and download a QR code PNG.', '▦'],
      ['age-calculator', 'Age Calculator', 'Calculate age and time until the next birthday.', '◷'],
      ['file-size', 'File Size Converter', 'Convert between B, KB, MB, GB, and TB.', '⇅'],
      ['letter-maker', 'Letter Maker', 'Compose and print a professional A4 letter.', '✉'],
    ] },
    { name: 'Money', tools: [
      ['vat-calculator', 'VAT Calculator', 'Calculate Kenyan VAT at 16%, inclusive or exclusive.', '％'],
      ['percentage-calculator', 'Percentage Calculator', 'Calculate discount, markup, and margin.', '％'],
      ['invoice-maker', 'Invoice & Receipt Maker', 'Create printable invoices and receipts with VAT.', '▤'],
      ['mpesa-sheet', 'M-Pesa Payment Sheet', 'Print a counter sheet for Paybill or Till payments.', 'K'],
    ] },
    { name: 'Documents & Checklists', tools: [
      ['cv-checklist', 'CV Builder', 'Build and preview a full CV from editable sample presets.', '☑'],
      ['business-checklist', 'Business Name Checklist', 'Track the steps for choosing a business name.', '☑'],
    ] },
    { name: 'Business', tools: [
      ['business-email-transformer', 'Business Email Transformer', 'Turn rough notes into a polished corporate email.', '✉'],
    ] },
    { name: 'Design', tools: [
      ['dira-image-generator', 'DIRA AI IMAGE GENERATOR', 'Generate images from your exact prompt. Base includes 5 images per day per IP; Pro is KES 700/month for up to 60 images per approved phone.', '✦'],
    ] },
  ];

  const TITLES = new Map(TOOL_GROUPS.flatMap((group) => group.tools.map(([id, title]) => [id, title])));
  const DESCRIPTIONS = new Map(TOOL_GROUPS.flatMap((group) => group.tools.map(([id, title, description]) => [id, description])));
  const GROUPS = new Map(TOOL_GROUPS.flatMap((group) => group.tools.map(([id]) => [id, group.name])));
  const TOOL_ART = new Map([
    ['compress-pdf', 'pdf-compress'],
    ['pdf-to-jpg', 'pdf-to-image'],
    ['image-to-pdf', 'image-to-pdf'],
    ['pdf-merge', 'pdf-merge'],
    ['pdf-split', 'pdf-split'],
    ['passport-photo', 'passport-photo'],
    ['image-compress', 'image-compress'],
    ['image-resize', 'image-resize'],
    ['format-converter', 'format-converter'],
    ['image-crop', 'image-crop'],
    ['whatsapp-link', 'whatsapp-link'],
    ['qr-generator', 'qr-generator'],
    ['age-calculator', 'age-calculator'],
    ['file-size', 'file-size'],
    ['letter-maker', 'letter-maker'],
    ['vat-calculator', 'vat-calculator'],
    ['percentage-calculator', 'percentage-calculator'],
    ['invoice-maker', 'invoice-maker'],
    ['mpesa-sheet', 'mpesa-sheet'],
    ['cv-checklist', 'cv-checklist'],
    ['business-checklist', 'business-checklist'],
    ['business-email-transformer', 'business-email'],
    ['dira-image-generator', 'dira-image-generator'],
  ]);
  const TOOL_ARTWORK = {
    'dira-image-generator': '<g class="dira-image-generator-art"><rect x="37" y="20" width="146" height="108" rx="12" fill="#0b1422" stroke="#70d7f0" stroke-opacity=".8" stroke-width="2"/><rect x="47" y="30" width="126" height="88" rx="6" fill="#14253a"/><circle cx="146" cy="50" r="10" fill="#c9f36a"/><path d="m53 104 28-31 19 20 17-17 47 39H53z" fill="#1e6680"/><path d="m53 112 31-23 23 18 18-14 39 25H53z" fill="#42c6d9"/><path d="m84 47 5 11 12 1-9 8 3 12-11-6-10 6 2-12-9-8 12-1z" fill="#ffd46a"/><path d="M66 38h39" stroke="#f4f7fc" stroke-opacity=".72" stroke-width="3" stroke-linecap="round"/><circle cx="31" cy="43" r="4" fill="#c9f36a"/><circle cx="194" cy="94" r="5" fill="#ff8c74"/><path d="M21 75h14m-7-7v14M187 36h14m-7-7v14" stroke="#70d7f0" stroke-width="2" stroke-linecap="round"/></g>',
    'pdf-compress': '<g transform="translate(57 24)"><path class="paper-back" d="M22 8h55l24 23v75H22z"/><path class="paper-fold" d="M77 8v24h24"/><path class="paper-front" d="M9 17h55l24 23v75H9z"/><path class="paper-fold" d="M64 17v24h24"/><path class="accent-stroke" d="M25 57h47M25 68h36M25 79h27"/><path class="accent-fill" d="m52 91 8 8 17-19-5-5-12 13-4-4z"/></g><path class="accent-stroke" d="M54 132h132"/>',
    'pdf-to-image': '<g transform="translate(50 20)"><path class="paper-front" d="M22 7h58l23 23v72H22z"/><path class="paper-fold" d="M80 7v24h23"/><rect class="screen" x="34" y="46" width="56" height="41" rx="4"/><circle class="accent-fill" cx="73" cy="58" r="6"/><path class="accent-fill" d="m38 80 17-17 11 11 8-7 12 13z"/></g><path class="accent-stroke" d="M143 66h28m-8-8 8 8-8 8"/>',
    'image-to-pdf': '<g transform="translate(46 20)"><rect class="paper-back" x="23" y="13" width="60" height="78" rx="5" transform="rotate(-9 23 13)"/><rect class="screen" x="21" y="25" width="55" height="43" rx="4"/><circle class="accent-fill" cx="60" cy="37" r="6"/><path class="accent-fill" d="m24 61 17-18 10 10 8-7 14 15z"/><path class="paper-front" d="M90 37h43l18 19v55H90z"/><path class="paper-fold" d="M133 37v20h18"/><path class="accent-stroke" d="M101 76h37m-37 10h29"/>',
    'pdf-merge': '<g transform="translate(42 20)"><path class="paper-back" d="M18 12h43l18 18v59H18z"/><path class="paper-front" d="M86 12h43l18 18v59H86z"/><path class="paper-fold" d="M61 12v18h18m50-18v18h18"/><path class="accent-stroke" d="M32 46h24m-24 10h20m48-10h24m-24 10h20"/><path class="accent-fill" d="m70 83 11 12 11-12h-7V68h-8v15z"/></g>',
    'pdf-split': '<g transform="translate(63 16)"><path class="paper-front" d="M22 8h56l23 23v80H22z"/><path class="paper-fold" d="M78 8v24h23"/><path class="accent-stroke" d="M36 49h47M36 60h38M36 71h47M36 82h31"/><path class="accent-stroke" d="M50 95v20m0 0-7-7m7 7 7-7m23-13v13m0 0-7-7m7 7 7-7"/></g>',
    'passport-photo': '<g transform="translate(50 17)"><rect class="paper-back" x="16" y="12" width="108" height="100" rx="8"/><rect class="screen" x="25" y="21" width="90" height="82" rx="4"/><circle class="accent-fill" cx="70" cy="48" r="17"/><path class="accent-fill" d="M40 95c3-20 14-30 30-30s27 10 30 30z"/><path class="accent-stroke" d="M19 38v-9h9m87 0h9v9M19 84v9h9m87 0h9v-9"/></g>',
    'image-compress': '<g transform="translate(40 25)"><rect class="paper-back" x="20" y="20" width="80" height="64" rx="8" transform="rotate(-8 20 20)"/><rect class="screen" x="35" y="24" width="80" height="64" rx="8"/><circle class="accent-fill" cx="92" cy="41" r="8"/><path class="accent-fill" d="m42 78 22-24 16 15 11-10 18 19z"/><path class="accent-stroke" d="M130 42h28m-8-8 8 8-8 8M158 72h-28m8 8-8-8 8-8"/></g>',
    'image-resize': '<g transform="translate(47 18)"><rect class="screen" x="28" y="24" width="94" height="76" rx="7"/><circle class="accent-fill" cx="94" cy="41" r="8"/><path class="accent-fill" d="m37 88 25-29 17 18 13-13 22 24z"/><path class="accent-stroke" d="M18 42V20h22m87 0h22v22M18 83v22h22m87 0h22V83"/></g>',
    'format-converter': '<g transform="translate(43 20)"><path class="paper-back" d="M20 14h49l18 19v72H20z"/><path class="paper-front" d="M77 14h49l18 19v72H77z"/><path class="paper-fold" d="M69 14v20h18m50-20v20h18"/><text class="svg-label" x="35" y="76">JPG</text><text class="svg-label svg-label-alt" x="91" y="76">WEBP</text><path class="accent-stroke" d="M65 53h20m-6-6 6 6-6 6"/></g>',
    'image-crop': '<g transform="translate(47 19)"><rect class="screen" x="22" y="20" width="105" height="84" rx="7"/><circle class="accent-fill" cx="99" cy="38" r="8"/><path class="accent-fill" d="m30 94 27-32 19 18 16-14 27 28z"/><path class="accent-stroke" d="M40 20H22v18m87-18h18v18M22 86v18h18m87-18v18h-18"/></g>',
    'whatsapp-link': '<g transform="translate(68 9)"><rect class="device" x="20" y="6" width="72" height="120" rx="14"/><rect class="screen" x="26" y="19" width="60" height="94" rx="8"/><path class="accent-fill" d="M36 43h38a9 9 0 0 1 0 18H52l-10 8v-8h-6a9 9 0 0 1 0-18z"/><path class="paper-front" d="M42 70h31a8 8 0 0 1 0 16H59l-9 7v-7h-8a8 8 0 0 1 0-16z"/><circle class="accent-fill" cx="51" cy="97" r="2"/><circle class="accent-fill" cx="58" cy="97" r="2"/></g>',
    'qr-generator': '<g transform="translate(60 16)"><rect class="paper-front" x="15" y="10" width="100" height="100" rx="10"/><g class="ink-fill"><path d="M27 22h28v28H27zm7 7v14h14V29zm48-7h28v28H82zm7 7v14h14V29zM27 70h28v28H27zm7 7v14h14V77zM66 22h8v8h-8zm0 16h8v8h-8zm0 16h8v8h-8zm16 8h8v8h-8zm16 0h8v8h-8zm-32 8h8v8h-8zm16 8h8v8h-8zm16 8h8v8h-8zm16 0h8v8h-8zm-32 8h8v8h-8zm16 8h8v8h-8z"/></g></g>',
    'age-calculator': '<g transform="translate(47 20)"><rect class="paper-front" x="20" y="18" width="108" height="88" rx="10"/><path class="accent-fill" d="M20 29a11 11 0 0 1 11-11h86a11 11 0 0 1 11 11v12H20z"/><path class="ink-stroke" d="M44 13v15m60-15v15"/><circle class="accent-stroke" cx="74" cy="75" r="22"/><path class="accent-stroke" d="M74 61v15l12 7"/><circle class="accent-fill" cx="112" cy="89" r="4"/></g>',
    'file-size': '<g transform="translate(42 21)"><rect class="paper-back" x="18" y="16" width="68" height="88" rx="8"/><path class="paper-front" d="M72 16h37l19 19v69H72z"/><path class="paper-fold" d="M109 16v20h19"/><path class="accent-stroke" d="M85 57h29M85 68h29M85 79h29"/><rect class="accent-fill" x="84" y="88" width="7" height="8" rx="2"/><rect class="accent-fill" x="95" y="82" width="7" height="14" rx="2"/><rect class="accent-fill" x="106" y="73" width="7" height="23" rx="2"/></g>',
    'letter-maker': '<g transform="translate(40 23)"><path class="paper-back" d="M33 8h61l20 20v91H33z"/><path class="paper-fold" d="M94 8v21h20"/><path class="accent-stroke" d="M48 47h51M48 59h51M48 71h43M48 83h47"/><rect class="paper-front" x="18" y="76" width="76" height="49" rx="8"/><path class="accent-stroke" d="m22 82 34 25 34-25"/></g>',
    'vat-calculator': '<g transform="translate(43 14)"><rect class="device" x="33" y="7" width="82" height="112" rx="11"/><rect class="screen" x="42" y="18" width="64" height="29" rx="5"/><text class="svg-label" x="53" y="39">16%</text><g class="key-fill"><rect x="43" y="56" width="15" height="13" rx="3"/><rect x="65" y="56" width="15" height="13" rx="3"/><rect x="87" y="56" width="15" height="13" rx="3"/><rect x="43" y="76" width="15" height="13" rx="3"/><rect x="65" y="76" width="15" height="13" rx="3"/><rect x="87" y="76" width="15" height="13" rx="3"/><rect x="43" y="96" width="15" height="13" rx="3"/><rect x="65" y="96" width="37" height="13" rx="3"/></g></g>',
    'percentage-calculator': '<g transform="translate(42 23)"><circle class="paper-back" cx="67" cy="59" r="45"/><path class="accent-fill" d="M67 14a45 45 0 0 1 41 63L67 59z"/><circle class="paper-front" cx="67" cy="59" r="26"/><circle class="accent-fill" cx="49" cy="48" r="6"/><circle class="accent-fill" cx="85" cy="70" r="6"/><path class="accent-stroke" d="m45 82 45-46"/><rect class="paper-front" x="113" y="63" width="47" height="39" rx="8"/><text class="svg-label" x="121" y="89">%</text></g>',
    'invoice-maker': '<g transform="translate(47 13)"><path class="paper-front" d="M24 7h87l18 19v100H24z"/><path class="paper-fold" d="M111 7v20h18"/><text class="svg-label svg-label-alt" x="40" y="39">INVOICE</text><path class="accent-stroke" d="M40 50h70M40 63h48M40 75h70M40 87h53"/><path class="paper-back" d="M87 95h42v22H87z"/><path class="accent-stroke" d="M96 106h22"/></g>',
    'mpesa-sheet': '<g transform="translate(50 16)"><path class="paper-front" d="M28 7h81l17 18v108H28z"/><path class="paper-fold" d="M109 7v19h17"/><text class="svg-label svg-label-alt" x="43" y="39">PAYMENT</text><path class="accent-stroke" d="M44 51h60M44 61h47M44 76h58M44 87h38"/><circle class="accent-fill" cx="103" cy="104" r="14"/><path class="ink-stroke" d="m96 104 5 5 10-12"/></g>',
    'cv-checklist': '<g transform="translate(43 15)"><rect class="device" x="34" y="16" width="90" height="104" rx="10"/><rect class="paper-front" x="43" y="25" width="72" height="87" rx="5"/><circle class="accent-fill" cx="60" cy="47" r="10"/><path class="ink-stroke" d="M50 64h21M53 72h15"/><path class="accent-stroke" d="m83 50 4 4 7-9m-11 26 4 4 7-9m-11 26 4 4 7-9"/><path class="ink-stroke" d="M99 52h8M99 78h8M99 104h8"/></g>',
    'business-checklist': '<g transform="translate(42 16)"><rect class="device" x="31" y="17" width="96" height="103" rx="10"/><rect class="paper-front" x="41" y="26" width="76" height="85" rx="5"/><path class="accent-fill" d="M59 44h40v25H59z"/><path class="ink-stroke" d="M66 61v-8l13-8 13 8v8m-17 0v-8h8v8"/><path class="accent-stroke" d="m55 82 4 4 7-9m9 5h24m-44 12 4 4 7-9m9 5h24"/></g>',
    'business-email': '<g transform="translate(37 23)"><path class="paper-back" d="M54 8h61l18 19v90H54z"/><path class="paper-fold" d="M115 8v20h18"/><path class="accent-stroke" d="M69 47h49M69 58h43M69 69h48M69 80h37"/><rect class="paper-front" x="17" y="78" width="83" height="52" rx="9"/><path class="accent-stroke" d="m21 84 37 26 38-26"/><path class="accent-fill" d="m106 44 5 5 10-12"/></g>',
    'graphic-design-studio': '<g class="studio-artwork"><g transform="rotate(-8 41 79)"><rect x="14" y="43" width="55" height="74" rx="7" fill="#13243a" stroke="#00c6ff" stroke-opacity=".65"/><rect x="21" y="51" width="41" height="57" rx="3" fill="#1b3048"/><circle cx="41" cy="70" r="11" fill="#c7f24d"/><path d="M25 99 39 82l9 10 7-7 7 11v12H25z" fill="#ff795c"/></g><g transform="rotate(8 184 76)"><rect x="162" y="43" width="49" height="68" rx="7" fill="#15263b" stroke="#ff795c" stroke-opacity=".7"/><rect x="170" y="52" width="33" height="28" rx="4" fill="#102f43"/><circle cx="186" cy="66" r="8" fill="#00c6ff"/><path d="M170 91h28M170 98h20" stroke="#c7f24d" stroke-width="3" stroke-linecap="round"/></g><rect x="44" y="15" width="133" height="119" rx="10" fill="#0b1422" stroke="#8ba1bd" stroke-opacity=".78" stroke-width="2"/><rect x="51" y="22" width="119" height="105" rx="5" fill="#fff1d2"/><path d="M51 83 81 53l20 18 18-21 51 42v35H51z" fill="#183c50"/><path d="m51 101 28-23 23 19 18-17 50 31v16H51z" fill="#00aeca"/><path d="m112 45 14-14 14 14-14 14z" fill="#ff795c"/><circle cx="152" cy="43" r="9" fill="#c7f24d"/><path d="M68 41h17v18H68z" fill="#c7f24d"/><path d="M72 45h9v10h-9z" fill="#10243a"/><text x="92" y="52" fill="#10243a" font-family="Arial,sans-serif" font-size="12" font-weight="800" letter-spacing="1">DIRA</text><text x="92" y="62" fill="#35516a" font-family="Arial,sans-serif" font-size="4.5" font-weight="700" letter-spacing="1">DESIGN STUDIO</text><path d="M68 72h34" stroke="#10243a" stroke-width="2" stroke-linecap="round"/><path d="M68 78h22" stroke="#00aeca" stroke-width="2" stroke-linecap="round"/><rect x="67" y="112" width="7" height="7" rx="2" fill="#c7f24d"/><rect x="77" y="112" width="7" height="7" rx="2" fill="#00c6ff"/><rect x="87" y="112" width="7" height="7" rx="2" fill="#ff795c"/><path d="M156 112h7" stroke="#10243a" stroke-width="2" stroke-linecap="round"/><circle cx="26" cy="28" r="3" fill="#c7f24d"/><circle cx="197" cy="27" r="3" fill="#00c6ff"/></g>',
  };
  TITLES.set('3d-modeler-maker', '3D Modeler — Maker License');
  TITLES.set('3d-modeler-pro', '3D Modeler — Pro License');
  TITLES.set('graphic-design-studio', 'Legacy Design Studio Access');
  TITLES.set('dira-image-pro', 'DIRA AI Image Generator Pro');
  const PRICES = new Map([
    ['business-email-transformer', 50],
    ['graphic-design-studio', 900],
    ['dira-image-pro', 700],
    ['3d-modeler-maker', 50],
    ['3d-modeler-pro', 300],
  ]);
  const CHECKLISTS = {
    'cv-checklist': [
      'Add clear contact details and a professional email address.',
      'Write a role-specific profile summary.',
      'List relevant work experience with measurable outcomes.',
      'Include education, certifications, and relevant skills.',
      'Proofread dates, spelling, and formatting.',
      'Save and submit as a clearly named PDF.',
    ],
    'business-checklist': [
      'Brainstorm clear, memorable names that fit the business.',
      'Search the Business Registration Service name database.',
      'Check domain and social media handle availability.',
      'Check the name does not conflict with a registered trademark.',
      'Confirm the name follows current registration guidelines.',
      'Prepare alternative names before submitting the application.',
    ],
  };
  const CV_SAMPLE_PRESETS = {
    engineering: {
      label: 'Engineering, Data & Creative Design CV',
      name: 'Jane Mwangi',
      title: 'TRAINING ENGINEER',
      email: 'jane.mwangi@example.com',
      phone: '+254 700 000 000',
      location: 'Nairobi, Kenya',
      summary: 'Training engineer with 6+ years of experience designing practical technical learning programmes, building data-informed assessments, and creating clear visual materials for diverse teams.',
      jobs: [
        {
          role: 'Training Engineer',
          organization: 'Eastlands Technical Training Centre',
          location: 'Nairobi, Kenya',
          dates: '2022–Present',
          bullets: 'Programme design: Built practical training modules for technical and workplace-safety courses.\nLearner outcomes: Introduced hands-on assessments that improved course completion by 18%.\nVisual learning: Produced illustrated guides and short videos for equipment use.',
        },
        {
          role: 'Technical Training Associate',
          organization: 'Kifaru Industrial Services',
          location: 'Nairobi, Kenya',
          dates: '2019–2022',
          bullets: 'Workshop delivery: Facilitated equipment, maintenance, and safety workshops for mixed-experience teams.\nData tracking: Used Excel and Power BI dashboards to monitor attendance and assessment results.\nContent development: Updated technical manuals with input from engineers and field technicians.',
        },
      ],
      education: 'BSc Mechanical Engineering — Technical University of Kenya, 2018\nCertificate in Data Analytics — Kenya Institute of Management, 2021',
      leadership: 'Member, Institution of Engineers of Kenya (IEK), 2020–Present\nVolunteer Mentor, Nairobi STEM Learning Network, 2021–Present',
      technicalSkills: 'Python and SQL fundamentals\nExcel and Power BI\nAutoCAD and technical drawing\nLearning management systems\nInstructional video and graphic design tools',
      businessSkills: 'Curriculum design and facilitation\nProject coordination and reporting\nTechnical writing and documentation\nStakeholder communication\nContinuous improvement',
      interests: 'STEM mentorship\nUrban sketching and visual design\nHiking and community volunteering',
      references: 'References shall be provided upon request.',
    },
    policy: {
      label: 'HR, Administration & Policy CV',
      name: 'Daniel Otieno',
      title: 'POLITICAL SCIENTIST',
      email: 'daniel.otieno@example.com',
      phone: '+254 700 000 000',
      location: 'Nairobi, Kenya',
      summary: 'Political scientist and public-administration professional with 7 years of experience supporting policy research, human-resource operations, records management, and stakeholder engagement.',
      jobs: [
        {
          role: 'Policy and Research Officer',
          organization: 'Civic Policy Research Centre',
          location: 'Nairobi, Kenya',
          dates: '2022–Present',
          bullets: 'Policy research: Reviewed legislation and prepared concise background briefs for programme teams.\nStakeholder coordination: Organized consultations with county officers, civil-society groups, and community representatives.\nMonitoring and reporting: Maintained activity trackers and drafted evidence-based progress reports.',
        },
        {
          role: 'Human Resources and Administration Assistant',
          organization: 'Regional Development Office',
          location: 'Kisumu, Kenya',
          dates: '2019–2022',
          bullets: 'Human resources: Coordinated interview schedules, onboarding records, and staff-training logistics.\nAdministration: Managed correspondence, meeting minutes, travel requests, and office supplies.\nPolicy compliance: Maintained confidential personnel files and followed records-retention procedures.',
        },
      ],
      education: 'MA Political Science — University of Nairobi, 2021\nBA Political Science and Public Administration — Maseno University, 2018',
      leadership: 'Member, Political Science Association of Kenya, 2020–Present\nSecretary, Public Service Professionals Network, 2021–2023',
      technicalSkills: 'Microsoft Word, Excel, and PowerPoint\nHR information and records systems\nPolicy and legislation research\nSurvey data cleaning and analysis\nDigital document management',
      businessSkills: 'Human-resource administration\nPolicy writing and briefing\nStakeholder engagement\nMeeting and project coordination\nConfidential records management',
      interests: 'Public-policy reading\nCivic education and mentorship\nLong-distance running',
      references: 'References shall be provided upon request.',
    },
  };
  let currentTool = null;
  let unlockedToolId = null;
  let pendingToolId = null;
  let currentPaymentCode = '';
  let cropState = null;
  let studioState = null;
  let studioProEnabled = false;
  let studioUndo = [];
  let studioRedo = [];
  let studioDrag = null;
  let currentPreviewUpdater = null;

  const $ = (selector, root = document) => root.querySelector(selector);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  function makeToolVisual(toolId) {
    const art = TOOL_ART.get(toolId);
    if (!art || !TOOL_ARTWORK[art]) return null;

    const stage = el('span', 'tools-visual-stage');
    stage.dataset.toolArt = art;
    stage.dataset.visualCategory = (GROUPS.get(toolId) || 'Everyday').toLowerCase();
    stage.setAttribute('aria-hidden', 'true');

    const artwork = el('span', 'tools-visual-art');
    artwork.innerHTML = `<svg class="tools-visual-svg" viewBox="0 0 220 150" focusable="false" aria-hidden="true"><defs>
      <linearGradient id="__ID__-paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dce8f7"/></linearGradient>
      <linearGradient id="__ID__-back" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9c9de"/><stop offset="1" stop-color="#7187a6"/></linearGradient>
      <linearGradient id="__ID__-screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#193657"/><stop offset="1" stop-color="#111a2b"/></linearGradient>
      <linearGradient id="__ID__-device" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#62718a"/><stop offset=".45" stop-color="#222d40"/><stop offset="1" stop-color="#111722"/></linearGradient>
      </defs><ellipse cx="110" cy="133" rx="69" ry="9" fill="rgba(0,0,0,.38)"/>${TOOL_ARTWORK[art]}</svg>`;
    const svg = artwork.querySelector('svg');
    const artworkId = `tools-${toolId}`;
    svg.innerHTML = svg.innerHTML.replaceAll('__ID__', artworkId);
    svg.querySelectorAll('.paper-front').forEach((shape) => shape.setAttribute('fill', `url(#${artworkId}-paper)`));
    svg.querySelectorAll('.paper-back').forEach((shape) => shape.setAttribute('fill', `url(#${artworkId}-back)`));
    svg.querySelectorAll('.screen').forEach((shape) => shape.setAttribute('fill', `url(#${artworkId}-screen)`));
    svg.querySelectorAll('.device').forEach((shape) => shape.setAttribute('fill', `url(#${artworkId}-device)`));

    const icon = el('span', 'tools-visual-icon', TOOL_GROUPS.flatMap((group) => group.tools).find(([id]) => id === toolId)?.[3] || '');
    icon.setAttribute('aria-hidden', 'true');
    artwork.append(icon);
    stage.append(artwork);

    if (toolId === 'dira-image-generator') return stage;

    const image = el('img', 'tools-visual-image');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.setAttribute('aria-hidden', 'true');
    image.dataset.fallbackTried = 'false';
    image.addEventListener('load', () => stage.classList.add('has-render'));
    image.addEventListener('error', () => {
      if (image.dataset.fallbackTried === 'false') {
        image.dataset.fallbackTried = 'true';
        image.src = `/assets/tools/${toolId}.png`;
        return;
      }
      image.hidden = true;
    });
    image.src = `/assets/tools/${toolId}.webp`;
    stage.append(image);
    return stage;
  }

  function enhanceToolVisuals() {
    document.querySelectorAll('.tools-spotlight-card[data-tool-id], .tools-card[data-tool-id]').forEach((card) => {
      if (card.querySelector('.tools-visual-stage')) return;
      const visual = makeToolVisual(card.dataset.toolId);
      if (!visual) return;
      if (card.matches('.tools-spotlight-card')) {
        const icon = card.querySelector('.tools-spotlight-icon');
        if (icon) {
          icon.replaceChildren(visual);
          icon.classList.add('has-tool-visual');
          return;
        }
      }
      card.prepend(visual);
    });
  }

  function addDiraImageFlagshipCard() {
    const spotlight = $('.tools-spotlight');
    if (!spotlight || spotlight.parentElement.querySelector('.graphic-studio-flagship')) return;
    const card = el('button', 'graphic-studio-flagship');
    card.type = 'button';
    card.dataset.toolId = 'dira-image-generator';
    card.setAttribute('aria-label', 'Open DIRA AI Image Generator. Base 5 images per day, Pro KES 700 per month');
    card.setAttribute('aria-haspopup', 'dialog');
    card.title = 'Open DIRA AI Image Generator (press / to toggle DIRA)';

    const visualWrap = el('span', 'graphic-studio-flagship-visual');
    const visual = makeToolVisual('dira-image-generator');
    if (visual) {
      visual.classList.add('graphic-studio-flagship-art');
      visualWrap.append(visual);
    }
    const copy = el('span', 'graphic-studio-flagship-copy');
    copy.append(
      el('span', 'graphic-studio-flagship-eyebrow', 'AI IMAGE GENERATION · BASE & PRO'),
      el('strong', 'graphic-studio-flagship-title', TITLES.get('dira-image-generator')),
      el('small', '', DESCRIPTIONS.get('dira-image-generator')),
    );
    const action = el('span', 'graphic-studio-flagship-action');
    const pricing = el('span', 'graphic-studio-flagship-price');
    const basePlan = el('span', 'graphic-studio-tier graphic-studio-tier--base');
    basePlan.append(el('strong', '', 'Base'), el('small', '', '5 images per day per IP'));
    const proPlan = el('span', 'graphic-studio-tier graphic-studio-tier--pro');
    proPlan.append(
      el('strong', '', 'Pro · KES 700/month'),
      el('small', '', '60 images per 30 days per approved phone'),
    );
    pricing.append(basePlan, proPlan);
    action.append(
      pricing,
      el('span', 'graphic-studio-flagship-cta', 'Generate an image ↗'),
    );
    card.append(copy, action, visualWrap);
    spotlight.parentElement.insertBefore(card, spotlight);
  }

  async function getClient() {
    if (!window.BSTAR_APP?.getStoreClient) throw new Error('The storefront Supabase client is not available.');
    return window.BSTAR_APP.getStoreClient();
  }

  function setStatus(message, state = '') {
    const status = $('#tools-status');
    status.textContent = message;
    status.dataset.state = state;
    status.hidden = !message;
  }

  function setPaywallStatus(message, state = '') {
    const status = $('#tools-paywall-status');
    status.textContent = message;
    status.dataset.state = state;
    status.hidden = !message;
  }

  function renderCards() {
    const root = $('#tools-categories');
    const filterNav = $('#tools-filter-nav');
    root.replaceChildren();
    filterNav.querySelectorAll('[data-tool-category]:not([data-tool-category="all"])').forEach((filter) => filter.remove());
    TOOL_GROUPS.forEach(({ name, tools }) => {
      const section = el('section', 'tools-category');
      section.dataset.toolCategory = name;
      section.append(el('h3', 'tools-category-heading', name));
      const filter = el('button', 'tools-filter', name);
      filter.type = 'button';
      filter.dataset.toolCategory = name;
      filter.setAttribute('aria-pressed', 'false');
      filterNav.append(filter);
      const grid = el('div', 'tools-card-grid');
      tools.forEach(([id, title, description, icon]) => {
        const button = el('button', 'tools-card');
        button.type = 'button';
        button.dataset.toolId = id;
        if (id === 'dira-image-generator') {
          button.setAttribute('aria-haspopup', 'dialog');
          button.title = 'Open DIRA AI Image Generator (press / to toggle DIRA)';
        }
        const visual = makeToolVisual(id);
        const symbol = el('span', 'tools-card-icon', icon);
        symbol.setAttribute('aria-hidden', 'true');
        const price = el('span', `tools-price-badge${id === 'dira-image-generator' ? ' graphic-studio-price' : ''}`,
          id === 'dira-image-generator' ? 'Base · 5/day · Pro · KES 700/month' : `KES ${PRICES.get(id) || FEE}`);
        const summary = el('span', 'tools-card-description', description);
        if (visual) button.append(visual);
        button.append(symbol, el('strong', '', title), summary, price);
        grid.append(button);
      });
      section.append(grid);
      root.append(section);
    });
    const designCategory = root.querySelector('.tools-category[data-tool-category="Design"]');
    const dynamicQrSection = $('#dynamic-qr');
    if (!designCategory) throw new Error('The Design category is missing from the Digital Tools list.');
    if (!dynamicQrSection) throw new Error('The Dynamic Image QR section is missing from the page.');
    designCategory.append(dynamicQrSection);
  }

  function filterToolCategories(category) {
    $('#tools-categories').querySelectorAll('.tools-category').forEach((section) => {
      section.hidden = category !== 'all' && section.dataset.toolCategory !== category;
    });
    $('#tools-filter-nav').querySelectorAll('[data-tool-category]').forEach((filter) => {
      const active = filter.dataset.toolCategory === category;
      filter.classList.toggle('is-active', active);
      filter.setAttribute('aria-pressed', String(active));
    });
  }

  function normalizePhone(value) {
    const digits = value.replace(/\D/g, '');
    if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
    if (digits.startsWith('254') && digits.length === 12) return digits;
    if (digits.length >= 9 && digits.length <= 15) return digits;
    return '';
  }

  async function requestToolSubscriptions({ method = 'GET', body, accessToken } = {}) {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    const response = await fetch(`${toolsApiBaseUrl}/api/tools/subscriptions`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(result.error || `The subscription service returned HTTP ${response.status}.`);
      error.code = result.code;
      throw error;
    }
    return result;
  }

  async function getAdminAccessToken(client) {
    const { data, error } = await client.auth.getSession();
    if (error) throw new Error(error.message);
    if (data.session?.user?.app_metadata?.role !== 'admin') throw new Error('Administrator access required.');
    if (!data.session.access_token) throw new Error('Sign in again to manage tool subscriptions.');
    return data.session.access_token;
  }

  async function activeSubscription(phone, toolId) {
    const client = await getClient();
    const { data, error } = await client.rpc('has_active_tool_subscription', {
      p_phone: phone,
      p_tool_id: toolId,
    });
    if (error) throw new Error(`Unable to check tool access: ${error.message}`);
    return data === true;
  }

  async function activePayment(phone, toolId, code) {
    const client = await getClient();
    const { data, error } = await client.rpc('has_active_tool_payment', {
      p_phone: phone,
      p_tool_id: toolId,
      p_mpesa_code: code,
    });
    if (error) throw new Error(`Unable to verify payment approval: ${error.message}`);
    return data === true;
  }

  async function requestTool(toolId, onUnlocked, onLocked) {
    if (toolId === 'graphic-design-studio' || toolId === 'dira-image-generator') {
      const assistant = window.DIRAVoiceAssistant;
      if (!assistant?.openImageGenerator) throw new Error('DIRA AI Image Generator is still loading. Please try again.');
      assistant.openImageGenerator();
      return;
    }
    if (onUnlocked && unlockedToolId === toolId) {
      await onUnlocked();
      return;
    }
    if (toolId !== 'business-email-transformer' && !onUnlocked) {
      openTool(toolId);
      return;
    }
    pendingToolId = toolId;
    const rememberedPhone = localStorage.getItem(STORAGE_PHONE) || '';
    if (rememberedPhone && toolId !== 'business-email-transformer') {
      let hasSubscription = false;
      try {
        hasSubscription = await activeSubscription(rememberedPhone, toolId);
      } catch (error) {
        console.error('Tool subscription check failed:', error);
        setPaywallStatus(error.message, 'error');
      }
      if (hasSubscription) {
        unlockedToolId = toolId;
        $('#tools-workspace-content').dataset.paid = 'true';
        if (onUnlocked) await onUnlocked();
        else openTool(toolId);
        return;
      }
    }
    $('#tools-paywall-title').textContent = `Unlock ${TITLES.get(toolId)}`;
    const price = PRICES.get(toolId) || FEE;
    $('.tools-paywall-shell .eyebrow').textContent = 'ONE-TIME TOOL ACCESS';
    $('#tools-paywall-instructions').innerHTML = `Pay KES ${price} to <strong data-pay-number>${window.DIRA_PAYMENT.number}</strong> (<span data-pay-name>${window.DIRA_PAYMENT.name}</span>) via M-Pesa Send Money. <button class="payment-copy-button" data-copy-number type="button">Copy number</button> Enter the payer’s M-Pesa mobile number (not the recipient number) and transaction code below. Access is enabled after an administrator verifies your payment.`;
    $('#tools-paywall-form').elements.phone.value = rememberedPhone;
    $('#tools-paywall-form').querySelector('[type="submit"]').textContent = toolId === 'business-email-transformer'
      ? 'Verify / Unlock'
      : 'Submit payment for approval';
    document.body.classList.add('panel-open');
    $('#tools-paywall').showModal();
    $('#tools-paywall-form').elements.phone.focus();
    onLocked?.();
  }

  function openTool(toolId) {
    currentTool = toolId;
    unlockedToolId = null;
    currentPreviewUpdater = null;
    $('#tools-workspace-title').textContent = TITLES.get(toolId);
    $('#tools-workspace-category').textContent = GROUPS.get(toolId).toUpperCase();
    $('#tools-workspace-description').textContent = DESCRIPTIONS.get(toolId);
    $('#tools-workspace-content').removeAttribute('data-paid');
    $('#tools-workspace-content').replaceChildren();
    setStatus('');
    cropState = null;
    document.body.classList.add('panel-open');
    $('#tools-workspace').showModal();
    renderTool(toolId);
  }

  function setFile(name = 'file') {
    const input = el('input');
    input.type = 'file';
    input.name = name;
    input.required = true;
    input.accept = '*/*';
    return input;
  }

  function field(labelText, input, className = '') {
    const label = el('label', className);
    label.append(el('span', '', labelText), input);
    return label;
  }

  function input(type, name, options = {}) {
    const node = el('input');
    node.type = type;
    node.name = name;
    if (options.value !== undefined) node.value = options.value;
    if (options.min !== undefined) node.min = options.min;
    if (options.max !== undefined) node.max = options.max;
    if (options.step !== undefined) node.step = options.step;
    if (options.required) node.required = true;
    if (options.placeholder) node.placeholder = options.placeholder;
    if (options.checked) node.checked = true;
    if (options.accept) node.accept = options.accept;
    return node;
  }

  function select(name, options) {
    const node = el('select');
    node.name = name;
    options.forEach(([value, label]) => {
      const option = el('option', '', label);
      option.value = value;
      node.append(option);
    });
    return node;
  }

  function button(text, action = 'run', secondary = false) {
    const node = el('button', `button ${secondary ? 'button-secondary' : 'button-primary'}`, text);
    node.type = 'button';
    node.dataset.toolAction = action;
    return node;
  }

  function formGrid(...fields) {
    const grid = el('div', 'tools-form-grid');
    grid.append(...fields);
    return grid;
  }

  function addForm(...children) {
    const content = $('#tools-workspace-content');
    content.append(...children);
    return content;
  }

  function studioSnapshot() {
    return JSON.stringify({
      elements: studioState.elements,
      background: studioState.background,
      width: studioState.width,
      height: studioState.height,
    });
  }

  function studioCommit() {
    studioUndo.push(studioSnapshot());
    if (studioUndo.length > 50) studioUndo.shift();
    studioRedo = [];
  }

  function studioApplySnapshot(snapshot) {
    const restored = JSON.parse(snapshot);
    studioState.elements = restored.elements;
    studioState.background = restored.background;
    studioState.width = restored.width;
    studioState.height = restored.height;
    if (!studioState.elements.some((item) => item.id === studioState.selectedId)) studioState.selectedId = null;
    studioRenderScene();
    studioSyncControls();
  }

  function studioNewElement(type, values = {}) {
    return {
      id: `studio-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      x: 25,
      y: 25,
      width: type === 'text' ? 45 : 28,
      height: type === 'text' ? 13 : 25,
      text: type === 'text' ? 'Your text' : type === 'sticker' ? '✦' : '',
      color: type === 'circle' ? '#00c6ff' : type === 'sticker' ? '#ffd700' : '#c7f24d',
      fontSize: 42,
      align: 'center',
      ...values,
    };
  }

  function studioItemStyle(item, node) {
    node.style.left = `${item.x}%`;
    node.style.top = `${item.y}%`;
    node.style.width = `${item.width}%`;
    node.style.height = `${item.height}%`;
    if (item.type === 'text') {
      node.style.color = item.color;
      node.style.fontSize = `clamp(12px, ${item.fontSize / 9.6}cqw, 88px)`;
      node.style.textAlign = item.align;
      node.style.background = 'transparent';
      node.style.borderRadius = '0';
    } else if (item.type === 'image') {
      node.style.background = 'transparent';
    } else {
      node.style.background = item.color;
      node.style.borderRadius = item.type === 'circle' || item.type === 'sticker' ? '50%' : item.type === 'badge' ? '999px' : '8px';
      node.style.color = item.type === 'sticker' ? '#111827' : '#07101b';
      node.style.fontSize = 'clamp(12px, 3cqw, 34px)';
    }
  }

  function studioRenderScene() {
    const stage = $('#graphic-studio-canvas');
    if (!stage || !studioState) return;
    stage.style.setProperty('--studio-background', studioState.background);
    stage.style.aspectRatio = `${studioState.width} / ${studioState.height}`;
    stage.replaceChildren();
    studioState.elements.forEach((item, index) => {
      const node = el('div', `graphic-studio-item${item.id === studioState.selectedId ? ' is-selected' : ''}`);
      node.dataset.studioItem = item.id;
      node.dataset.layerIndex = String(index);
      studioItemStyle(item, node);
      if (item.type === 'image') {
        const image = el('img');
        image.src = item.src;
        image.alt = item.text || 'Uploaded design image';
        image.draggable = false;
        node.append(image);
      } else if (item.text) node.append(document.createTextNode(item.text));
      if (item.id === studioState.selectedId) node.append(el('span', 'graphic-studio-resize', '↘'));
      stage.append(node);
    });
    if (!studioProEnabled) stage.append(el('span', 'graphic-studio-watermark', 'DIRA PULSE'));
    studioSyncLayerList();
  }

  function studioSyncLayerList() {
    const list = $('[data-studio-layers]');
    if (!list || !studioState) return;
    list.replaceChildren();
    [...studioState.elements].reverse().forEach((item, reverseIndex) => {
      const index = studioState.elements.length - reverseIndex - 1;
      const layer = el('button', `graphic-studio-layer${item.id === studioState.selectedId ? ' is-selected' : ''}`,
        item.type === 'text' ? item.text.slice(0, 22) || 'Text' : item.type === 'image' ? 'Image' : item.type === 'sticker' ? 'Pro sticker' : item.type);
      layer.type = 'button';
      layer.dataset.studioAction = 'select-layer';
      layer.dataset.layerId = item.id;
      layer.title = `Select layer ${index + 1}`;
      list.append(layer);
    });
  }

  function studioSyncControls() {
    const item = studioState?.elements.find((entry) => entry.id === studioState.selectedId);
    const text = $('[data-studio-prop="text"]');
    const color = $('[data-studio-prop="color"]');
    const size = $('[data-studio-prop="fontSize"]');
    const align = $('[data-studio-prop="align"]');
    if (text) text.value = item?.text || '';
    if (color) color.value = item?.color || '#c7f24d';
    if (size) size.value = String(item?.fontSize || 42);
    if (align) align.value = item?.align || 'center';
    const disabled = !item;
    [text, color, size, align].forEach((control) => { if (control) control.disabled = disabled; });
  }

  function studioButton(label, action, secondary = false) {
    const control = el('button', `graphic-studio-button${secondary ? ' is-secondary' : ''}`, label);
    control.type = 'button';
    control.dataset.studioAction = action;
    return control;
  }

  function studioControl(labelText, control) {
    const label = el('label', 'graphic-studio-control');
    label.append(el('span', '', labelText), control);
    return label;
  }

  function studioPropertyControl(type, property, value, options = {}) {
    const control = el(type === 'select' ? 'select' : 'input');
    if (type !== 'select') control.type = type;
    control.dataset.studioProp = property;
    control.value = value;
    if (options.min) control.min = options.min;
    if (options.max) control.max = options.max;
    control.disabled = true;
    return control;
  }

  function studioAdd(type, values = {}) {
    studioCommit();
    const item = studioNewElement(type, values);
    studioState.elements.push(item);
    studioState.selectedId = item.id;
    studioRenderScene();
    studioSyncControls();
  }

  async function studioRequirePro() {
    const assistant = window.DIRAVoiceAssistant;
    if (!assistant?.openImageGenerator) throw new Error('DIRA AI Image Generator is still loading. Please try again.');
    assistant.openImageGenerator();
    return false;
  }

  async function studioExport(pro = false) {
    if (pro && !await studioRequirePro()) return;
    const scale = pro ? 2 : 1;
    const canvas = document.createElement('canvas');
    canvas.width = studioState.width * scale;
    canvas.height = studioState.height * scale;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas export is unavailable in this browser.');
    const transparent = pro && $('[data-studio-transparent]')?.checked;
    if (!transparent) {
      context.fillStyle = studioState.background;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    for (const item of studioState.elements) {
      const x = item.x / 100 * canvas.width;
      const y = item.y / 100 * canvas.height;
      const width = item.width / 100 * canvas.width;
      const height = item.height / 100 * canvas.height;
      if (item.type === 'image') {
        const image = new Image();
        image.src = item.src;
        await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = () => reject(new Error('An uploaded image could not be exported.'));
        });
        context.drawImage(image, x, y, width, height);
      } else if (item.type === 'text') {
        context.fillStyle = item.color;
        context.font = `600 ${Math.max(12, item.fontSize * canvas.width / 960)}px "DM Sans", sans-serif`;
        context.textAlign = item.align;
        const lines = item.text.split('\n');
        const lineHeight = Math.max(12, item.fontSize * canvas.width / 960 * 1.2);
        const anchorX = item.align === 'left' ? x : item.align === 'right' ? x + width : x + width / 2;
        lines.forEach((line, index) => context.fillText(line, anchorX, y + lineHeight * (index + 1), width));
      } else {
        context.fillStyle = item.color;
        if (item.type === 'circle' || item.type === 'sticker') {
          context.beginPath();
          context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillRect(x, y, width, height);
        }
        if (item.text) {
          context.fillStyle = item.type === 'sticker' ? '#111827' : '#07101b';
          context.font = `700 ${Math.max(12, height * 0.48)}px sans-serif`;
          context.textAlign = 'center';
          context.textBaseline = 'middle';
          context.fillText(item.text, x + width / 2, y + height / 2, width * 0.9);
          context.textBaseline = 'alphabetic';
        }
      }
    }
    if (!studioProEnabled) {
      context.fillStyle = 'rgba(25,34,48,.48)';
      context.font = `${Math.max(12, canvas.width * 0.015)}px sans-serif`;
      context.textAlign = 'right';
      context.fillText('DIRA PULSE', canvas.width - canvas.width * 0.025, canvas.height - canvas.width * 0.025);
    }
    const blob = await canvasBlob(canvas, 'image/png');
    downloadBlob(blob, 'dira-pulse-design.png');
    setStatus(`${pro ? 'High-resolution Pro' : 'Standard-size'} PNG exported.`, 'success');
  }

  function handleStudioPointerDown(event) {
    if (!studioState || event.button !== 0) return;
    const stage = event.currentTarget;
    const node = event.target.closest('[data-studio-item]');
    if (!node) {
      studioState.selectedId = null;
      studioRenderScene();
      studioSyncControls();
      return;
    }
    const item = studioState.elements.find((entry) => entry.id === node.dataset.studioItem);
    if (!item) return;
    studioState.selectedId = item.id;
    studioSyncControls();
    node.classList.add('is-selected');
    studioSyncLayerList();
    studioCommit();
    const resize = event.target.closest('.graphic-studio-resize');
    const bounds = stage.getBoundingClientRect();
    studioDrag = {
      id: item.id,
      mode: resize ? 'resize' : 'move',
      startX: event.clientX,
      startY: event.clientY,
      x: item.x,
      y: item.y,
      width: item.width,
      height: item.height,
      stageWidth: bounds.width,
      stageHeight: bounds.height,
    };
    event.preventDefault();
  }

  function handleStudioPointerMove(event) {
    if (!studioDrag || !studioState) return;
    const item = studioState.elements.find((entry) => entry.id === studioDrag.id);
    const node = $(`[data-studio-item="${studioDrag.id}"]`);
    if (!item || !node) return;
    const dx = (event.clientX - studioDrag.startX) / studioDrag.stageWidth * 100;
    const dy = (event.clientY - studioDrag.startY) / studioDrag.stageHeight * 100;
    if (studioDrag.mode === 'resize') {
      item.width = Math.max(5, Math.min(95 - item.x, studioDrag.width + dx));
      item.height = Math.max(5, Math.min(95 - item.y, studioDrag.height + dy));
    } else {
      item.x = Math.max(0, Math.min(100 - item.width, studioDrag.x + dx));
      item.y = Math.max(0, Math.min(100 - item.height, studioDrag.y + dy));
    }
    studioItemStyle(item, node);
  }

  function handleStudioPointerUp() {
    studioDrag = null;
  }

  async function handleStudioAction(action, event) {
    if (!studioState) return false;
    if (action === 'add-text') studioAdd('text');
    else if (action === 'add-rect') studioAdd('rect');
    else if (action === 'add-circle') studioAdd('circle');
    else if (action === 'select-layer') {
      studioState.selectedId = event.target.closest('[data-layer-id]').dataset.layerId;
      studioRenderScene();
      studioSyncControls();
    } else if (action === 'delete') {
      if (!studioState.selectedId) throw new Error('Select an element to delete.');
      studioCommit();
      studioState.elements = studioState.elements.filter((item) => item.id !== studioState.selectedId);
      studioState.selectedId = null;
      studioRenderScene();
      studioSyncControls();
    } else if (action === 'layer-up' || action === 'layer-down') {
      const index = studioState.elements.findIndex((item) => item.id === studioState.selectedId);
      const next = index + (action === 'layer-up' ? 1 : -1);
      if (index < 0 || next < 0 || next >= studioState.elements.length) return true;
      studioCommit();
      [studioState.elements[index], studioState.elements[next]] = [studioState.elements[next], studioState.elements[index]];
      studioRenderScene();
    } else if (action === 'undo' || action === 'redo') {
      const source = action === 'undo' ? studioUndo : studioRedo;
      const destination = action === 'undo' ? studioRedo : studioUndo;
      if (!source.length) return true;
      destination.push(studioSnapshot());
      studioApplySnapshot(source.pop());
    } else if (action === 'clear') {
      if (!studioState.elements.length) return true;
      studioCommit();
      studioState.elements = [];
      studioState.selectedId = null;
      studioRenderScene();
      studioSyncControls();
    } else if (action === 'check-pro') {
      const assistant = window.DIRAVoiceAssistant;
      if (!assistant?.openImageGenerator) throw new Error('DIRA AI Image Generator is still loading. Please try again.');
      assistant.openImageGenerator();
    } else if (action === 'toggle-transparent') {
      if (!await studioRequirePro()) $('[data-studio-transparent]').checked = false;
    } else if (action === 'pro-preset') {
      if (!await studioRequirePro()) return true;
      studioCommit();
      studioState.background = '#0c1424';
      studioState.elements = [
        studioNewElement('text', { x: 12, y: 18, width: 76, height: 24, text: 'YOUR BIG IDEA', color: '#c7f24d', fontSize: 72, align: 'center' }),
        studioNewElement('text', { x: 18, y: 55, width: 64, height: 15, text: 'Make it impossible to ignore.', color: '#ffffff', fontSize: 36, align: 'center' }),
      ];
      studioState.selectedId = studioState.elements[0].id;
      studioRenderScene();
      studioSyncControls();
    } else if (action === 'pro-sticker') {
      if (!await studioRequirePro()) return true;
      studioAdd('sticker');
    } else if (action === 'export') {
      await studioExport(false);
    } else if (action === 'pro-export') {
      await studioExport(true);
    }
    return true;
  }

  function handleStudioInput(event) {
    if (!studioState) return;
    const inputControl = event.target.closest('[data-studio-prop]');
    if (!inputControl) return;
    const item = studioState.elements.find((entry) => entry.id === studioState.selectedId);
    if (!item) return;
    const property = inputControl.dataset.studioProp;
    if (property === 'fontSize') {
      const size = Number(inputControl.value);
      if (!Number.isFinite(size) || size < 12 || size > 160) return;
      item[property] = size;
    } else item[property] = inputControl.value;
    const node = $(`[data-studio-item="${item.id}"]`);
    if (node) {
      if (property === 'text') {
        const textNode = [...node.childNodes].find((child) => child.nodeType === Node.TEXT_NODE);
        if (textNode) textNode.textContent = item.text;
        else node.insertBefore(document.createTextNode(item.text), node.firstChild);
      }
      studioItemStyle(item, node);
    }
    if (property === 'text') studioSyncLayerList();
  }

  async function handleStudioUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Choose a PNG, JPEG, or WebP image.');
    if (file.size > 10 * 1024 * 1024) throw new Error('Choose an image smaller than 10 MB.');
    const src = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('The selected image could not be read.'));
      reader.readAsDataURL(file);
    });
    studioAdd('image', { src, text: file.name, width: 35, height: 30 });
  }

  function output() {
    const result = el('div', 'tools-output');
    result.dataset.output = 'true';
    $('#tools-workspace-content').append(result);
    return result;
  }

  function renderTool(id) {
    const content = $('#tools-workspace-content');
    const fileAccept = 'image/jpeg,image/png,image/webp';
    if (id === 'graphic-design-studio' || id === 'dira-image-generator') {
      const assistant = window.DIRAVoiceAssistant;
      if (!assistant?.openImageGenerator) throw new Error('DIRA AI Image Generator is still loading. Please try again.');
      assistant.openImageGenerator();
      return;
    }
    if (id === 'business-email-transformer') {
      content.append(
        field('Rough notes or key points', (() => {
          const notes = el('textarea');
          notes.name = 'roughText';
          notes.rows = 8;
          notes.maxLength = 6000;
          notes.required = true;
          notes.placeholder = 'Add the key points, request, context, and any important details to include…';
          return notes;
        })()),
        formGrid(
          field('Tone', select('tone', [
            ['formal', 'Formal / Corporate'],
            ['diplomatic', 'Diplomatic / Negotiation'],
            ['urgent', 'Urgent Follow-up'],
            ['decline', 'Polite Decline'],
          ])),
          field('Target audience', select('audience', [
            ['client', 'Client'],
            ['supplier', 'Supplier'],
            ['investor', 'Investor'],
            ['colleague', 'Colleague'],
          ])),
        ),
        button('Transform into a professional email', 'transform-email'),
      );
      return;
    }
    if (id === 'compress-pdf' || id === 'pdf-to-jpg' || id === 'pdf-split') {
      const file = setFile('pdf');
      file.accept = 'application/pdf,.pdf';
      const fields = [field('PDF file', file)];
      if (id === 'compress-pdf') {
        const scale = input('number', 'scale', { value: '0.8', min: '0.25', max: '1', step: '0.05' });
        const quality = input('number', 'quality', { value: '0.72', min: '0.2', max: '1', step: '0.05' });
        fields.push(field('Render scale (0.25–1)', scale), field('JPEG quality (0.2–1)', quality));
      }
      if (id === 'pdf-split') fields.push(field('Pages to extract (e.g. 1,3-5)', input('text', 'pages', { required: true, placeholder: '1,3-5' })));
      content.append(formGrid(...fields), button(id === 'pdf-to-jpg' ? 'Convert pages to JPG' : id === 'pdf-split' ? 'Extract pages' : 'Compress PDF'));
      return;
    }
    if (id === 'pdf-merge' || id === 'image-to-pdf') {
      const file = setFile('files');
      file.multiple = true;
      file.accept = id === 'pdf-merge' ? 'application/pdf,.pdf' : fileAccept;
      content.append(field(id === 'pdf-merge' ? 'PDF files (merge in selected order)' : 'Image files', file), button(id === 'pdf-merge' ? 'Merge PDFs' : 'Create A4 PDF'));
      return;
    }
    if (id === 'passport-photo') {
      const file = setFile('image');
      file.accept = fileAccept;
      const size = select('size', [['2x2', '2 × 2 inches'], ['35x45', '35 × 45 mm']]);
      const dpi = input('number', 'dpi', { value: '300', min: '72', max: '600', step: '1' });
      const background = select('background', [['white', 'White background'], ['#d8efff', 'Light blue background']]);
      content.append(formGrid(field('Photo', file), field('Print size', size), field('DPI', dpi), field('Background', background)), button('Create passport photo'));
      return;
    }
    if (id === 'image-compress') {
      const file = setFile('image');
      file.accept = fileAccept;
      const quality = input('range', 'quality', { value: '0.75', min: '0.1', max: '1', step: '0.05' });
      const target = input('number', 'targetKb', { min: '1', step: '1', placeholder: 'Optional target KB' });
      content.append(formGrid(field('Image', file), field('JPEG quality', quality), field('Target size (KB, optional)', target)), el('p', 'tools-output', 'Quality: 75% · Choose an image to estimate output size.'));
      quality.addEventListener('input', () => { content.querySelector('.tools-output').textContent = `JPEG quality: ${Math.round(Number(quality.value) * 100)}%`; });
      file.addEventListener('change', () => {
        if (file.files[0]) content.querySelector('.tools-output').textContent = `Original: ${formatBytes(file.files[0].size)} · Quality: ${Math.round(Number(quality.value) * 100)}%`;
      });
      content.append(button('Compress image'));
      return;
    }
    if (id === 'image-resize') {
      const file = setFile('image');
      file.accept = fileAccept;
      const width = input('number', 'width', { value: '800', min: '1', max: '12000', required: true });
      const height = input('number', 'height', { value: '600', min: '1', max: '12000', required: true });
      const lock = input('checkbox', 'lock', { checked: true });
      content.append(formGrid(field('Image', file), field('Width (px)', width), field('Height (px)', height), field('Lock aspect ratio', lock)), button('Resize image'));
      wireAspectLock(width, height, lock);
      return;
    }
    if (id === 'format-converter') {
      const file = setFile('image');
      file.accept = fileAccept;
      const format = select('format', [['image/png', 'PNG'], ['image/jpeg', 'JPEG'], ['image/webp', 'WebP']]);
      content.append(formGrid(field('Image', file), field('Output format', format)), button('Convert image'));
      return;
    }
    if (id === 'image-crop') {
      const file = setFile('image');
      file.accept = fileAccept;
      const canvas = el('canvas', 'tools-preview');
      canvas.dataset.cropCanvas = 'true';
      canvas.width = 1;
      canvas.height = 1;
      content.append(field('Image', file), canvas, el('p', 'tools-output', 'Drag over the image to select the crop area.'), button('Create crop preview'));
      file.addEventListener('change', () => loadCropImage(file.files[0], canvas).catch((error) => setStatus(error.message, 'error')));
      return;
    }
    if (id === 'whatsapp-link') {
      const number = input('tel', 'phone', { required: true, placeholder: '2547XXXXXXXX or 07XXXXXXXX' });
      const message = el('textarea');
      message.name = 'message';
      message.rows = 4;
      message.placeholder = 'Optional message';
      content.append(formGrid(field('Phone number', number), field('Message', message)), button('Generate link'));
      return;
    }
    if (id === 'qr-generator') {
      const text = el('textarea');
      text.name = 'text';
      text.required = true;
      text.rows = 3;
      text.placeholder = 'Enter text or a URL';
      content.append(field('Text or URL', text), button('Generate QR'));
      return;
    }
    if (id === 'age-calculator') {
      content.append(field('Date and time of birth', input('datetime-local', 'birthdate', { required: true })), button('Calculate age'));
      return;
    }
    if (id === 'file-size') {
      const amount = input('number', 'amount', { value: '1', min: '0', step: 'any', required: true });
      const from = select('from', [['B', 'Bytes (B)'], ['KB', 'Kilobytes (KB)'], ['MB', 'Megabytes (MB)'], ['GB', 'Gigabytes (GB)'], ['TB', 'Terabytes (TB)']]);
      const to = select('to', [['B', 'Bytes (B)'], ['KB', 'Kilobytes (KB)'], ['MB', 'Megabytes (MB)'], ['GB', 'Gigabytes (GB)'], ['TB', 'Terabytes (TB)']]);
      content.append(formGrid(field('Value', amount), field('From', from), field('To', to)), button('Convert size'));
      return;
    }
    if (id === 'letter-maker') {
      const localToday = new Date();
      localToday.setMinutes(localToday.getMinutes() - localToday.getTimezoneOffset());
      const dateValue = localToday.toISOString().slice(0, 10);
      const preset = select('preset', [
        ['formal', 'Formal Letter'],
        ['official', 'Official Letter (RE + Two Addresses)'],
      ]);
      const textarea = (name, value, rows = 3) => Object.assign(el('textarea'), { name, value, rows, required: true });
      const closingSelect = (name) => select(name, [
        ['sincerely', 'Sincerely,'],
        ['faithfully', 'Yours faithfully,'],
      ]);
      const formal = el('div');
      formal.dataset.letterPreset = 'formal';
      formal.append(
        formGrid(field('Sender name', input('text', 'formalSenderName', { value: 'Jane Mwangi', required: true })), field('Sender address', textarea('formalSenderAddress', '12 Riverside Drive, Nairobi, Kenya', 2))),
        formGrid(field('Sender phone', input('tel', 'formalSenderPhone', { value: '+254 700 000 000', required: true })), field('Sender email', input('email', 'formalSenderEmail', { value: 'jane.mwangi@example.com', required: true }))),
        formGrid(field('Date', input('date', 'formalDate', { value: dateValue, required: true })), field('Recipient name', input('text', 'formalRecipientName', { value: 'David Otieno', required: true }))),
        formGrid(field('Recipient title', input('text', 'formalRecipientTitle', { value: 'Programme Manager', required: true })), field('Recipient organization', input('text', 'formalRecipientOrganization', { value: 'Community Learning Centre', required: true }))),
        field('Recipient address', textarea('formalRecipientAddress', 'P.O. Box 12345, Nairobi, Kenya', 2)),
        formGrid(field('Subject', input('text', 'formalSubject', { value: 'Request for information about the training programme', required: true })), field('Salutation', input('text', 'formalSalutation', { value: 'Dear Mr. Otieno,', required: true }))),
        field('Paragraph 1', textarea('formalParagraph1', 'I am writing to request further information about the upcoming community digital skills training programme. I am particularly interested in the schedule and registration requirements.')),
        field('Paragraph 2', textarea('formalParagraph2', 'Thank you for considering my request. I would be pleased to provide any further information you may need and look forward to hearing from you.')),
        formGrid(field('Closing', closingSelect('formalClosing')), field('Printed name', input('text', 'formalPrintedName', { value: 'Jane Mwangi', required: true }))),
        field('Title (optional)', input('text', 'formalTitle', { value: 'Community Programme Volunteer' })),
      );
      const official = el('div');
      official.dataset.letterPreset = 'official';
      official.hidden = true;
      official.append(
        formGrid(field('Sender name', input('text', 'officialSenderName', { value: 'Jane Mwangi', required: true })), field('Sender Address', textarea('officialSenderAddress', '12 Riverside Drive\nNairobi, Kenya\nPhone: +254 700 000 000\nEmail: jane.mwangi@example.com', 4))),
        formGrid(field('Date', input('date', 'officialDate', { value: dateValue, required: true })), field('Recipient name', input('text', 'officialRecipientName', { value: 'David Otieno', required: true }))),
        formGrid(field('Recipient title', input('text', 'officialRecipientTitle', { value: 'Operations Manager', required: true })), field('Recipient organization', input('text', 'officialRecipientOrganization', { value: 'Community Learning Centre', required: true }))),
        field('Recipient / Inside Address', textarea('officialRecipientAddress', 'Acacia House, 2nd Floor\nKenyatta Avenue\nP.O. Box 12345, Nairobi, Kenya', 3)),
        formGrid(field('RE: Subject', input('text', 'officialSubject', { value: 'REQUEST FOR A MEETING ABOUT COMMUNITY DIGITAL SERVICES', required: true })), field('Salutation', input('text', 'officialSalutation', { value: 'Dear Mr. Otieno,', required: true }))),
        field('Opening paragraph', textarea('officialParagraph1', 'I am writing on behalf of our community programme to request a meeting with your team.')),
        field('Additional paragraph', textarea('officialParagraph2', 'We would welcome the opportunity to discuss how digital skills training can support local residents and small businesses. Please let me know a suitable date and time.')),
        formGrid(field('Formal closing', closingSelect('officialClosing')), field('Printed name', input('text', 'officialPrintedName', { value: 'Jane Mwangi', required: true }))),
        field('Title', input('text', 'officialTitle', { value: 'Programme Coordinator', required: true })),
      );
      preset.addEventListener('change', () => {
        formal.hidden = preset.value !== 'formal';
        official.hidden = preset.value !== 'official';
      });
      content.append(field('Letter preset', preset), formal, official);
      currentPreviewUpdater = attachDocumentOutput('Letter', letterMarkup, validateLetter);
      currentPreviewUpdater();
      return;
    }
    if (id === 'vat-calculator') {
      content.append(formGrid(field('Amount (KES)', input('number', 'amount', { min: '0', step: '0.01', required: true })), field('Pricing', select('mode', [['exclusive', 'VAT-exclusive (add VAT)'], ['inclusive', 'VAT-inclusive (extract VAT)']]))), button('Calculate VAT'));
      return;
    }
    if (id === 'percentage-calculator') {
      content.append(formGrid(
        field('Calculation', select('mode', [['discount', 'Discount'], ['markup', 'Markup'], ['margin', 'Profit margin']])),
        field('Cost / original amount (KES)', input('number', 'base', { min: '0', step: '0.01', required: true })),
        field('Discount / markup / margin (%)', input('number', 'rate', { min: '0', max: '10000', step: '0.01', required: true })),
      ), button('Calculate'));
      return;
    }
    if (id === 'invoice-maker') {
      const kind = select('kind', [['invoice', 'Invoice'], ['receipt', 'Receipt']]);
      const business = input('text', 'business', { required: true, value: 'DIRA PULSE TECHNOLOGIES' });
      const clientName = input('text', 'customer', { required: true });
      const vat = input('checkbox', 'vat', { checked: true });
      const lines = el('div', 'tools-line-items');
      lines.dataset.lines = 'true';
      const controls = el('div', 'tools-actions');
      controls.append(button('Add item', 'add-line', true));
      content.append(formGrid(field('Document type', kind), field('Business name', business), field('Customer', clientName), field('Include 16% VAT', vat)), lines, controls);
      addInvoiceLine(lines);
      currentPreviewUpdater = attachDocumentOutput(() => formValue('kind').value === 'receipt' ? 'Receipt' : 'Invoice', invoiceMarkup, validateInvoice);
      currentPreviewUpdater();
      return;
    }
    if (id === 'mpesa-sheet') {
      content.append(formGrid(
        field('Business / shop name', input('text', 'business', { value: 'DIRA PULSE TECHNOLOGIES', required: true })),
        field('Payment type', select('kind', [['paybill', 'Paybill'], ['till', 'Buy Goods Till']])),
        field('Paybill / Till number', input('text', 'number', { required: true })),
        field('Account name / number', input('text', 'account')),
      ));
      currentPreviewUpdater = attachDocumentOutput('M-Pesa Payment Sheet', mpesaMarkup, validateRequiredFields);
      currentPreviewUpdater();
      return;
    }
    if (id === 'cv-checklist') {
      const presetEntries = Object.entries(CV_SAMPLE_PRESETS);
      const preset = select('cvPreset', presetEntries.map(([key, sample]) => [key, sample.label]));
      const cvName = (key, name) => `cv-${key}-${name}`;
      const textArea = (name, value, rows = 4) => Object.assign(el('textarea'), { name, value, rows, required: true });
      const buildPreset = (key, sample) => {
        const section = el('div');
        section.dataset.cvPreset = key;
        section.hidden = key !== 'engineering';
        section.append(
          el('h3', '', 'Header'),
          formGrid(
            field('Full name', input('text', cvName(key, 'name'), { value: sample.name, required: true })),
            field('Professional title', input('text', cvName(key, 'title'), { value: sample.title, required: true })),
          ),
          formGrid(
            field('Email', input('email', cvName(key, 'email'), { value: sample.email, required: true })),
            field('Phone', input('tel', cvName(key, 'phone'), { value: sample.phone, required: true })),
            field('Location', input('text', cvName(key, 'location'), { value: sample.location, required: true })),
          ),
          el('h3', '', 'Professional Summary'),
          field('Professional summary', textArea(cvName(key, 'summary'), sample.summary)),
          el('h3', '', 'Work Experience'),
        );
        sample.jobs.forEach((job, index) => {
          const suffix = `job${index + 1}`;
          section.append(
            formGrid(
              field(`Role title ${index + 1}`, input('text', cvName(key, `${suffix}-role`), { value: job.role, required: true })),
              field(`Organization ${index + 1}`, input('text', cvName(key, `${suffix}-organization`), { value: job.organization, required: true })),
            ),
            formGrid(
              field(`Location ${index + 1}`, input('text', cvName(key, `${suffix}-location`), { value: job.location, required: true })),
              field(`Date range ${index + 1}`, input('text', cvName(key, `${suffix}-dates`), { value: job.dates, required: true })),
            ),
            field(`Responsibility bullets ${index + 1} (Lead: detail)`, textArea(cvName(key, `${suffix}-bullets`), job.bullets, 5)),
          );
        });
        section.append(
          el('h3', '', 'Education'),
          field('Education (one qualification per line)', textArea(cvName(key, 'education'), sample.education, 3)),
          el('h3', '', 'Leadership & Memberships'),
          field('Leadership & memberships', textArea(cvName(key, 'leadership'), sample.leadership, 3)),
          el('h3', '', 'Technical Skills'),
          field('Technical skills (one per line)', textArea(cvName(key, 'technical-skills'), sample.technicalSkills, 4)),
          el('h3', '', 'Professional and Business Skills'),
          field('Professional and business skills (one per line)', textArea(cvName(key, 'business-skills'), sample.businessSkills, 4)),
          el('h3', '', 'Interests and Hobbies'),
          field('Interests and hobbies (one per line)', textArea(cvName(key, 'interests'), sample.interests, 3)),
          el('h3', '', 'References'),
          field('References', textArea(cvName(key, 'references'), sample.references, 2)),
        );
        return section;
      };
      const sections = presetEntries.map(([key, sample]) => buildPreset(key, sample));
      preset.addEventListener('change', () => {
        sections.forEach((section) => { section.hidden = section.dataset.cvPreset !== preset.value; });
      });
      content.append(field('CV sample preset', preset), ...sections);
      currentPreviewUpdater = attachDocumentOutput('CV', cvMarkup, validateCv);
      currentPreviewUpdater();
      return;
    }
    if (id === 'business-checklist') {
      const list = el('div', 'tools-checklist');
      list.dataset.checklist = id;
      const saved = readChecklists()[id] || [];
      CHECKLISTS[id].forEach((item, index) => {
        const label = el('label', 'tools-check-item');
        const checkbox = input('checkbox', `item-${index}`);
        checkbox.checked = saved.includes(index);
        checkbox.dataset.checkIndex = String(index);
        label.append(checkbox, el('span', '', item));
        list.append(label);
      });
      const progress = el('p', 'tools-check-progress');
      progress.dataset.progress = 'true';
      content.append(list, progress);
      updateChecklistProgress(list);
      currentPreviewUpdater = attachDocumentOutput(TITLES.get(id), () => checklistMarkup(id), () => {});
      currentPreviewUpdater();
    }
  }

  function readChecklists() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (error) {
      console.error('Could not read saved checklists:', error);
      return {};
    }
  }

  function saveChecklist(list) {
    const saved = readChecklists();
    saved[list.dataset.checklist] = [...list.querySelectorAll('[data-check-index]:checked')].map((item) => Number(item.dataset.checkIndex));
    localStorage.setItem(CHECKLIST_KEY, JSON.stringify(saved));
    updateChecklistProgress(list);
  }

  function updateChecklistProgress(list) {
    const total = list.querySelectorAll('[data-check-index]').length;
    const completed = list.querySelectorAll('[data-check-index]:checked').length;
    const progress = list.parentElement.querySelector('[data-progress]');
    progress.textContent = `${completed} of ${total} complete`;
  }

  function wireAspectLock(width, height, lock) {
    let ratio = Number(width.value) / Number(height.value);
    width.addEventListener('input', () => {
      if (lock.checked && ratio > 0) height.value = String(Math.max(1, Math.round(Number(width.value) / ratio)));
      ratio = Number(width.value) / Number(height.value);
    });
    height.addEventListener('input', () => {
      if (lock.checked && ratio > 0) width.value = String(Math.max(1, Math.round(Number(height.value) * ratio)));
      ratio = Number(width.value) / Number(height.value);
    });
  }

  function getForm() {
    return $('#tools-workspace-content');
  }

  function formValue(name) {
    return getForm().querySelector(`[name="${name}"]`);
  }

  function setOutput(message) {
    let box = $('#tools-workspace-content [data-result="true"]');
    if (!box) {
      box = output();
      box.dataset.result = 'true';
    }
    box.replaceChildren();
    const preview = el('div', 'tools-text-preview');
    preview.append(el('p', '', message));
    appendPreviewWatermark(preview);
    box.append(preview);
    setStatus('Completed.', 'success');
    return box;
  }

  function createLockedOutputButton(label, deliver, validate = () => {}, onLocked, prepare) {
    const wrapper = el('div', 'tools-locked-output');
    const control = button(label, 'locked-output', true);
    control.addEventListener('click', () => {
      let prepared;
      try {
        validate();
        prepared = prepare?.();
      } catch (error) {
        setStatus(error.message, 'error');
        return;
      }
      control.disabled = true;
      requestTool(currentTool, async () => {
        removePreviewWatermarks();
        await deliver(prepared);
      }, () => {
        prepared?.close?.();
        onLocked?.();
      }).catch((error) => {
        prepared?.close?.();
        console.error('Could not deliver tool output:', error);
        setStatus(error.message || 'The output could not be delivered.', 'error');
      }).finally(() => { control.disabled = false; });
    });
    wrapper.append(control);
    if (unlockedToolId !== currentTool) {
      wrapper.append(el('small', 'tools-output-lock-note', `Preview is free. Pay KES ${PRICES.get(currentTool) || FEE} to download.`));
    }
    return wrapper;
  }

  function appendPreviewWatermark(container) {
    if (unlockedToolId === currentTool) {
      container.dataset.paid = 'true';
      return;
    }
    container.append(el('span', 'tools-preview-watermark', 'PREVIEW'));
  }

  function removePreviewWatermarks() {
    if (unlockedToolId !== currentTool) throw new Error(PREVIEW_PRINT_NOTICE);
    const content = $('#tools-workspace-content');
    content.dataset.paid = 'true';
    content.querySelectorAll('.tools-document-preview,.tools-preview-frame,.tools-text-preview').forEach((preview) => {
      preview.dataset.paid = 'true';
    });
    content.querySelectorAll('.tools-preview-watermark,.tools-preview-badge,.tools-output-lock-note').forEach((node) => node.remove());
  }

  function showPreviewPrintNotice() {
    if ($('#tools-paywall').open) setPaywallStatus(PREVIEW_PRINT_NOTICE, 'error');
    else setStatus(PREVIEW_PRINT_NOTICE, 'error');
  }

  function blockUnpaidPreviewContextMenu(event) {
    if (!(event.target instanceof Element)) return;
    const preview = event.target.closest(UNPAID_PREVIEW_SELECTOR);
    if (!preview || preview.dataset.paid === 'true') return;
    event.preventDefault();
    showPreviewPrintNotice();
  }

  function blockUnpaidPreviewShortcuts(event) {
    if (!$('#tools-workspace').open
      || !$('#tools-workspace-content').querySelector(UNPAID_PREVIEW_SELECTOR)
      || !(event.ctrlKey || event.metaKey)
      || !['p', 's'].includes(event.key.toLowerCase())) return;
    event.preventDefault();
    showPreviewPrintNotice();
  }

  function setTextResult(message, filename) {
    const box = setOutput(message);
    markOutputPreview(box);
    box.append(createLockedOutputButton('Download result', () => {
      downloadBlob(new Blob([message], { type: 'text/plain;charset=utf-8' }), filename);
    }));
    return box;
  }

  function markOutputPreview(box) {
    if (unlockedToolId !== currentTool && !box.querySelector('.tools-preview-watermark,.tools-preview-badge')) {
      box.prepend(el('span', 'tools-preview-badge', 'PREVIEW'));
    }
  }

  function appendFileDownloads(box, files) {
    markOutputPreview(box);
    const downloads = el('div', 'tools-download-list');
    files.forEach(({ createBlob, filename }, index) => {
      downloads.append(createLockedOutputButton(
        files.length > 1 ? `Download page ${index + 1} JPG` : 'Download result',
        async () => downloadBlob(await createBlob(), filename),
      ));
    });
    box.append(downloads);
  }

  function outputContainer() {
    let box = $('#tools-workspace-content [data-result="true"]');
    if (!box) {
      box = output();
      box.dataset.result = 'true';
    }
    return box;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = el('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function imageFromFile(file) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      const url = URL.createObjectURL(file);
      image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
      image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image file.')); };
      image.src = url;
    });
  }

  function canvasBlob(canvas, type = 'image/jpeg', quality = 0.9) {
    return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('The browser could not encode the image.')), type, quality));
  }

  function fileBytes(file) {
    return file.arrayBuffer();
  }

  function requireLibraries(name) {
    if (name === 'pdf' && !window.PDFLib?.PDFDocument) throw new Error('PDF library did not load. Refresh and try again.');
    if (name === 'pdfjs' && !window.pdfjsLib?.getDocument) throw new Error('PDF renderer did not load. Refresh and try again.');
    if (name === 'qr' && typeof window.QRCode !== 'function') throw new Error('QR library did not load. Refresh and try again.');
  }

  async function loadPdf(file) {
    requireLibraries('pdfjs');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    return window.pdfjsLib.getDocument({ data: new Uint8Array(await fileBytes(file)) }).promise;
  }

  async function buildCompressedPdf(file, scale, quality) {
    requireLibraries('pdf');
    const source = await loadPdf(file);
    const outputPdf = await window.PDFLib.PDFDocument.create();
    for (let index = 1; index <= source.numPages; index += 1) {
      setStatus(`Compressing PDF page ${index} of ${source.numPages}…`);
      const page = await source.getPage(index);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const jpg = await canvasBlob(canvas, 'image/jpeg', quality);
      const embedded = await outputPdf.embedJpg(await jpg.arrayBuffer());
      const size = page.getViewport({ scale: 1 });
      const outputPage = outputPdf.addPage([size.width, size.height]);
      outputPage.drawImage(embedded, { x: 0, y: 0, width: size.width, height: size.height });
      canvas.width = 1;
      canvas.height = 1;
    }
    return new Blob([await outputPdf.save()], { type: 'application/pdf' });
  }

  async function compressPdf(file, scale, quality) {
    requireLibraries('pdf');
    const source = await loadPdf(file);
    const firstPage = await source.getPage(1);
    const viewport = firstPage.getViewport({ scale: 0.6 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await firstPage.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    const box = setOutput(`${source.numPages} pages · ${formatBytes(file.size)} source PDF. Page rendering may flatten interactive forms and annotations.`);
    addPreview(canvas, box);
    canvas.width = 1;
    canvas.height = 1;
    appendFileDownloads(box, [{
      createBlob: () => buildCompressedPdf(file, scale, quality),
      filename: `${file.name.replace(/\.pdf$/i, '')}-compressed.pdf`,
    }]);
    setStatus('Preview ready. The compressed PDF is available after unlock.', 'success');
  }

  async function pdfToJpg(file) {
    const pdf = await loadPdf(file);
    if (!pdf.numPages) throw new Error('The PDF has no pages to export.');
    const firstPage = await pdf.getPage(1);
    const previewViewport = firstPage.getViewport({ scale: 0.6 });
    const previewCanvas = document.createElement('canvas');
    previewCanvas.width = Math.ceil(previewViewport.width);
    previewCanvas.height = Math.ceil(previewViewport.height);
    await firstPage.render({ canvasContext: previewCanvas.getContext('2d'), viewport: previewViewport }).promise;
    const box = setOutput(`${pdf.numPages} page${pdf.numPages === 1 ? '' : 's'} ready as JPG${pdf.numPages === 1 ? '' : 's'}.`);
    addPreview(previewCanvas, box);
    previewCanvas.width = 1;
    previewCanvas.height = 1;
    const outputs = Array.from({ length: pdf.numPages }, (_, index) => ({
      filename: `${file.name.replace(/\.pdf$/i, '')}-page-${index + 1}.jpg`,
      createBlob: async () => {
        setStatus(`Rendering page ${index + 1} of ${pdf.numPages}…`);
        const page = await pdf.getPage(index + 1);
        const viewport = page.getViewport({ scale: 1.8 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
        try {
          await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
          return await canvasBlob(canvas, 'image/jpeg', 0.92);
        } finally {
          canvas.width = 1;
          canvas.height = 1;
        }
      },
    }));
    appendFileDownloads(box, outputs);
    setStatus('Preview ready. Download the JPG pages after unlock.', 'success');
  }

  async function buildImagesPdf(files) {
    requireLibraries('pdf');
    const pdf = await window.PDFLib.PDFDocument.create();
    for (const file of files) {
      const image = await imageFromFile(file);
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext('2d').drawImage(image, 0, 0);
      const blob = await canvasBlob(canvas, 'image/jpeg', 0.95);
      const embedded = await pdf.embedJpg(await blob.arrayBuffer());
      const page = pdf.addPage([595.28, 841.89]);
      const margin = 28;
      const factor = Math.min((page.getWidth() - margin * 2) / embedded.width, (page.getHeight() - margin * 2) / embedded.height);
      const width = embedded.width * factor;
      const height = embedded.height * factor;
      page.drawImage(embedded, { x: (page.getWidth() - width) / 2, y: (page.getHeight() - height) / 2, width, height });
      canvas.width = 1;
      canvas.height = 1;
    }
    return new Blob([await pdf.save()], { type: 'application/pdf' });
  }

  function imagesToPdf(files) {
    const box = setOutput(`${files.length} image${files.length === 1 ? '' : 's'} · ${files.length} A4 page${files.length === 1 ? '' : 's'} in the PDF.`);
    appendFileDownloads(box, [{ createBlob: () => buildImagesPdf(files), filename: 'images-a4.pdf' }]);
    setStatus('Preview ready. The A4 PDF is available after unlock.', 'success');
  }

  async function buildMergedPdf(files) {
    requireLibraries('pdf');
    const merged = await window.PDFLib.PDFDocument.create();
    for (const file of files) {
      const pdf = await window.PDFLib.PDFDocument.load(await fileBytes(file));
      const pages = await merged.copyPages(pdf, pdf.getPageIndices());
      pages.forEach((page) => merged.addPage(page));
    }
    return new Blob([await merged.save()], { type: 'application/pdf' });
  }

  async function mergePdfs(files) {
    requireLibraries('pdf');
    let pageCount = 0;
    for (const file of files) {
      const pdf = await window.PDFLib.PDFDocument.load(await fileBytes(file));
      pageCount += pdf.getPageCount();
    }
    const box = setOutput(`${files.length} PDF files · ${pageCount} pages ready to merge.`);
    appendFileDownloads(box, [{ createBlob: () => buildMergedPdf(files), filename: 'merged.pdf' }]);
    setStatus('Preview ready. The merged PDF is available after unlock.', 'success');
  }

  function parsePages(value, total) {
    const indexes = new Set();
    value.split(',').forEach((chunk) => {
      const match = chunk.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!match) throw new Error(`Invalid page range: ${chunk.trim()}`);
      const first = Number(match[1]);
      const last = Number(match[2] || match[1]);
      if (first < 1 || last < first || last > total) throw new Error(`Page numbers must be between 1 and ${total}.`);
      for (let page = first; page <= last; page += 1) indexes.add(page - 1);
    });
    if (!indexes.size) throw new Error('Enter at least one page number.');
    return [...indexes].sort((a, b) => a - b);
  }

  async function buildSplitPdf(file, indexes) {
    requireLibraries('pdf');
    const source = await window.PDFLib.PDFDocument.load(await fileBytes(file));
    const split = await window.PDFLib.PDFDocument.create();
    (await split.copyPages(source, indexes)).forEach((page) => split.addPage(page));
    return new Blob([await split.save()], { type: 'application/pdf' });
  }

  async function splitPdf(file, pagesText) {
    requireLibraries('pdf');
    const source = await window.PDFLib.PDFDocument.load(await fileBytes(file));
    const indexes = parsePages(pagesText, source.getPageCount());
    const box = setOutput(`${indexes.length} of ${source.getPageCount()} pages selected for export.`);
    appendFileDownloads(box, [{
      createBlob: () => buildSplitPdf(file, indexes),
      filename: `${file.name.replace(/\.pdf$/i, '')}-pages.pdf`,
    }]);
    setStatus('Preview ready. The extracted pages are available after unlock.', 'success');
  }

  async function makePassportPhoto(file, size, dpi, background) {
    const image = await imageFromFile(file);
    const ratio = size === '2x2' ? 1 : 35 / 45;
    const outputWidth = size === '2x2' ? dpi * 2 : Math.round(dpi * 35 / 25.4);
    const outputHeight = size === '2x2' ? dpi * 2 : Math.round(dpi * 45 / 25.4);
    const canvas = document.createElement('canvas');
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const context = canvas.getContext('2d');
    context.fillStyle = background;
    context.fillRect(0, 0, outputWidth, outputHeight);
    const cropWidth = image.naturalWidth / image.naturalHeight > ratio ? image.naturalHeight * ratio : image.naturalWidth;
    const cropHeight = image.naturalWidth / image.naturalHeight > ratio ? image.naturalHeight : image.naturalWidth / ratio;
    const sx = (image.naturalWidth - cropWidth) / 2;
    const sy = (image.naturalHeight - cropHeight) / 2;
    context.drawImage(image, sx, sy, cropWidth, cropHeight, 0, 0, outputWidth, outputHeight);
    const box = setOutput(`${outputWidth} × ${outputHeight} px · ${dpi} DPI. Center-cropped; adjust the source framing before upload if needed.`);
    addPreview(canvas, box);
    appendFileDownloads(box, [{ createBlob: () => canvasBlob(canvas, 'image/jpeg', 0.95), filename: `passport-${size}-${dpi}dpi.jpg` }]);
    setStatus('Preview ready. The passport photo is available after unlock.', 'success');
  }

  async function compressImage(file, quality) {
    const image = await imageFromFile(file);
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext('2d').drawImage(image, 0, 0);
    const targetKb = Number(formValue('targetKb').value);
    const targetMessage = targetKb > 0 ? ` · target ${targetKb} KB` : '';
    const box = setOutput(`${formatBytes(file.size)} source · ${canvas.width} × ${canvas.height} px · JPEG at ${Math.round(quality * 100)}% quality${targetMessage}.`);
    addPreview(canvas, box);
    appendFileDownloads(box, [{ createBlob: () => canvasBlob(canvas, 'image/jpeg', quality), filename: `${file.name.replace(/\.[^.]+$/, '')}-compressed.jpg` }]);
    setStatus('Preview ready. The compressed image is available after unlock.', 'success');
  }

  async function resizeImage(file, width, height, type = 'image/png') {
    const image = await imageFromFile(file);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (type === 'image/jpeg') {
      context.fillStyle = '#fff';
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(image, 0, 0, width, height);
    const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
    const box = setOutput(`${width} × ${height} px · ${type.replace('image/', '').toUpperCase()}.`);
    addPreview(canvas, box);
    appendFileDownloads(box, [{ createBlob: () => canvasBlob(canvas, type, 0.92), filename: `converted-${width}x${height}.${ext}` }]);
    setStatus('Preview ready. The resized image is available after unlock.', 'success');
  }

  function addPreview(canvas, container = outputContainer()) {
    const preview = document.createElement('canvas');
    preview.className = 'tools-preview';
    const scale = Math.min(1, 1000 / Math.max(canvas.width, canvas.height));
    preview.width = Math.max(1, Math.round(canvas.width * scale));
    preview.height = Math.max(1, Math.round(canvas.height * scale));
    preview.getContext('2d').drawImage(canvas, 0, 0);
    const frame = el('div', 'tools-preview-frame');
    frame.append(preview);
    appendPreviewWatermark(frame);
    container.append(frame);
  }

  async function loadCropImage(file, canvas) {
    if (!file) return;
    const image = await imageFromFile(file);
    const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    cropState = { image, rect: null, start: null };
    canvas.dataset.ready = 'true';
    canvas.onpointerdown = (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) * canvas.width / rect.width;
      const y = (event.clientY - rect.top) * canvas.height / rect.height;
      cropState.start = { x, y };
      cropState.rect = { x, y, width: 0, height: 0 };
      canvas.setPointerCapture(event.pointerId);
    };
    canvas.onpointermove = (event) => {
      if (!cropState?.start) return;
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) * canvas.width / rect.width;
      const y = (event.clientY - rect.top) * canvas.height / rect.height;
      cropState.rect = {
        x: Math.min(cropState.start.x, x),
        y: Math.min(cropState.start.y, y),
        width: Math.abs(x - cropState.start.x),
        height: Math.abs(y - cropState.start.y),
      };
      drawCropSelection(canvas);
    };
    canvas.onpointerup = () => {
      if (cropState) cropState.start = null;
    };
  }

  function drawCropSelection(canvas) {
    if (!cropState) return;
    const context = canvas.getContext('2d');
    context.drawImage(cropState.image, 0, 0, canvas.width, canvas.height);
    const { x, y, width, height } = cropState.rect;
    context.fillStyle = 'rgba(0,0,0,.42)';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.clearRect(x, y, width, height);
    context.drawImage(cropState.image, x / canvas.width * cropState.image.naturalWidth, y / canvas.height * cropState.image.naturalHeight, width / canvas.width * cropState.image.naturalWidth, height / canvas.height * cropState.image.naturalHeight, x, y, width, height);
    context.strokeStyle = '#c7f24d';
    context.lineWidth = Math.max(2, canvas.width / 500);
    context.strokeRect(x, y, width, height);
  }

  async function cropImage() {
    const rect = cropState?.rect;
    if (!rect || rect.width < 2 || rect.height < 2) throw new Error('Choose a crop area by dragging over the image.');
    const previewCanvas = $('[data-crop-canvas]');
    const scaleX = cropState.image.naturalWidth / previewCanvas.width;
    const scaleY = cropState.image.naturalHeight / previewCanvas.height;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(rect.width * scaleX);
    canvas.height = Math.round(rect.height * scaleY);
    canvas.getContext('2d').drawImage(cropState.image, rect.x * scaleX, rect.y * scaleY, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    const box = setOutput(`Crop preview · ${canvas.width} × ${canvas.height} px.`);
    addPreview(canvas, box);
    appendFileDownloads(box, [{ createBlob: () => canvasBlob(canvas, 'image/png'), filename: 'cropped-image.png' }]);
    setStatus('Preview ready. The cropped image is available after unlock.', 'success');
  }

  function formatBytes(bytes) {
    if (!bytes) return '0 B';
    const unit = 1024;
    const names = ['B', 'KB', 'MB', 'GB', 'TB'];
    const index = Math.min(names.length - 1, Math.floor(Math.log(bytes) / Math.log(unit)));
    return `${(bytes / unit ** index).toFixed(index ? 2 : 0)} ${names[index]}`;
  }

  function formatNumber(value) {
    return new Intl.NumberFormat('en-KE', { maximumFractionDigits: 2 }).format(value);
  }

  function calculateAge(birthText) {
    const birth = new Date(birthText);
    const now = new Date();
    if (Number.isNaN(birth.getTime()) || birth > now) throw new Error('Enter a valid date of birth that is not in the future.');
    const addCalendarMonths = (date, monthsToAdd) => {
      const monthStart = new Date(date.getFullYear(), date.getMonth() + monthsToAdd, 1, date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
      const day = Math.min(date.getDate(), new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate());
      monthStart.setDate(day);
      return monthStart;
    };
    let years = now.getFullYear() - birth.getFullYear();
    let anchor = addCalendarMonths(birth, years * 12);
    if (anchor > now) { years -= 1; anchor = addCalendarMonths(birth, years * 12); }
    let months = (now.getFullYear() - anchor.getFullYear()) * 12 + now.getMonth() - anchor.getMonth();
    let monthAnchor = addCalendarMonths(anchor, months);
    if (monthAnchor > now) { months -= 1; monthAnchor = addCalendarMonths(anchor, months); }
    const days = Math.floor((now.getTime() - monthAnchor.getTime()) / 86400000);
    const hours = Math.floor((now.getTime() - birth.getTime()) / 3600000);
    const ageYears = now.getFullYear() - birth.getFullYear();
    let nextBirthday = addCalendarMonths(birth, ageYears * 12);
    if (nextBirthday <= now) nextBirthday = addCalendarMonths(birth, (ageYears + 1) * 12);
    const dayCount = Math.ceil((nextBirthday.getTime() - now.getTime()) / 86400000);
    return { years, months, days, hours, dayCount };
  }

  function printSheet(title, markup, printWindow) {
    if (unlockedToolId !== currentTool) throw new Error(PREVIEW_PRINT_NOTICE);
    const targetWindow = printWindow || window.open('', '_blank');
    if (!targetWindow) throw new Error('Allow pop-ups to print or save this document.');
    const safeTitle = title.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    targetWindow.document.open();
    targetWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${safeTitle}</title><style>body{margin:0;color:#15171a;font:14px/1.6 Arial,sans-serif}.sheet{position:relative;width:210mm;min-height:297mm;margin:auto;padding:22mm;box-sizing:border-box}.sheet:not([data-paid="true"])::before{content:"PREVIEW";position:fixed;top:50%;left:50%;z-index:1;transform:translate(-50%,-50%) rotate(-28deg);color:rgba(17,24,39,.32);font:900 48px Arial,sans-serif;letter-spacing:.16em;white-space:nowrap}.sheet:not([data-paid="true"])::after{content:"${PREVIEW_PRINT_NOTICE}";position:fixed;right:12mm;bottom:8mm;left:12mm;z-index:2;padding:8px;border:1px solid #111;background:#fff;color:#111;font:700 10pt/1.3 Arial,sans-serif;text-align:center}@media print{.sheet{margin:0}.sheet:not([data-paid="true"])::before{display:block!important;opacity:.35!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}.sheet[data-paid="true"]::before,.sheet[data-paid="true"]::after{display:none!important}}</style></head><body><main class="sheet" data-paid="true">${markup}</main><script>window.onload=()=>window.print()<\/script></body></html>`);
    targetWindow.document.close();
  }

  function escapeToolHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }

  function validateRequiredFields() {
    for (const control of getForm().querySelectorAll('[required]')) {
      if (control.type === 'checkbox' ? !control.checked : !control.value.trim()) {
        throw new Error('Complete all required fields before printing or saving.');
      }
    }
  }

  function attachDocumentOutput(title, getMarkup, validate) {
    const preview = el('div', 'tools-document-preview');
    const page = el('div', 'tools-document-page');
    preview.append(page);
    appendPreviewWatermark(preview);
    const refresh = () => {
      page.innerHTML = getMarkup();
    };
    getForm().append(preview, createLockedOutputButton('Print / Save as PDF', (printWindow) => {
      printSheet(typeof title === 'function' ? title() : title, getMarkup(), printWindow);
    }, validate, undefined, () => {
      const printWindow = window.open('', '_blank');
      if (!printWindow) throw new Error('Allow pop-ups to print or save this document.');
      return printWindow;
    }));
    refresh();
    return refresh;
  }

  function validateLetter() {
    const activePreset = formValue('preset').value;
    const fields = getForm().querySelector(`[data-letter-preset="${activePreset}"]`);
    for (const control of fields.querySelectorAll('[required]')) {
      if (!control.value.trim() || !control.checkValidity()) throw new Error('Complete all required fields in the active letter preset before printing or saving.');
    }
  }

  function letterMarkup() {
    const value = (name) => formValue(name).value.trim();
    const text = (name) => escapeToolHtml(value(name));
    const lines = (name) => text(name).replace(/\r?\n/g, '<br>');
    const paragraph = (name) => `<p>${lines(name)}</p>`;
    const date = (name) => {
      const raw = value(name);
      const parsed = new Date(`${raw}T00:00:00`);
      return Number.isNaN(parsed.getTime()) ? escapeToolHtml(raw) : parsed.toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' });
    };
    const closing = (name) => value(name) === 'faithfully' ? 'Yours faithfully,' : 'Sincerely,';
    const signature = (closingText, printedName, title) => `<p>${closingText}</p><p style="margin-top:42px">____________________________<br>${text(printedName)}${value(title) ? `<br>${text(title)}` : ''}</p>`;

    if (value('preset') === 'official') {
      return `<h1>Letter</h1><p>${text('officialSenderName')}<br>${lines('officialSenderAddress')}</p><p style="text-align:right">${date('officialDate')}</p><p>${text('officialRecipientName')}<br>${text('officialRecipientTitle')}<br>${text('officialRecipientOrganization')}<br>${lines('officialRecipientAddress')}</p><p><strong>RE: ${escapeToolHtml(value('officialSubject').toUpperCase())}</strong></p><p>${text('officialSalutation')}</p>${paragraph('officialParagraph1')}${paragraph('officialParagraph2')}${signature(closing('officialClosing'), 'officialPrintedName', 'officialTitle')}`;
    }

    return `<h1>Letter</h1><p>${text('formalSenderName')}<br>${lines('formalSenderAddress')}<br>Phone: ${text('formalSenderPhone')}<br>Email: ${text('formalSenderEmail')}</p><p style="text-align:right">${date('formalDate')}</p><p>${text('formalRecipientName')}<br>${text('formalRecipientTitle')}<br>${text('formalRecipientOrganization')}<br>${lines('formalRecipientAddress')}</p><p><strong>Subject: ${text('formalSubject')}</strong></p><p>${text('formalSalutation')}</p>${paragraph('formalParagraph1')}${paragraph('formalParagraph2')}${signature(closing('formalClosing'), 'formalPrintedName', 'formalTitle')}`;
  }

  function invoiceLines() {
    return [...getForm().querySelectorAll('.tools-line-item')].map((row) => ({
      item: row.querySelector('[name="item"]').value.trim(),
      quantity: Number(row.querySelector('[name="quantity"]').value),
      price: Number(row.querySelector('[name="price"]').value),
    }));
  }

  function validateInvoice() {
    validateRequiredFields();
    const lines = invoiceLines();
    if (!lines.length) throw new Error('Add at least one line item.');
    if (lines.some((line) => !line.item || !Number.isFinite(line.quantity) || line.quantity < 1 || !Number.isFinite(line.price) || line.price < 0)) {
      throw new Error('Enter a description, positive quantity, and non-negative price for every item.');
    }
  }

  function invoiceMarkup() {
    const lines = invoiceLines();
    const subtotal = lines.reduce((sum, line) => sum + (Number.isFinite(line.quantity * line.price) ? line.quantity * line.price : 0), 0);
    const vat = formValue('vat').checked ? subtotal * 0.16 : 0;
    const kind = formValue('kind').value;
    const business = escapeToolHtml(formValue('business').value.trim() || 'Business name');
    const customer = escapeToolHtml(formValue('customer').value.trim() || 'Customer');
    const rows = lines.map((line) => `<tr><td>${escapeToolHtml(line.item || 'Item / service')}</td><td>${Number.isFinite(line.quantity) ? line.quantity : 0}</td><td>KES ${formatNumber(Number.isFinite(line.price) ? line.price : 0)}</td><td>KES ${formatNumber((Number.isFinite(line.quantity) && Number.isFinite(line.price)) ? line.quantity * line.price : 0)}</td></tr>`).join('');
    return `<h1>${kind === 'receipt' ? 'Receipt' : 'Invoice'}</h1><h2>${business}</h2><p>Customer: ${customer}<br>Date: ${new Date().toLocaleDateString('en-KE')}</p><table><thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table><p>Subtotal: KES ${formatNumber(subtotal)}<br>VAT (16%): KES ${formatNumber(vat)}<br><strong>Total: KES ${formatNumber(subtotal + vat)}</strong></p>`;
  }

  function mpesaMarkup() {
    const business = escapeToolHtml(formValue('business').value.trim() || 'Business name');
    const kind = formValue('kind').value;
    const number = escapeToolHtml(formValue('number').value.trim() || 'Paybill / Till number');
    const account = escapeToolHtml(formValue('account').value.trim());
    return `<h1>${business}</h1><h2>PAY WITH M-PESA</h2><p><strong>${kind === 'paybill' ? 'PAYBILL' : 'BUY GOODS TILL'}</strong><br>${number}</p>${account ? `<p>Account: ${account}</p>` : ''}<p>1. Open M-Pesa on your phone.<br>2. Choose ${kind === 'paybill' ? 'Lipa na M-Pesa → Paybill' : 'Lipa na M-Pesa → Buy Goods and Services'}.<br>3. Enter the number shown above${account ? ' and the account number' : ''}.<br>4. Enter the amount and confirm the business name.</p><p>Always confirm the displayed business name before entering your PIN.</p>`;
  }

  function checklistMarkup(id) {
    const list = getForm().querySelector(`[data-checklist="${id}"]`);
    const items = CHECKLISTS[id].map((item, index) => {
      const checked = Boolean(list?.querySelector(`[data-check-index="${index}"]`)?.checked);
      return `<li>${checked ? '&#9745;' : '&#9744;'} ${escapeToolHtml(item)}</li>`;
    }).join('');
    return `<h1>${escapeToolHtml(TITLES.get(id))}</h1><ul class="tools-print-checklist">${items}</ul>`;
  }

  function validateCv() {
    const preset = formValue('cvPreset').value;
    const fields = getForm().querySelector(`[data-cv-preset="${preset}"]`);
    for (const control of fields.querySelectorAll('[required]')) {
      if (!control.value.trim() || !control.checkValidity()) throw new Error('Complete all required fields in the active CV preset before printing or saving.');
    }
  }

  function cvMarkup() {
    const preset = formValue('cvPreset').value;
    const sample = CV_SAMPLE_PRESETS[preset];
    if (!sample) throw new Error('Choose a valid CV sample preset.');
    const fieldName = (name) => `cv-${preset}-${name}`;
    const value = (name) => formValue(fieldName(name)).value.trim();
    const text = (name) => escapeToolHtml(value(name));
    const lines = (name) => value(name).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const listSection = (title, name) => `<h2>${title}</h2><ul>${lines(name).map((line) => `<li>${escapeToolHtml(line)}</li>`).join('')}</ul>`;
    const bulletList = (name) => lines(name).map((line) => {
      const separator = line.indexOf(':');
      if (separator <= 0) return `<li>${escapeToolHtml(line)}</li>`;
      return `<li><strong>${escapeToolHtml(line.slice(0, separator).trim())}:</strong> ${escapeToolHtml(line.slice(separator + 1).trim())}</li>`;
    }).join('');
    const workExperience = [1, 2].map((index) => {
      const prefix = `job${index}-`;
      return `<h3>${text(`${prefix}role`)}</h3><p><strong>${text(`${prefix}organization`)}</strong> · ${text(`${prefix}location`)}<br><em>${text(`${prefix}dates`)}</em></p><ul>${bulletList(`${prefix}bullets`)}</ul>`;
    }).join('');

    return `<h1>${text('name')}</h1><h2>${text('title').toUpperCase()}</h2><p>${text('email')} · ${text('phone')} · ${text('location')}</p><h2>PROFESSIONAL SUMMARY</h2><p>${text('summary').replace(/\r?\n/g, '<br>')}</p><h2>WORK EXPERIENCE</h2>${workExperience}${listSection('EDUCATION', 'education')}${listSection('LEADERSHIP &amp; MEMBERSHIPS', 'leadership')}${listSection('TECHNICAL SKILLS', 'technical-skills')}${listSection('PROFESSIONAL AND BUSINESS SKILLS', 'business-skills')}${listSection('INTERESTS AND HOBBIES', 'interests')}<h2>REFERENCES</h2><p>${text('references')}</p>`;
  }

  function addInvoiceLine(container) {
    const row = el('div', 'tools-line-item');
    const item = input('text', 'item', { required: true, placeholder: 'Item / service' });
    const quantity = input('number', 'quantity', { min: '1', value: '1', step: '1', required: true });
    const price = input('number', 'price', { min: '0', value: '0', step: '0.01', required: true });
    const remove = el('button', '', '×');
    remove.type = 'button';
    remove.dataset.toolAction = 'remove-line';
    remove.setAttribute('aria-label', 'Remove item');
    row.append(field('Description', item), field('Qty', quantity), field('KES each', price), remove);
    container.append(row);
  }

  function runCurrentTool() {
    const id = currentTool;
    const form = getForm();
    if (id === 'compress-pdf') return compressPdf(formValue('pdf').files[0], Number(formValue('scale').value), Number(formValue('quality').value));
    if (id === 'pdf-to-jpg') return pdfToJpg(formValue('pdf').files[0]);
    if (id === 'pdf-merge') return mergePdfs([...formValue('files').files]);
    if (id === 'image-to-pdf') return imagesToPdf([...formValue('files').files]);
    if (id === 'pdf-split') return splitPdf(formValue('pdf').files[0], formValue('pages').value);
    if (id === 'passport-photo') return makePassportPhoto(formValue('image').files[0], formValue('size').value, Number(formValue('dpi').value), formValue('background').value);
    if (id === 'image-compress') return compressImage(formValue('image').files[0], Number(formValue('quality').value));
    if (id === 'image-resize') return resizeImage(formValue('image').files[0], Number(formValue('width').value), Number(formValue('height').value));
    if (id === 'format-converter') {
      const file = formValue('image').files[0];
      return imageFromFile(file).then((image) => {
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        canvas.getContext('2d').drawImage(image, 0, 0);
        const type = formValue('format').value;
        const ext = type === 'image/jpeg' ? 'jpg' : type.split('/')[1];
        const box = setOutput(`${canvas.width} × ${canvas.height} px · ${ext.toUpperCase()}.`);
        addPreview(canvas, box);
        appendFileDownloads(box, [{ createBlob: () => canvasBlob(canvas, type, 0.92), filename: `${file.name.replace(/\.[^.]+$/, '')}.${ext}` }]);
        setStatus('Preview ready. The converted image is available after unlock.', 'success');
        return;
      });
    }
    if (id === 'image-crop') return cropImage();
    if (id === 'whatsapp-link') {
      const phone = normalizePhone(formValue('phone').value);
      if (!phone) throw new Error('Enter a phone number with a valid country code.');
      const url = `https://wa.me/${phone}${formValue('message').value.trim() ? `?text=${encodeURIComponent(formValue('message').value.trim())}` : ''}`;
      setTextResult(url, 'whatsapp-link.txt');
      return;
    }
    if (id === 'qr-generator') {
      requireLibraries('qr');
      const text = formValue('text').value.trim();
      if (!text) throw new Error('Enter text or a URL for your QR code.');
      $('[data-output="true"]')?.remove();
      const wrap = el('div', 'tools-output');
      wrap.dataset.output = 'true';
      wrap.dataset.result = 'true';
      const target = el('div');
      const frame = el('div', 'tools-preview-frame');
      frame.append(target);
      appendPreviewWatermark(frame);
      wrap.append(frame, createLockedOutputButton('Download QR PNG', async () => {
        const qr = target.querySelector('canvas, img');
        if (qr instanceof HTMLCanvasElement) {
          const blob = await new Promise((resolve, reject) => qr.toBlob((result) => result ? resolve(result) : reject(new Error('The browser could not export the QR image.'))));
          downloadBlob(blob, 'qr-code.png');
        } else if (qr?.src) {
          const response = await fetch(qr.src);
          if (!response.ok) throw new Error(`Could not download QR code: HTTP ${response.status}.`);
          downloadBlob(await response.blob(), 'qr-code.png');
        } else throw new Error('The QR image is not ready yet.');
      }));
      form.append(wrap);
      new window.QRCode(target, { text, width: 260, height: 260, colorDark: '#080b12', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.H });
      setStatus('QR preview ready. Download after unlock.', 'success');
      return;
    }
    if (id === 'age-calculator') {
      const age = calculateAge(formValue('birthdate').value);
      setTextResult(`${age.years} years, ${age.months} months, ${age.days} days · ${formatNumber(age.hours)} hours lived · Next birthday in ${age.dayCount} days.`, 'age-calculation.txt');
      return;
    }
    if (id === 'file-size') {
      const powers = { B: 0, KB: 1, MB: 2, GB: 3, TB: 4 };
      const amount = Number(formValue('amount').value);
      const from = formValue('from').value;
      const to = formValue('to').value;
      if (!Number.isFinite(amount) || amount < 0) throw new Error('Enter a valid non-negative size.');
      setTextResult(`${formatNumber(amount)} ${from} = ${formatNumber(amount * 1024 ** (powers[from] - powers[to]))} ${to} (1 KB = 1024 B).`, 'file-size-conversion.txt');
      return;
    }
    if (id === 'vat-calculator') {
      const amount = Number(formValue('amount').value);
      if (amount < 0) throw new Error('Enter a non-negative amount.');
      const inclusive = formValue('mode').value === 'inclusive';
      const net = inclusive ? amount / 1.16 : amount;
      const vat = inclusive ? amount - net : amount * 0.16;
      const total = inclusive ? amount : amount + vat;
      setTextResult(`Net amount: KES ${formatNumber(net)} · VAT (16%): KES ${formatNumber(vat)} · ${inclusive ? 'VAT-inclusive' : 'Total'}: KES ${formatNumber(total)}.`, 'vat-calculation.txt');
      return;
    }
    if (id === 'percentage-calculator') {
      const base = Number(formValue('base').value);
      const rate = Number(formValue('rate').value) / 100;
      const mode = formValue('mode').value;
      if (base < 0 || rate < 0 || !Number.isFinite(base * rate)) throw new Error('Enter valid non-negative values.');
      if (mode === 'discount') setTextResult(`Discount: KES ${formatNumber(base * rate)} · Sale price: KES ${formatNumber(base * (1 - rate))}.`, 'percentage-calculation.txt');
      else if (mode === 'markup') setTextResult(`Markup: KES ${formatNumber(base * rate)} · Selling price: KES ${formatNumber(base * (1 + rate))}.`, 'percentage-calculation.txt');
      else if (rate >= 1) throw new Error('Profit margin must be less than 100%.');
      else setTextResult(`Selling price for a ${formatNumber(rate * 100)}% margin: KES ${formatNumber(base / (1 - rate))} · Profit: KES ${formatNumber(base / (1 - rate) - base)}.`, 'percentage-calculation.txt');
      return;
    }
  }

  function handleWorkspaceClick(event) {
    const studioUnlock = event.target.closest('[data-tool-action="unlock-studio"]');
    if (studioUnlock) {
      studioRequirePro().catch((error) => {
        console.error('Tool access check failed:', error);
        setStatus(`Could not check studio access: ${error.message}`, 'error');
      });
      return;
    }
    const studioAction = event.target.closest('[data-studio-action]')?.dataset.studioAction;
    if (studioAction) {
      handleStudioAction(studioAction, event).catch((error) => {
        console.error('Tool action failed:', error);
        setStatus(error.message || 'The design action could not be completed.', 'error');
      });
      return;
    }
    const action = event.target.closest('[data-tool-action]')?.dataset.toolAction;
    if (!action) return;
    try {
      if (action === 'transform-email') {
        if (!formValue('roughText').value.trim()) throw new Error('Add some notes or key points before transforming.');
        const transformButton = event.target.closest('[data-tool-action]');
        transformButton.disabled = true;
        runEmailTransformation().catch((error) => {
          console.error('Business email transformation failed:', error);
          setStatus(error.message || 'The email could not be transformed.', 'error');
        }).finally(() => { transformButton.disabled = false; });
      } else if (action === 'copy-email') {
        copyTransformedEmail().catch((error) => {
          console.error('Could not copy transformed email:', error);
          setStatus(`Could not copy email: ${error.message}`, 'error');
        });
      } else if (action === 'run') {
        const required = getForm().querySelectorAll('[required]');
        for (const control of required) {
          if (control.type === 'file' && control.multiple ? !control.files.length : control.type === 'file' ? !control.files[0] : !control.value.trim()) {
            throw new Error('Complete all required fields before continuing.');
          }
        }
        for (const control of getForm().querySelectorAll('input[type="number"]')) {
          if (!control.required && control.value === '') continue;
          if (!Number.isFinite(Number(control.value)) || Number(control.value) < Number(control.min || -Infinity) || Number(control.value) > Number(control.max || Infinity)) {
            throw new Error(`Enter a valid value for ${control.closest('label')?.querySelector('span')?.textContent || 'the number field'}.`);
          }
        }
        setStatus('Working…');
        Promise.resolve(runCurrentTool()).catch((error) => {
          console.error(`Tool ${currentTool} failed:`, error);
          setStatus(error.message || 'The tool could not complete this operation.', 'error');
        });
      } else if (action === 'add-line') {
        addInvoiceLine($('[data-lines]'));
        currentPreviewUpdater?.();
      } else if (action === 'remove-line') {
        const rows = [...getForm().querySelectorAll('.tools-line-item')];
        if (rows.length <= 1) throw new Error('Keep at least one item row.');
        event.target.closest('.tools-line-item').remove();
        currentPreviewUpdater?.();
      }
    } catch (error) {
      setStatus(error.message, 'error');
    }
  }

  async function runEmailTransformation() {
    if (!currentPaymentCode) throw new Error('Verify your approved payment before transforming an email.');
    setStatus('Preparing your professional email…');
    const response = await fetch('/api/email/transform', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        roughText: formValue('roughText').value.trim(),
        tone: formValue('tone').value,
        audience: formValue('audience').value,
        phone: localStorage.getItem(STORAGE_PHONE) || '',
        mpesaCode: currentPaymentCode,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `The email service returned HTTP ${response.status}.`);
    $('#tools-workspace-content [data-email-result="true"]')?.remove();
    const box = output();
    box.dataset.emailResult = 'true';
    box.replaceChildren();
    [
      ['Subject Line', result.subject],
      ['Formal Salutation', result.salutation],
      ['Polished Email Body', result.body],
      ['Professional Sign-off', result.signoff],
    ].forEach(([label, value]) => {
      if (typeof value !== 'string' || !value) throw new Error('The email service returned an incomplete response.');
      const block = el('div', 'tools-email-field');
      block.append(el('strong', '', label), el('p', '', value));
      block.dataset.emailField = label;
      block.dataset.emailValue = value;
      box.append(block);
    });
    box.append(button('Copy to Clipboard', 'copy-email', true));
    setStatus('Your professional email is ready.', 'success');
  }

  async function copyTransformedEmail() {
    const fields = [...$('#tools-workspace-content [data-email-field]')];
    if (!fields.length) throw new Error('Transform an email before copying it.');
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable. Select and copy the email manually.');
    const text = fields.map((field) => `${field.dataset.emailField}\n${field.dataset.emailValue}`).join('\n\n');
    await navigator.clipboard.writeText(text);
    setStatus('Email copied to clipboard.', 'success');
  }

  async function submitPaywall(event) {
    event.preventDefault();
    if (!pendingToolId) return;
    const form = event.currentTarget;
    const validation = window.DIRAPaymentValidation;
    const phone = validation.normalizeKenyanPayerPhone(form.elements.phone.value);
    const code = validation.normalizeMpesaCode(form.elements.mpesaCode.value);
    form.elements.mpesaCode.value = code;
    if (validation.isRecipientPhone(phone, window.DIRA_PAYMENT.number)) {
      setPaywallStatus(validation.recipientPhoneErrorMessage(window.DIRA_PAYMENT.number), 'error');
      form.elements.phone.focus();
      return;
    }
    if (!phone) { setPaywallStatus(validation.phoneErrorMessage, 'error'); form.elements.phone.focus(); return; }
    if (!validation.isValidMpesaCode(code)) { setPaywallStatus(validation.codeErrorMessage, 'error'); return; }
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      if (pendingToolId === 'business-email-transformer') {
        if (await activePayment(phone, pendingToolId, code)) {
          localStorage.setItem(STORAGE_PHONE, phone);
          currentPaymentCode = code;
          setPaywallStatus('Payment verified. Your Business Email Transformer is unlocked.', 'success');
          closeDialog($('#tools-paywall'));
          openTool(pendingToolId);
          return;
        }
        await requestToolSubscriptions({
          method: 'POST',
          body: { phone, toolId: pendingToolId, mpesaCode: code },
        });
        localStorage.setItem(STORAGE_PHONE, phone);
        setPaywallStatus('Payment submitted for review. The tool will unlock after an administrator verifies your KES 50 M-Pesa payment. You can return and select Verify / Unlock again.', 'success');
        return;
      }
      await requestToolSubscriptions({
        method: 'POST',
        body: { phone, toolId: pendingToolId, mpesaCode: code },
      });
      localStorage.setItem(STORAGE_PHONE, phone);
      setPaywallStatus('Payment submitted for review. Your tool will unlock after an administrator verifies the M-Pesa transaction.', 'success');
      if (pendingToolId !== 'business-email-transformer') form.elements.mpesaCode.value = '';
    } catch (error) {
      if (pendingToolId === 'business-email-transformer' && error.code === 'duplicate_mpesa_code') {
        localStorage.setItem(STORAGE_PHONE, phone);
        setPaywallStatus('This code was already submitted. It will unlock after an administrator verifies the payment; try Verify / Unlock again later.', 'success');
        return;
      }
      console.error('Could not submit tool payment:', error);
      setPaywallStatus(`Could not submit payment: ${error.message}`, 'error');
    } finally {
      submit.disabled = false;
    }
  }

  async function renderSubscriptions() {
    const list = $('#tool-subscriptions-list');
    const count = $('#tool-subscriptions-count');
    list.replaceChildren(el('p', 'empty-state', 'Loading payment requests…'));
    const client = await getClient();
    const accessToken = await getAdminAccessToken(client);
    const { subscriptions: data } = await requestToolSubscriptions({ accessToken });
    list.replaceChildren();
    count.textContent = `(${data.length})`;
    if (!data.length) list.append(el('p', 'empty-state', 'No tool payments have been submitted.'));
    data.forEach((subscription) => {
      const row = el('article', 'tools-admin-row');
      const details = el('div');
      const title = el('strong', '', TITLES.get(subscription.tool_id) || subscription.tool_id);
      const date = new Date(subscription.created_at);
      const dateText = Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
      const amount = subscription.amount_kes ?? PRICES.get(subscription.tool_id) ?? FEE;
      const expiresAt = subscription.expires_at ? new Date(subscription.expires_at) : null;
      const isExpired = subscription.tool_id === 'dira-image-pro' && expiresAt && !Number.isNaN(expiresAt.getTime()) && expiresAt <= new Date();
      const expiryText = expiresAt && !Number.isNaN(expiresAt.getTime()) ? ` · Expires ${expiresAt.toLocaleString()}` : '';
      const paymentState = subscription.exported_at ? 'export used' : (isExpired ? 'expired' : subscription.status);
      const meta = el('small', '', `${subscription.phone} · KES ${amount} · M-Pesa: ${subscription.mpesa_code} · ${paymentState}${expiryText} · ${dateText}`);
      details.append(title, meta);
      const actions = el('div', 'tools-admin-actions');
      if (subscription.exported_at) {
        actions.append(el('span', 'tools-check-progress', 'Export Used'));
      } else if (isExpired) {
        actions.append(el('span', 'tools-check-progress', 'Expired'));
      } else if (subscription.status !== 'active') {
        const enable = button('Enable Service', 'enable-subscription');
        enable.className = 'admin-action activate';
        enable.dataset.subscriptionId = subscription.id;
        actions.append(enable);
      } else {
        actions.append(el('span', 'tools-check-progress', 'Active'));
      }
      const notify = el('a', '', 'Notify via WhatsApp');
      notify.href = `https://wa.me/${subscription.phone}?text=${encodeURIComponent(`Hi, your ${TITLES.get(subscription.tool_id) || 'Digital Utilities'} service is active. Thank you for choosing DIRA PULSE TECHNOLOGIES.`)}`;
      notify.target = '_blank';
      notify.rel = 'noopener noreferrer';
      actions.append(notify);
      row.append(details, actions);
      list.append(row);
    });
  }

  async function handleSubscriptionAction(event) {
    const enable = event.target.closest('[data-tool-action="enable-subscription"]');
    if (!enable) return;
    enable.disabled = true;
    try {
      const client = await getClient();
      const accessToken = await getAdminAccessToken(client);
      const response = await fetch(`${toolsApiBaseUrl}/api/tools/subscriptions/activate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ id: enable.dataset.subscriptionId }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `The subscription service returned HTTP ${response.status}.`);
      await renderSubscriptions();
    } catch (error) {
      console.error('Could not activate tool subscription:', error);
      const adminStatus = $('#admin-status');
      adminStatus.textContent = error.message;
      adminStatus.dataset.state = 'error';
    } finally {
      if (enable.isConnected) enable.disabled = false;
    }
  }

  function closeDialog(dialog) {
    if (dialog.open) dialog.close();
  }

  function initThemeToggle() {
    const toggle = $('#theme-toggle');
    const updateToggle = () => {
      const isDark = document.documentElement.dataset.theme === 'dark';
      toggle.setAttribute('title', isDark ? 'Switch to light theme' : 'Switch to dark theme');
      toggle.setAttribute('aria-checked', String(isDark));
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#050505' : '#FFFFFF');
    };

    updateToggle();
    toggle.addEventListener('click', () => {
      const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = theme;
      updateToggle();
      try {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch (error) {
        console.warn('Could not save the DIRA theme preference:', error);
      }
    });
  }

  function syncToolPanelOpenState() {
    if ($('#tools-workspace').open || $('#tools-paywall').open) {
      document.body.classList.add('panel-open');
    } else if (!$('#admin-dialog').open && $('#cart-drawer').hidden
      && !document.querySelector('.voice-assistant-widget.is-open')) {
      document.body.classList.remove('panel-open');
    }
  }

  function init() {
    initThemeToggle();
    renderCards();
    addDiraImageFlagshipCard();
    enhanceToolVisuals();
    $('#tools-filter-nav').addEventListener('click', (event) => {
      const filter = event.target.closest('[data-tool-category]');
      if (filter) filterToolCategories(filter.dataset.toolCategory);
    });
    document.querySelectorAll('a[href="#dynamic-qr"]').forEach((link) => {
      link.addEventListener('click', () => filterToolCategories('Design'));
    });
    document.addEventListener('contextmenu', blockUnpaidPreviewContextMenu);
    document.addEventListener('keydown', blockUnpaidPreviewShortcuts);
    $('#tools').addEventListener('click', (event) => {
      const card = event.target.closest('[data-tool-id]');
      if (!card) return;
      const toolId = card.dataset.toolId;
      requestTool(toolId).catch((error) => {
        console.error('Could not open tool:', error);
        setPaywallStatus(error.message, 'error');
        if (!$('#tools-paywall').open) $('#tools-paywall').showModal();
      });
    });
    $('#tools-paywall-form').addEventListener('submit', submitPaywall);
    $('#tools-workspace-content').addEventListener('click', handleWorkspaceClick);
    ['input', 'change'].forEach((eventName) => {
      $('#tools-workspace-content').addEventListener(eventName, () => currentPreviewUpdater?.());
    });
    $('#tools-workspace-content').addEventListener('change', (event) => {
      if (event.target.matches('[data-check-index]')) saveChecklist(event.target.closest('[data-checklist]'));
    });
    $('#tools-workspace-close').addEventListener('click', () => closeDialog($('#tools-workspace')));
    $('#tools-paywall-close').addEventListener('click', () => closeDialog($('#tools-paywall')));
    $('#tools-workspace').addEventListener('close', syncToolPanelOpenState);
    $('#tools-paywall').addEventListener('close', syncToolPanelOpenState);
    $('#tools-workspace').addEventListener('cancel', syncToolPanelOpenState);
    $('#tools-paywall').addEventListener('cancel', syncToolPanelOpenState);
    window.addEventListener('dira-assistant-open', () => {
      document.body.classList.add('panel-open');
      closeDialog($('#tools-workspace'));
      closeDialog($('#tools-paywall'));
    });
    window.addEventListener('dira-assistant-close', syncToolPanelOpenState);
    $('#tools-workspace').addEventListener('click', (event) => { if (event.target === event.currentTarget) closeDialog(event.currentTarget); });
    $('#tools-paywall').addEventListener('click', (event) => { if (event.target === event.currentTarget) closeDialog(event.currentTarget); });
    $('#tool-subscriptions-panel').addEventListener('click', async (event) => {
      if (event.target.closest('#refresh-tool-subscriptions')) {
        try { await renderSubscriptions(); } catch (error) { $('#tool-subscriptions-list').replaceChildren(el('p', 'empty-state', error.message)); }
      } else await handleSubscriptionAction(event);
    });
    document.querySelectorAll('[data-admin-tab="tool-subscriptions"]').forEach((tab) => tab.addEventListener('click', () => {
      renderSubscriptions().catch((error) => {
        console.error('Could not load tool subscriptions:', error);
        $('#tool-subscriptions-list').replaceChildren(el('p', 'empty-state', error.message));
      });
    }));
    document.querySelectorAll('.tools-workspace,.tools-paywall').forEach((dialog) => dialog.addEventListener('close', () => {
      if (!$('#tools-workspace').open && !$('#tools-paywall').open && !$('#admin-dialog').open && $('#cart-drawer').hidden
        && !document.querySelector('.voice-assistant-widget.is-open')) {
        document.body.classList.remove('panel-open');
      }
    }));
    window.DIRATools = Object.freeze({
      openTool(toolId) {
        if (!GROUPS.has(toolId)) throw new Error(`Unknown Digital Utilities tool: ${toolId}`);
        return requestTool(toolId);
      },
      openBilling(toolId) {
        if (!GROUPS.has(toolId)) throw new Error(`Unknown Digital Utilities tool: ${toolId}`);
        return requestTool(toolId, () => {}, () => {});
      },
      showCategory(category) {
        if (category !== 'all' && !TOOL_GROUPS.some((group) => group.name === category)) {
          throw new Error(`Unknown Digital Utilities category: ${category}`);
        }
        filterToolCategories(category);
      },
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
