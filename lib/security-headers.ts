// Only the reviewed inline scripts in the saved fashion pages may execute.
// CSP hashes use LF line endings, as normalized by the HTML parser.
const fashionScriptHashes = [
  "'sha256-Ze7OZFKwvd9Fzy0Ai0elk1zW6hNmBEEJccEmk3IbNy8='",
  "'sha256-EhoWxePk3o534b/91UiNFgW2bxV3tHggR1V+fXuzE74='",
  "'sha256-ui0++1rqs1Qt9dLVTJLa6gmdctbqUB5c/0SdckXNEG4='",
];

function securityHeaders(scriptSources: string[]) {
  return {
    "Content-Security-Policy": [
      "default-src 'self'",
      `script-src 'self' ${scriptSources.join(" ")}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "object-src 'none'",
      "frame-src 'none'",
      "frame-ancestors 'self'",
      "base-uri 'none'",
      "form-action 'self'",
    ].join("; "),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "same-origin",
  };
}

export const fashionSecurityHeaders = securityHeaders(fashionScriptHashes);

// Preserve the existing kit filters' onchange="this.form.submit()" only.
export const legacySecurityHeaders = securityHeaders([
  "'unsafe-hashes'",
  "'sha256-osjxnKEPL/pQJbFk1dKsF7PYFmTyMWGmVSiL9inhxJY='",
]);
