# DDventuretax

Static website for DDventuretax, an independent UK tax return support business. It is plain HTML, CSS, and JavaScript, so it can be hosted on GitHub Pages or any other static host. There is no database, PHP, or server-side backend.

The enquiry form sends JSON to [Web3Forms](https://api.web3forms.com/submit). It does not store enquiries in the browser, in a file, or in a database.

## Before you publish

Two values still need to be added in [`js/config.js`](js/config.js). Until they are set, the site stays honest about what is missing: the form says it is not connected, and the email line says “Email address to be confirmed”.

### 1. Web3Forms access key

1. Create an access key at [https://web3forms.com](https://web3forms.com) with the inbox that should receive enquiries.
2. Open `js/config.js`.
3. Replace the empty string on `web3FormsKey`:

```javascript
var TS = {
  site: {
    web3FormsKey: "paste-the-key-from-web3forms-here",
    email: ""
  }
};
```

The value to edit is `TS.site.web3FormsKey`.

The key is used in the visitor’s browser. Anyone who views the page source can see it. That is how Web3Forms access keys are designed to work. Do not put an email password, an HMRC login, or any other private secret in this file. If the key is abused, create a new one in the Web3Forms dashboard and replace this value. The inbox that receives enquiries is chosen in the Web3Forms account, not by typing an email password into the website.

A live form submission has not been sent from this project. After you add a real key, send one test enquiry to your own inbox and confirm it arrives.

### 2. Business email

Leave `TS.site.email` as `""` until the real address is known. Do not invent one. When you have it:

```javascript
email: "enquiries@yourdomain.co.uk"
```

The contact page, footer, privacy notice, and terms page will then show a `mailto` link. Placeholder domains such as `example.com` are ignored.

The published phone number is already set to +44 7466 078054 (`tel:+447466078054`) in each HTML page.

## Preview locally

From this folder:

```bash
python3 -m http.server 8080
```

Open [http://127.0.0.1:8080/](http://127.0.0.1:8080/).

Use the local server rather than opening the HTML files directly. The form’s request to Web3Forms is more reliable over `http://` than over `file://`.

Check the form logic without sending an enquiry:

```bash
node tests/enquiry.test.js
```

## Publish with GitHub Pages

The site is already in the shape GitHub Pages expects: `index.html` is in the repository root, links and assets are relative, and `.nojekyll` is included so GitHub does not run the site through Jekyll.

1. Create a repository on GitHub and push this folder to the branch you want to publish (usually `main`).
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select that branch and the **/ (root)** folder, then save.
5. Wait for the Pages deployment to finish. The site address is shown at the top of the Pages settings.

For a project site the address looks like `https://<user>.github.io/<repository>/`. Relative links keep working there. Add the Web3Forms key before you share the address, otherwise visitors will be asked to call instead of using the form.

The styled 404 page is used when GitHub Pages serves `404.html`. On a project site, a missing address several folders deep may not load the stylesheet, because the CSS path is relative. Real pages in the root are unaffected.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Homepage |
| `services.html` | Service areas |
| `how-it-works.html` | Enquiry journey |
| `about.html` | About the business |
| `faq.html` | Common questions |
| `contact.html` | Phone number and enquiry form |
| `privacy.html` | Privacy notice |
| `terms.html` | Terms of service |
| `404.html` | Missing page |
| `uae/index.html` | UAE section homepage |
| `uae/services.html` | UAE service areas |
| `uae/about.html` | About the UAE section |
| `uae/faq.html` | UAE questions |
| `uae/contact.html` | UAE enquiry form |

Shared files: `css/styles.css`, `js/config.js`, `js/main.js`, `js/enquiry.js`, `js/form.js`, `assets/logo.svg`. The UAE pages live in `uae/` and link back to the UK pages. Use the UK / UAE switch in the header to move between them.

Navigation is repeated in each HTML file so the site works with no build step. If you add a page, add it to the header and footer on every page.

## Remaining placeholders

- `TS.site.web3FormsKey` in `js/config.js` is empty.
- `TS.site.email` in `js/config.js` is empty. The site shows “Email address to be confirmed”.
- The privacy notice and terms explain how the website works, including UAE enquiries. They are dated 23 November 2026 and should be reviewed before they are treated as finished legal documents. They do not claim a regulatory registration or a solicitor’s sign-off. The UAE pages do not publish an office address, a UAE phone number, or professional qualifications, because those details were not supplied.
- The owner’s name, qualifications, professional memberships, company number, opening hours, and customer testimonials are not published, because they were not supplied.

## What the form will not do

It does not ask for National Insurance numbers, Unique Taxpayer References, HMRC passwords, bank details, or file uploads. It does not show a success message unless Web3Forms returns HTTP 200 or 201 with `"success": true`. The form is reset only after that confirmed success. Visitors stay on this website; they are not sent to a Web3Forms success page.
