const assert = require("assert");
const fs = require("fs");
const path = require("path");
const enquiry = require("../js/enquiry.js");

const root = path.join(__dirname, "..");

function read(file) {
  return fs.readFileSync(path.join(root, file), "utf8");
}

const valid = {
  name: "Jordan Blake",
  email: "jordan.blake@mailbox.test",
  phone: "",
  service: enquiry.SERVICES[0],
  taxYear: "",
  preferredContact: "Email",
  message: "I need help gathering records for a tax return.",
  privacy: true
};

function withChanges(changes) {
  return Object.assign({}, valid, changes);
}

const pages = fs.readdirSync(root).filter((file) => file.endsWith(".html"));

assert.ok(pages.includes("index.html"));
assert.strictEqual(enquiry.ENDPOINT, "https://api.web3forms.com/submit");

const empty = enquiry.validateEnquiry({});
assert.strictEqual(empty.ok, false);
["name", "email", "service", "preferredContact", "message", "privacy"].forEach((field) => {
  assert.ok(empty.errors.some((error) => error.field === field), field);
});

assert.strictEqual(enquiry.validateEnquiry(valid).ok, true);
assert.strictEqual(enquiry.validateEnquiry(withChanges({ email: "not-an-email" })).ok, false);
assert.strictEqual(enquiry.validateEnquiry(withChanges({ name: "A" })).ok, false);
assert.strictEqual(enquiry.validateEnquiry(withChanges({ message: "Too short" })).ok, false);
assert.strictEqual(enquiry.validateEnquiry(withChanges({ service: "Invented service" })).ok, false);
assert.strictEqual(enquiry.validateEnquiry(withChanges({ service: enquiry.UAE_SERVICES[0] })).ok, true);
assert.strictEqual(enquiry.validateEnquiry(withChanges({ preferredContact: "Phone" })).ok, false);
assert.strictEqual(
  enquiry.validateEnquiry(withChanges({ preferredContact: "WhatsApp", phone: "+44 7466 078054" })).ok,
  true
);
assert.strictEqual(
  enquiry.validateEnquiry(withChanges({ phone: "abc" })).ok,
  false
);
assert.strictEqual(enquiry.validateEnquiry(withChanges({ privacy: false })).ok, false);

assert.strictEqual(enquiry.honeypotTripped(""), false);
assert.strictEqual(enquiry.honeypotTripped("http://spam.test"), true);

assert.strictEqual(enquiry.isAccessKeyConfigured(""), false);
assert.strictEqual(enquiry.isAccessKeyConfigured("YOUR_ACCESS_KEY_HERE"), false);
assert.strictEqual(enquiry.isAccessKeyConfigured("xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"), false);
assert.strictEqual(enquiry.isAccessKeyConfigured("12345678-1234-1234-1234-123456789abc"), true);

const payload = enquiry.buildSubmissionPayload(valid, "12345678-1234-1234-1234-123456789abc");
assert.strictEqual(payload.access_key, "12345678-1234-1234-1234-123456789abc");
assert.strictEqual(payload.email, valid.email);
assert.strictEqual(payload.replyto, valid.email);
assert.strictEqual(payload.phone, "Not provided");
assert.strictEqual(payload.relevant_tax_year, "Not specified");
["redirect", "attachment", "password", "botcheck", "webhook", "ccemail"].forEach((key) => {
  assert.strictEqual(Object.prototype.hasOwnProperty.call(payload, key), false, key);
});
assert.strictEqual(Object.prototype.hasOwnProperty.call(payload, "enquiry_region"), false);
assert.strictEqual(payload.subject, "New enquiry from the DDventuretax website");

const uaePayload = enquiry.buildSubmissionPayload(
  withChanges({ service: enquiry.UAE_SERVICES[0], region: "UAE" }),
  "12345678-1234-1234-1234-123456789abc"
);
assert.strictEqual(uaePayload.enquiry_region, "UAE");
assert.strictEqual(uaePayload.subject, "New UAE enquiry from the DDventuretax website");
assert.ok(enquiry.customerMessage("success", "", "UAE").includes("Federal Tax Authority"));
assert.ok(enquiry.customerMessage("success").includes("does not file a tax return"));

const successBody = {
  success: true,
  body: { data: {}, message: "Email sent successfully!" }
};
assert.deepStrictEqual(enquiry.interpretWeb3FormsResponse(200, successBody), {
  outcome: "success",
  detail: ""
});
assert.strictEqual(enquiry.interpretWeb3FormsResponse(400, successBody).outcome, "rejected");
assert.strictEqual(
  enquiry.interpretWeb3FormsResponse(400, {
    success: false,
    body: { message: "Error Description" }
  }).outcome,
  "rejected"
);
assert.strictEqual(
  enquiry.interpretWeb3FormsResponse(429, {
    success: false,
    message: "Too may requests. Please try later!"
  }).outcome,
  "rate-limit"
);
assert.strictEqual(
  enquiry.interpretWeb3FormsResponse(500, {
    statusCode: 500,
    error: "Something went wrong on server."
  }).outcome,
  "rejected"
);
assert.strictEqual(enquiry.interpretWeb3FormsResponse(200, null).outcome, "rejected");
assert.strictEqual(
  enquiry.interpretWeb3FormsResponse(400, { success: false, message: "<script>alert(1)</script>" }).detail,
  ""
);

["error", "rejected", "rate-limit", "network", "unconfigured"].forEach((outcome) => {
  const state = enquiry.submissionUiState(outcome);
  assert.strictEqual(state.showSuccess, false, outcome);
  assert.strictEqual(state.resetForm, false, outcome);
  assert.ok(!enquiry.customerMessage(outcome).startsWith("Your enquiry has been sent"), outcome);
});

