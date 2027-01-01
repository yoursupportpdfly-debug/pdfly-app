import { icons } from './icons.js';

export const SUPPORT_EMAIL = 'yoursupport.pdfly@gmail.com';
const UPDATED_DATE = 'January 1, 2027';

function renderLegalBackHeader() {
  return `
    <div class="tool-header">
      <button type="button" class="back-btn" data-action="go-home" aria-label="Back to PDFly Home" id="legal-back-home">
        ${icons.arrowLeft()}
      </button>
      <div class="tool-title-wrap">
        <span class="tool-title-badge" style="background:var(--brand);">${icons.shieldCheck()}</span>
        <div>
          <span class="tool-heading" style="display:block;">PDFly Information</span>
          <p class="tool-subheading">Fast, Private PDF Tools in Your Pocket</p>
        </div>
      </div>
    </div>
  `;
}

export function renderPrivacyPage() {
  return `
    ${renderLegalBackHeader()}
    <article class="legal-card" id="privacy-page">
      <span class="legal-meta">${icons.lock()} Last updated: ${UPDATED_DATE}</span>
      <h1 class="legal-title">Privacy Policy</h1>
      <p class="legal-lead">
        Your privacy is at the core of PDFly. All PDF and image processing happens <strong>100% locally on your device</strong> inside your web browser. Your files are never uploaded to, viewed by, transmitted to, or stored on any server.
      </p>

      <section class="legal-section">
        <h2>1. Zero Server Uploads — Local Processing Only</h2>
        <p>
          When you use any PDFly tool (Merge PDF, Split PDF, Images to PDF, Organize &amp; Rotate, PDF to Images, Sign PDF, Add Page Numbers, or Add Watermark), your documents and photos remain strictly inside your browser's local memory. Once you close or refresh the tab, those files are immediately cleared from memory.
        </p>
        <ul>
          <li>We do <strong>not</strong> upload, transmit, inspect, copy, or store your PDFs, images, or drawn signatures on any remote server.</li>
          <li>We do <strong>not</strong> require user accounts, passwords, or personal document submissions.</li>
          <li>After initial load, PDFly caches its own application files locally via a service worker so the tools can run even while you are offline.</li>
        </ul>
      </section>

      <section class="legal-section">
        <h2>2. Google AdSense &amp; Advertising Cookies</h2>
        <p>
          To keep PDFly free for everyone, we may display advertisements provided by <strong>Google AdSense</strong> and other third-party advertising partners.
        </p>
        <ul>
          <li>Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to this website or other websites.</li>
          <li>Google's use of advertising cookies enables it and its partners to serve ads to you based on your visit to PDFly and/or other sites on the Internet.</li>
          <li>You may opt out of personalized advertising at any time by visiting <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a> or <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">aboutads.info</a>.</li>
          <li>Advertising partners do <strong>not</strong> have access to the contents of your PDFs, photos, or signatures.</li>
        </ul>
      </section>

      <section class="legal-section">
        <h2>3. Basic Analytics &amp; Log Information</h2>
        <p>
          Our hosting provider or privacy-conscious basic analytics tools may collect standard, aggregated technical information such as browser type, device category, referring pages, approximate country/region, and error reports. This data is used solely to keep PDFly fast, reliable, and compatible across devices and is never tied to your documents.
        </p>
      </section>

      <section class="legal-section">
        <h2>4. Local Browser Storage</h2>
        <p>
          PDFly uses your browser's built-in Cache Storage solely to store the app shell (scripts, styles, icons, and offline worker) so the Progressive Web App loads quickly and works offline. We do not store your processed files in cookies or localStorage.
        </p>
      </section>

      <section class="legal-section">
        <h2>5. Children's Privacy</h2>
        <p>
          PDFly does not knowingly collect personally identifiable information from children under 13. If you believe a child has shared personal information with us via email, please contact us so we can promptly remove it.
        </p>
      </section>

      <section class="legal-section">
        <h2>6. Changes to This Policy</h2>
        <p>
          We may update this Privacy Policy from time to time to reflect new features, legal requirements, or advertising updates. The revised date at the top of this page indicates the most recent update.
        </p>
      </section>

      <section class="legal-section">
        <h2>7. Contact Us</h2>
        <p>
          If you have any questions about this Privacy Policy, please reach us at
          <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> or visit our
          <a href="/contact" data-nav="/contact">Contact page</a>.
        </p>
      </section>
    </article>
  `;
}

