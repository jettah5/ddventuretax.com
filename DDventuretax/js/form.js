/* Contact form controller. Sends JSON to Web3Forms from the browser.
   The access key is copied from TS.site.web3FormsKey into the
   access_key field only at the moment of submission. */

(function () {
  function init() {
    const enquiry = window.ADVentureEnquiry;
    const form = document.getElementById("enquiry-form");
    if (!form || !enquiry) return;

    const summary = document.getElementById("error-summary");
    const summaryList = document.getElementById("error-summary-list");
    const errorBanner = document.getElementById("form-error");
    const errorText = document.getElementById("form-error-text");
    const successPanel = document.getElementById("form-success");
    const successText = document.getElementById("form-success-text");
    const successTitle = document.getElementById("form-success-title");
    const status = document.getElementById("form-status");
    const submitButton = document.getElementById("submit-enquiry");
    const accessKeyInput = form.querySelector("[name='access_key']");
    const configNotice = document.getElementById("form-config-notice");
    const serviceSelect = document.getElementById("service");
    const region = form.getAttribute("data-region") === "UAE" ? "UAE" : "";
    const serviceList = region === "UAE" ? enquiry.UAE_SERVICES : enquiry.SERVICES;

    const fieldNodes = {
      name: { control: document.getElementById("full-name"), error: document.getElementById("full-name-error") },
      email: { control: document.getElementById("email"), error: document.getElementById("email-error") },
      phone: { control: document.getElementById("phone"), error: document.getElementById("phone-error") },
      service: { control: serviceSelect, error: document.getElementById("service-error") },
      taxYear: { control: document.getElementById("tax-year"), error: document.getElementById("tax-year-error") },
      preferredContact: { control: document.getElementById("contact-method"), error: document.getElementById("contact-method-error") },
      message: { control: document.getElementById("enquiry-message"), error: document.getElementById("message-error") },
      privacy: { control: document.getElementById("privacy-ack"), error: document.getElementById("privacy-error") }
    };

    let sending = false;

    const requestedService = new URLSearchParams(window.location.search).get("service");
    if (requestedService && serviceList.indexOf(requestedService) !== -1 && serviceSelect) {
      serviceSelect.value = requestedService;
    }

    const currentKey = window.TS && TS.site && typeof TS.site.web3FormsKey === "string" ? TS.site.web3FormsKey : "";
    if (configNotice && !enquiry.isAccessKeyConfigured(currentKey)) {
      configNotice.hidden = false;
    }

    function readForm() {
      const data = new FormData(form);
      return {
        name: String(data.get("name") || ""),
        email: String(data.get("email") || ""),
        phone: String(data.get("phone") || ""),
        service: String(data.get("service") || ""),
        taxYear: String(data.get("tax_year") || ""),
        preferredContact: String(data.get("preferred_contact") || ""),
        message: String(data.get("message") || ""),
        privacy: data.get("privacy_ack") === "yes",
        region: String(data.get("region") || ""),
        botcheck: String(data.get("botcheck") || "")
      };
    }

    function setFieldError(name, message) {
      const node = fieldNodes[name];
      if (!node || !node.control || !node.error) return;
      if (message) {
        node.error.hidden = false;
        node.error.textContent = message;
        node.control.setAttribute("aria-invalid", "true");
        node.control.classList.add("is-invalid");
      } else {
        node.error.hidden = true;
        node.error.textContent = "";
        node.control.setAttribute("aria-invalid", "false");
        node.control.classList.remove("is-invalid");
      }
    }

    function clearErrors() {
      Object.keys(fieldNodes).forEach(function (name) {
        setFieldError(name, "");
      });
      summary.hidden = true;
      summaryList.replaceChildren();
    }

    function applyErrors(errors) {
      const messages = {};
      errors.forEach(function (error) {
        messages[error.field] = error.message;
      });
      Object.keys(fieldNodes).forEach(function (name) {
        setFieldError(name, messages[name] || "");
      });
    }

    function showSummary(errors, moveFocus) {
      applyErrors(errors);
      summaryList.replaceChildren();
      errors.forEach(function (error) {
        const node = fieldNodes[error.field];
        if (!node || !node.control) return;
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = "#" + node.control.id;
        link.textContent = error.message;
        item.appendChild(link);
        summaryList.appendChild(item);
      });
      summary.hidden = false;
      if (moveFocus) summary.focus();
    }

    function hideBanner() {
      errorBanner.hidden = true;
      errorText.textContent = "";
    }

    function showBanner(message) {
      errorText.textContent = message;
      errorBanner.hidden = false;
      errorBanner.focus();
    }

    function setSending(isSending) {
      sending = isSending;
      submitButton.disabled = isSending;
      submitButton.textContent = isSending ? "Sending enquiry…" : "Send enquiry";
      form.setAttribute("aria-busy", isSending ? "true" : "false");
      status.textContent = isSending ? "Sending your enquiry. Please wait." : "";
    }

    function showSuccess() {
      hideBanner();
      successText.textContent = enquiry.customerMessage("success", "", region);
      form.hidden = true;
      successPanel.hidden = false;
      successTitle.focus();
    }

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (sending) return;

      const values = readForm();
      if (enquiry.honeypotTripped(values.botcheck)) return;

      const validation = enquiry.validateEnquiry(values);
      if (!validation.ok) {
        hideBanner();
        showSummary(validation.errors, true);
        return;
      }

      clearErrors();
      hideBanner();

      const configured = window.TS && TS.site && typeof TS.site.web3FormsKey === "string" ? TS.site.web3FormsKey.trim() : "";
      accessKeyInput.value = configured;
      if (!enquiry.isAccessKeyConfigured(accessKeyInput.value)) {
        accessKeyInput.value = "";
        showBanner(enquiry.customerMessage("unconfigured"));
        return;
      }

      const payload = enquiry.buildSubmissionPayload(values, accessKeyInput.value);
      setSending(true);

      let outcome = "network";
      let detail = "";
      try {
        const request = {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
          },
          body: JSON.stringify(payload),
          cache: "no-store"
        };
        if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
          request.signal = AbortSignal.timeout(20000);
        }
        const response = await fetch(enquiry.ENDPOINT, request);
        let body = null;
        try {
          body = await response.json();
        } catch (parseError) {
          body = null;
        }
        const interpreted = enquiry.interpretWeb3FormsResponse(response.status, body);
        outcome = interpreted.outcome;
        detail = interpreted.detail || "";
      } catch (networkError) {
        outcome = "network";
      } finally {
        accessKeyInput.value = "";
        setSending(false);
      }

      const state = enquiry.submissionUiState(outcome);
      if (state.showSuccess) {
        clearErrors();
        if (state.resetForm) form.reset();
        showSuccess();
        return;
      }
      showBanner(enquiry.customerMessage(outcome, detail));
    });

    document.getElementById("send-another").addEventListener("click", function () {
      successPanel.hidden = true;
      form.hidden = false;
      hideBanner();
      clearErrors();
      document.getElementById("full-name").focus();
    });

    function onEdit(event) {
      const control = event.target;
      if (!control) return;
      const group = control.closest("fieldset");
      const alreadyInvalid = control.getAttribute("aria-invalid") === "true" || (group && group.getAttribute("aria-invalid") === "true");
      if (!alreadyInvalid && summary.hidden) return;
      const validation = enquiry.validateEnquiry(readForm());
      applyErrors(validation.errors);
      if (summary.hidden) return;
      if (validation.ok) {
        summary.hidden = true;
        summaryList.replaceChildren();
        return;
      }
      showSummary(validation.errors, false);
    }

    form.addEventListener("input", onEdit);
    form.addEventListener("change", onEdit);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
