/* Enquiry validation and Web3Forms response handling.
   Submission format checked against:
   https://docs.web3forms.com/getting-started/api-reference
   https://docs.web3forms.com/how-to-guides/html-and-javascript
   https://docs.web3forms.com/getting-started/installation
   The JavaScript integration must send JSON and must not send a
   redirect field, because a redirect is for non-JavaScript forms. */

(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.ADVentureEnquiry = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const ENDPOINT = "https://api.web3forms.com/submit";

  const SERVICES = [
    "UK Self Assessment tax return support",
    "Self-employed and sole trader income",
    "Property and rental income",
    "Employment and other income enquiries",
    "Tax document preparation and organisation",
    "General tax return enquiry"
  ];

  const UAE_SERVICES = [
    "UAE accounting and bookkeeping",
    "UAE VAT and corporate tax",
    "UAE corporate and company administration",
    "UAE advisory and assurance",
    "UAE accounting software",
    "General UAE enquiry"
  ];

  const TAX_YEARS = [
    "2026/27",
    "2025/26",
    "2024/25",
    "2023/24",
    "Earlier or not sure"
  ];

  const CONTACT_METHODS = ["Email", "Phone", "WhatsApp"];

  const PLACEHOLDER_KEYS = new Set([
    "",
    "your_access_key_here",
    "your-access-key-here",
    "replace_with_web3forms_access_key",
    "todo",
    "changeme",
    "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
  ]);

  function isAccessKeyConfigured(key) {
    if (typeof key !== "string") return false;
    const value = key.trim();
    if (PLACEHOLDER_KEYS.has(value.toLowerCase())) return false;
    if (value.length < 20 || value.length > 80) return false;
    return /^[A-Za-z0-9_-]+$/.test(value);
  }

  function isPhoneValid(value) {
    const digits = value.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) return false;
    return /^[+]?[\d\s()-]+$/.test(value);
  }

  function validateEnquiry(values) {
    const input = values || {};
    const errors = [];

    function add(field, message) {
      errors.push({ field: field, message: message });
    }

    const name = String(input.name || "").trim();
    if (!name || name.length < 2) {
      add("name", "Enter your full name.");
    } else if (name.length > 100) {
      add("name", "Name must be 100 characters or fewer.");
    }

    const email = String(input.email || "").trim();
    if (!email) {
      add("email", "Enter your email address.");
    } else if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      add("email", "Enter a valid email address, such as name@example.com.");
    }

    const phone = String(input.phone || "").trim();
    const method = String(input.preferredContact || "");
    const phoneRequired = method === "Phone" || method === "WhatsApp";
    if (phoneRequired && !phone) {
      add("phone", "Enter a phone number so we can contact you by " + (method === "WhatsApp" ? "WhatsApp." : "phone."));
    } else if (phone && (phone.length > 25 || !isPhoneValid(phone))) {
      add("phone", "Enter a phone number using digits, spaces, and + ( ) - only.");
    }

    const service = String(input.service || "");
    if (!SERVICES.includes(service) && !UAE_SERVICES.includes(service)) {
      add("service", "Select the service you need.");
    }

    const taxYear = String(input.taxYear || "");
    if (taxYear && !TAX_YEARS.includes(taxYear)) {
      add("taxYear", "Select a tax year from the list, or leave it blank.");
    }

    if (!CONTACT_METHODS.includes(method)) {
      add("preferredContact", "Select how you would like us to contact you.");
    }

    const message = String(input.message || "").trim();
    if (!message) {
      add("message", "Enter a brief message about your enquiry.");
    } else if (message.length < 10) {
      add("message", "Please add a little more detail (at least 10 characters).");
    } else if (message.length > 2000) {
      add("message", "Message must be 2,000 characters or fewer.");
    }

    if (input.privacy !== true) {
      add("privacy", "Confirm that you have read the privacy notice.");
    }

    return { ok: errors.length === 0, errors: errors };
  }

  function honeypotTripped(value) {
    return typeof value === "string" && value.trim() !== "";
  }

  function buildSubmissionPayload(values, accessKey) {
    const phone = String(values.phone || "").trim();
    const taxYear = String(values.taxYear || "").trim();
    const uae = String(values.region || "").trim() === "UAE";
    const payload = {
      access_key: String(accessKey || "").trim(),
      subject: uae ? "New UAE enquiry from the DDventuretax website" : "New enquiry from the DDventuretax website",
      from_name: "DDventuretax website",
      name: String(values.name || "").trim(),
      email: String(values.email || "").trim(),
      replyto: String(values.email || "").trim(),
      phone: phone || "Not provided",
      service_required: values.service,
      relevant_tax_year: taxYear || "Not specified",
      preferred_contact_method: values.preferredContact,
      enquiry_message: String(values.message || "").trim(),
      privacy_acknowledged: "Yes"
    };
    if (uae) payload.enquiry_region = "UAE";
    return payload;
  }

  function extractMessage(payload) {
    if (!payload || typeof payload !== "object") return "";
    const raw = (payload.body && payload.body.message) || payload.message || payload.error || "";
    if (typeof raw !== "string") return "";
    const clean = raw.replace(/\s+/g, " ").trim();
    if (!clean || clean.length > 180 || /[<>]/.test(clean)) return "";
    return clean;
  }

  function interpretWeb3FormsResponse(httpStatus, payload) {
    const status = Number(httpStatus);
    const httpOk = status === 200 || status === 201;
    const successFlag = Boolean(payload && payload.success === true);
    if (httpOk && successFlag) {
      return { outcome: "success", detail: "" };
    }
    const detail = extractMessage(payload);
    if (status === 429 || /too ma(?:ny|y) requests/i.test(detail)) {
      return { outcome: "rate-limit", detail: detail };
    }
    return { outcome: "rejected", detail: detail };
  }

  function submissionUiState(outcome) {
    if (outcome === "success") {
      return { showSuccess: true, showError: false, resetForm: true };
    }
    return { showSuccess: false, showError: true, resetForm: false };
  }

  function customerMessage(outcome, detail, region) {
    if (outcome === "success") {
      if (region === "UAE") {
        return "Your enquiry has been sent. DDventuretax will reply using the contact method you chose. Submitting this form does not file a return with the UAE Federal Tax Authority.";
      }
      return "Your enquiry has been sent. DDventuretax will reply using the contact method you chose. Submitting this form does not file a tax return with HMRC.";
    }
    if (outcome === "unconfigured") {
      return "This enquiry was not sent because the online form is not connected yet.";
    }
    if (outcome === "rate-limit") {
      return "This enquiry was not sent because too many attempts were made in a short time. Please wait a little while and try again.";
    }
    if (outcome === "network") {
      return "This enquiry was not sent because the form service did not respond. Please check your connection and try again.";
    }
    const base = "This enquiry was not sent. Please try again.";
    if (detail) {
      return base + " The form service replied: " + detail + ".";
    }
    return base;
  }

  return {
    ENDPOINT: ENDPOINT,
    SERVICES: SERVICES,
    UAE_SERVICES: UAE_SERVICES,
    TAX_YEARS: TAX_YEARS,
    CONTACT_METHODS: CONTACT_METHODS,
    isAccessKeyConfigured: isAccessKeyConfigured,
    validateEnquiry: validateEnquiry,
    honeypotTripped: honeypotTripped,
    buildSubmissionPayload: buildSubmissionPayload,
    interpretWeb3FormsResponse: interpretWeb3FormsResponse,
    submissionUiState: submissionUiState,
    customerMessage: customerMessage
  };
});