export function renderTermsPage() {
  return `
    ${renderLegalBackHeader()}
    <article class="legal-card" id="terms-page">
      <span class="legal-meta">${icons.fileText()} Last updated: ${UPDATED_DATE}</span>
      <h1 class="legal-title">Terms of Service</h1>
      <p class="legal-lead">
        Welcome to PDFly. By accessing or using our website, Progressive Web App (PWA), or mobile app, you agree to these Terms of Service.
      </p>

      <section class="legal-section">
        <h2>1. Use of PDFly Tools</h2>
        <p>
          PDFly provides free, client-side PDF utility tools for both <strong>personal and professional use</strong>. Because processing runs locally in your browser, you remain the sole owner and custodian of all documents and images you open or create.
        </p>
        <ul>
          <li>You agree to use PDFly only for lawful purposes and on files you have the legal right to modify, convert, or distribute.</li>
          <li>You agree not to attempt to disrupt, reverse-engineer, scrape, or abuse the hosting infrastructure serving PDFly.</li>
        </ul>
      </section>

      <section class="legal-section">
        <h2>2. Provided “As-Is” Without Warranties</h2>
        <p>
          All PDFly tools and services are provided on an <strong>“as-is” and “as-available”</strong> basis without warranties of any kind, whether express or implied, including fitness for a particular purpose, accuracy, or uninterrupted availability.
        </p>
        <ul>
          <li>Please keep backup copies of important original documents before editing, merging, splitting, rotating, signing, or watermarking them.</li>
          <li>Drawn or typed signatures placed using Sign PDF are visual image annotations and do <strong>not</strong> constitute cryptographic digital certificates. Please verify whether a visual signature satisfies legal requirements in your jurisdiction.</li>
        </ul>
      </section>

      <section class="legal-section">
        <h2>3. Limitation of Liability</h2>
        <p>
          To the fullest extent permitted by law, PDFly and its creators shall not be liable for any direct, indirect, incidental, consequential, or special damages arising from your use of or inability to use the service, including any unintended formatting changes, data loss, or device performance issues caused by very large files.
        </p>
      </section>

      <section class="legal-section">
        <h2>4. Third-Party Links &amp; Advertising</h2>
        <p>
          PDFly may display advertisements or links to third-party services (such as Google AdSense). We are not responsible for the content, privacy practices, or terms of third-party websites or advertisers.
        </p>
      </section>

      <section class="legal-section">
        <h2>5. Intellectual Property</h2>
        <p>
          The PDFly name, logo, app icon, interface design, and original application code are protected by applicable intellectual property laws. You retain full rights to every document and image you process using PDFly.
        </p>
      </section>

      <section class="legal-section">
        <h2>6. Changes to These Terms</h2>
        <p>
          We may update these Terms of Service occasionally. Continued use of PDFly after updates are posted constitutes acceptance of the revised terms.
        </p>
      </section>

      <section class="legal-section">
        <h2>7. Contact</h2>
        <p>
          Questions about these Terms? Email us at
          <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> or visit our
          <a href="/contact" data-nav="/contact">Contact page</a>.
        </p>
      </section>
    </article>
  `;
}

export function renderContactPage(copied = false) {
  return `
    ${renderLegalBackHeader()}
    <article class="legal-card" id="contact-page">
      <span class="legal-meta">${icons.mail()} Support &amp; Feedback</span>
      <h1 class="legal-title">Contact Us</h1>
      <p class="legal-lead">
        Have a question, found a bug, or want to suggest a new PDF tool for PDFly? Send us a message anytime—we read every email.
      </p>

      <div class="contact-box">
        <span class="field-label" style="margin:0;">Support email</span>
        <div class="contact-email-display" id="support-email-text">${SUPPORT_EMAIL}</div>
        <div class="contact-actions">
          <button type="button" class="secondary-btn" id="copy-email-btn" data-action="copy-email">
            ${copied ? icons.check() : icons.copy()}
            <span>${copied ? 'Email Copied!' : 'Copy Email'}</span>
          </button>
          <a class="contact-mailto-btn" href="mailto:${SUPPORT_EMAIL}?subject=PDFly%20Support" id="mailto-support-btn">
            ${icons.mail()}
            <span>Open Email App</span>
          </a>
        </div>
      </div>

      <section class="legal-section">
        <h2>Privacy Reminder</h2>
        <p>
          Because PDFly processes everything locally on your device, we never see your files. Please <strong>do not attach confidential or sensitive PDFs</strong> to support emails—describing your browser, device, and steps to reproduce the issue is usually all we need.
        </p>
      </section>

      <section class="legal-section">
        <h2>Helpful Details for Bug Reports</h2>
        <ul>
          <li>Which tool you were using (e.g., Merge PDF, Sign PDF, PDF to Images)</li>
          <li>Your device and browser (e.g., Android Chrome, iPhone Safari, Desktop Edge)</li>
          <li>Approximate file size or page count (no need to share the document itself)</li>
        </ul>
      </section>

      <section class="legal-section">
        <h2>Policies</h2>
        <p>
          Learn more about how PDFly works in our
          <a href="/privacy" data-nav="/privacy">Privacy Policy</a> and
          <a href="/terms" data-nav="/terms">Terms of Service</a>.
        </p>
      </section>
    </article>
  `;
}
