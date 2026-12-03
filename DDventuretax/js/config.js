/* DDventuretax site configuration
   --------------------------------------------------------------
   1. Web3Forms access key
      Create a key at https://web3forms.com using the inbox that
      should receive enquiries. Paste it below as TS.site.web3FormsKey.

      Example:
        web3FormsKey: "12345678-1234-1234-1234-123456789abc"

      This key is read by the browser and is visible to anyone who
      views the page source. Web3Forms access keys are meant to be
      used on a public page. Do not put an email password, an HMRC
      login, or any other private secret in this file. If the key
      is misused, create a new one in Web3Forms and replace it here.

   2. Business email
      Leave email as an empty string until the real address is known.
      Do not invent one. When it is confirmed, set for example:
        email: "enquiries@yourdomain.co.uk"
      The contact page, footer, and privacy notice will then show a
      mailto link. Until then they say "Email address to be confirmed".
   -------------------------------------------------------------- */

var TS = {
  site: {
    web3FormsKey: "",
    email: ""
  }
};
