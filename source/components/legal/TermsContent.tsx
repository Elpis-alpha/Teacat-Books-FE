import { LegalHeading, LegalList, LegalText } from "./LegalLayout";

/* TODO: have a lawyer review this before launch — it is a template, not legal advice. */
const TermsContent = () => {
  return (
    <>
      <LegalText>
        These Terms &amp; Conditions govern your use of Teacat Books. By
        creating an account or using the service you agree to them. If you do
        not agree, please do not use Teacat Books.
      </LegalText>

      <LegalHeading>Accounts</LegalHeading>
      <LegalList
        items={[
          "You must provide accurate account information and keep it up to date.",
          "You are responsible for activity that happens under your account and for keeping your login secure.",
          "You must be old enough to form a binding contract in your country to use the service.",
        ]}
      />

      <LegalHeading>Borrowing books</LegalHeading>
      <LegalList
        items={[
          "Borrowed books are available to you for a set hold period. When the period ends, access returns automatically.",
          "A limited number of copies of each title are available at a time. If none are free you may need to wait.",
          "Repeatedly returning books late may temporarily suspend your ability to borrow.",
          "Borrowing is for personal reading only.",
        ]}
      />

      <LegalHeading>Buying books</LegalHeading>
      <LegalList
        items={[
          "Buying a book grants you a personal, non-transferable licence to read it through Teacat Books. It does not transfer ownership of the underlying files or any copyright.",
          "Purchases are processed by Helio. Prices are shown before you confirm.",
          "Except where required by law, completed purchases are non-refundable.",
        ]}
      />

      <LegalHeading>Author submissions</LegalHeading>
      <LegalList
        items={[
          "You may apply to become an author and submit books for review. We may accept or decline submissions at our discretion.",
          "You must own or have the rights to everything you upload, and your content must not infringe anyone else’s rights.",
          "You keep ownership of your work. You grant Teacat Books the licence needed to store, display, lend, and sell it through the service while it is published.",
          "You are responsible for any tax or reporting obligations on payouts you receive.",
        ]}
      />

      <LegalHeading>Acceptable use</LegalHeading>
      <LegalList
        items={[
          "Do not copy, download, redistribute, or resell books outside the reader.",
          "Do not attempt to bypass borrowing limits, access controls, or security measures.",
          "Do not post reviews or profile content that is unlawful, abusive, or deliberately misleading.",
          "Do not disrupt or overload the service.",
        ]}
      />

      <LegalHeading>Availability and changes</LegalHeading>
      <LegalText>
        We may add, change, or remove features, titles, and prices, and we may
        suspend or discontinue the service. We will give reasonable notice of
        material changes where we can.
      </LegalText>

      <LegalHeading>Disclaimer and liability</LegalHeading>
      <LegalText>
        The service is provided on an “as is” and “as available” basis without
        warranties of any kind. To the fullest extent permitted by law, Teacat
        Books is not liable for indirect or consequential losses, or for loss of
        data or access arising from your use of the service.
      </LegalText>

      <LegalHeading>Termination</LegalHeading>
      <LegalText>
        You can stop using Teacat Books at any time. We may suspend or close
        accounts that breach these terms or that we are required to act on by
        law.
      </LegalText>
    </>
  );
};
export default TermsContent;

// <LegalHeading>Contact</LegalHeading>
// <LegalText>
//   {/* TODO: replace with a real contact address */}
//   Questions about these terms can be sent to hello@teacatbooks.example.
// </LegalText>