const successState = enquiry.submissionUiState("success");
assert.strictEqual(successState.showSuccess, true);
assert.strictEqual(successState.resetForm, true);
assert.ok(enquiry.customerMessage("success").includes("has been sent"));
assert.ok(enquiry.customerMessage("success").includes("does not file a tax return"));

const config = read("js/config.js");
assert.ok(/web3FormsKey:\s*""/.test(config));
assert.ok(/email:\s*""/.test(config));
assert.ok(config.includes("TS.site.web3FormsKey") || config.includes("web3FormsKey"));

const scripts = ["js/config.js", "js/enquiry.js", "js/form.js", "js/main.js"]
  .map(read)
  .join("\n");
assert.ok(!/localStorage|sessionStorage|indexedDB/.test(scripts));
assert.ok(read("js/form.js").includes("enquiry.ENDPOINT"));
assert.ok(read("js/form.js").includes("state.showSuccess"));
assert.ok(read("js/form.js").includes("state.resetForm"));

const contact = read("contact.html");
assert.ok(!/type=["']file["']/i.test(contact));
assert.ok(!/type=["']password["']/i.test(contact));
assert.ok(!/action=["']https:\/\/api\.web3forms\.com/i.test(contact));
assert.ok(!/name=["']redirect["']/i.test(contact));
assert.ok(contact.includes('name="access_key"'));
enquiry.SERVICES.forEach((service) => {
  assert.ok(contact.includes('value="' + service + '"'), service);
});
enquiry.TAX_YEARS.forEach((year) => {
  assert.ok(contact.includes('value="' + year + '"'), year);
});

const combined = pages.map(read).join("\n");
assert.ok(combined.includes("https://www.gov.uk/check-if-you-need-tax-return"));
assert.ok(combined.includes("https://www.gov.uk/self-assessment-tax-return-forms"));
assert.ok(!/\bguaranteed\b/i.test(combined));
assert.ok(!/we guarantee/i.test(combined));
assert.ok(!/testimonial/i.test(combined));
assert.ok(!/years of experience/i.test(combined));
assert.ok(!/HMRC approved/i.test(combined));
assert.ok(!/<\?php/i.test(combined));

pages.forEach((page) => {
  assert.ok(read(page).includes('href="uae/index.html"'), page + " links to the UAE section");
});

const uaePages = fs.readdirSync(path.join(root, "uae")).filter((file) => file.endsWith(".html"));
["index.html", "services.html", "about.html", "faq.html", "contact.html"].forEach((file) => {
  assert.ok(uaePages.includes(file), file);
});

const uaeContact = read("uae/contact.html");
assert.ok(uaeContact.includes('data-region="UAE"'));
assert.ok(uaeContact.includes('name="region"'));
assert.ok(!/type=["']file["']/i.test(uaeContact));
enquiry.UAE_SERVICES.forEach((service) => {
  assert.ok(uaeContact.includes('value="' + service + '"'), service);
});

const uaeCombined = uaePages.map((file) => read(path.join("uae", file))).join("\n");
assert.ok(uaeCombined.includes("https://tax.gov.ae/"));
assert.ok(uaeCombined.includes("https://mof.gov.ae/"));
assert.ok(!/\bguaranteed\b/i.test(uaeCombined));
assert.ok(!/years of experience/i.test(uaeCombined));
assert.ok(!/testimonial/i.test(uaeCombined));

uaePages.forEach((file) => {
  const html = read(path.join("uae", file));
  assert.strictEqual((html.match(/<h1[\s>]/g) || []).length, 1, file + " h1");
  assert.ok(html.includes('lang="en-GB"'), file);
  assert.ok(html.includes('href="#main"'), file);
  assert.ok(html.includes('id="main"'), file);
  assert.ok(html.includes("../css/styles.css"), file);
  assert.ok(html.includes("../js/config.js"), file);
  assert.ok(html.includes("../js/main.js"), file);
  assert.ok(html.includes("tel:+447466078054"), file);
  assert.ok(html.includes("../privacy.html"), file);
  assert.ok(html.includes("../terms.html"), file);
  assert.ok(html.includes("Federal Tax Authority"), file);
  assert.ok(html.includes("not an official government service"), file);
  assert.ok(html.includes("not personalised tax advice"), file);
  assert.ok(!/type=["']file["']/i.test(html), file);
  assert.ok(!/type=["']password["']/i.test(html), file);
});

pages.forEach((page) => {
  const html = read(page);
  assert.strictEqual((html.match(/<h1[\s>]/g) || []).length, 1, page + " h1");
  assert.ok(html.includes('lang="en-GB"'), page);
  assert.ok(html.includes('href="#main"'), page);
  assert.ok(html.includes('id="main"'), page);
  assert.ok(html.includes("css/styles.css"), page);
  assert.ok(html.includes("js/config.js"), page);
  assert.ok(html.includes("js/main.js"), page);
  assert.ok(html.includes("tel:+447466078054"), page);
  assert.ok(html.includes("privacy.html"), page);
  assert.ok(html.includes("terms.html"), page);
  assert.ok(html.includes("not affiliated with HMRC"), page);
  assert.ok(html.includes("not personalised tax advice"), page);
  assert.ok(!/type=["']file["']/i.test(html), page);
  assert.ok(!/type=["']password["']/i.test(html), page);
});

console.log("enquiry tests passed (" + pages.length + " pages checked)");
