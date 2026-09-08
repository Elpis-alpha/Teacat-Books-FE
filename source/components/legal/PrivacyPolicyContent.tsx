import { LegalHeading, LegalList, LegalText } from "./LegalLayout";

/* TODO: have a lawyer review this before launch — it is a template, not legal advice. */
const PrivacyPolicyContent = () => {
  return (
    <>
      <LegalText>
        This Privacy Policy explains what information Teacat Books collects when
        you use the site, why we collect it, and the choices you have. By using
        Teacat Books you agree to the practices described here.
      </LegalText>

      <LegalHeading>Information we collect</LegalHeading>
      <LegalText>
        When you create an account and use the service we store:
      </LegalText>
      <LegalList
        items={[
          "Account details you provide — your name, email address, and (optionally) a short bio and profile image.",
          "Library activity — the books you borrow and buy, your reading progress, and bookmarks.",
          "Reviews and ratings you submit.",
          "For authors — books you submit for review and, where you request payouts, a Solana wallet address.",
          "Basic technical data your browser sends with each request, such as your IP address.",
        ]}
      />

      <LegalHeading>How we use your information</LegalHeading>
      <LegalList
        items={[
          "To operate your account and lend, sell, and display books.",
          "To sync your reading position and preferences across devices.",
          "To show reviews and public author profiles.",
          "To detect misuse, enforce borrowing limits, and keep the service secure.",
          "To contact you about your account or important service changes.",
        ]}
      />

      <LegalHeading>Cookies</LegalHeading>
      <LegalText>Teacat Books uses a small number of cookies:</LegalText>
      <LegalList
        items={[
          "teacat-books-user-token — keeps you signed in. Expires after 7 days.",
          "read-theme — remembers your reader appearance settings. Scoped to the reader and kept for up to a year.",
          "teacat-cookie-consent — records that you have seen the cookie notice.",
        ]}
      />
      <LegalText>
        These cookies are needed for the site to work as intended. We do not use
        advertising or third-party analytics cookies.
      </LegalText>

      <LegalHeading>Sharing and third parties</LegalHeading>
      <LegalList
        items={[
          "Payments are processed by Helio. When you buy or borrow a paid book you are directed to Helio to complete the transaction; we receive confirmation of payment.",
          "Images are stored and served through Cloudinary.",
          "Author payout details (wallet addresses) are used only to send payments on the Solana network.",
          "We may disclose information if required by law or to protect the rights and safety of our users.",
        ]}
      />
      <LegalText>We do not sell your personal information.</LegalText>

      <LegalHeading>Your choices</LegalHeading>
      <LegalList
        items={[
          "You can edit your name, bio, image, and social links from your profile at any time.",
          "You can set your borrowing history to private with the “keep borrow history private” option, which hides it from public profiles.",
          "You can request deletion of your account and associated personal data by contacting us.",
        ]}
      />

      <LegalHeading>Data retention</LegalHeading>
      <LegalText>
        We keep your information for as long as your account is active. Some
        records — such as completed transactions — may be retained longer where
        required for legal or accounting reasons.
      </LegalText>

      <LegalHeading>Changes to this policy</LegalHeading>
      <LegalText>
        We may update this policy from time to time. When we do, we will revise
        the “last updated” date above and, for significant changes, notify you
        through the service.
      </LegalText>
    </>
  );
};
export default PrivacyPolicyContent;

// <LegalHeading>Contact</LegalHeading>
// <LegalText>
//   {/* TODO: replace with a real contact address */}
//   Questions about this policy can be sent to hello@teacatbooks.example.
// </LegalText>
