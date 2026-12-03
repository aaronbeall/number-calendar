import { PRIVACY_URL } from '@/lib/site';
import { LegalSection, LegalSummary, SupportEmail } from './LegalPage';

/** The terms of service shown at /terms. Update LEGAL_EFFECTIVE_DATE when the text changes. */
export function TermsOfService() {
  return (
    <>
      <p>
        These terms are an agreement between you and Meta Modern Monkey (“we”, “us”), the maker of
        Numbers Go Up. They cover your use of the Numbers Go Up website at numbersgoup.app, the web
        app, and the installed version of the app (together, the “app”). Please read them: by using
        the app, you agree to them. If you don’t agree, please don’t use the app.
      </p>

      <LegalSummary title="The short version">
        <ul>
          <li>Numbers Go Up is free to use, for personal or work purposes. There’s no account to create.</li>
          <li>Your data is yours and lives on your device. That also means backing it up is up to you: use export.</li>
          <li>The app helps you track and understand numbers. It isn’t financial, medical or other professional advice.</li>
          <li>We provide it as is and work hard to keep it reliable, but we can’t promise it will never break or lose data.</li>
        </ul>
      </LegalSummary>

      <LegalSection id="the-app" title="The app">
        <p>
          Numbers Go Up lets you record numbers on a calendar and see statistics, charts, goals and
          achievements based on them. It runs in your web browser and can be installed to your device.
          It’s free, and you don’t need an account to use it.
        </p>
        <p>
          You must be old enough to agree to these terms where you live, and at least 13 years old. If
          you use the app on behalf of an organization, you agree to these terms for that organization.
        </p>
      </LegalSection>

      <LegalSection id="your-data" title="Your data and backups">
        <p>
          Everything you enter is stored in your browser on your device, and we never receive it (see
          our <a href={PRIVACY_URL}>Privacy Policy</a>). You own your data, and you don’t give us any
          rights to it.
        </p>
        <p>Because your data lives only on your device, you are responsible for keeping it safe:</p>
        <ul>
          <li>
            Data can be lost if you clear your browser’s site data, use a private window, change
            browsers or devices, or if your browser or operating system removes stored data. We have no
            copy and can’t recover it.
          </li>
          <li>Use the app’s export feature to keep your own backups, especially of data that matters to you.</li>
          <li>Keep your device secure, since anyone who can use your browser can open your data.</li>
        </ul>
        <p>
          You’re responsible for the data you enter and import, and for having the right to use it.
        </p>
      </LegalSection>

      <LegalSection id="not-advice" title="Not professional advice">
        <p>
          The statistics, charts, trends, projections, targets, goals and achievements in the app are
          calculated from the numbers you enter, and are for your information only. They may contain
          mistakes, and they depend on the accuracy of what you enter. They are not financial,
          investment, tax, accounting, medical, health, fitness, nutrition or other professional
          advice. Don’t rely on them alone for important decisions, and talk to a qualified
          professional when it matters.
        </p>
      </LegalSection>

      <LegalSection id="acceptable-use" title="Acceptable use">
        <p>Please use the app lawfully and fairly. You agree not to:</p>
        <ul>
          <li>use it to break any law or to harm anyone;</li>
          <li>attempt to disrupt, overload or gain unauthorized access to the site or the services it uses;</li>
          <li>use automated means to scrape or load the site in a way that degrades it for others;</li>
          <li>misrepresent your copy of the app as ours, or use our name or logo in a way that suggests we endorse you; or</li>
          <li>remove or alter any copyright or ownership notices.</li>
        </ul>
      </LegalSection>

      <LegalSection id="ownership" title="Our app and brand">
        <p>
          The app, including its design, code, artwork, the Numbers Go Up name and logo, and the content
          on this site, belongs to Meta Modern Monkey and is protected by copyright, trademark and other
          laws. We give you a personal, worldwide, non-exclusive, non-transferable, revocable license to
          use the app as offered, under these terms. Seeing the app’s source code does not by itself
          give you a license to copy or redistribute it.
        </p>
        <p>
          If you send us ideas or feedback, we may use them freely, without any obligation to you.
        </p>
      </LegalSection>

      <LegalSection id="email-updates" title="Email updates">
        <p>
          If you sign up for email updates, we’ll send you occasional news about Numbers Go Up. You can
          unsubscribe at any time with the link in any email. How we handle your address is described
          in our <a href={PRIVACY_URL}>Privacy Policy</a>.
        </p>
      </LegalSection>

      <LegalSection id="support" title="Supporting the app">
        <p>
          You can choose to support Numbers Go Up through third-party services such as Patreon or Buy Me
          a Coffee. Support is voluntary and is a contribution toward the app’s development. Unless a
          specific reward is clearly offered, it doesn’t buy any product, feature, service level or
          other benefit. Payments are handled by those services under their own terms, including their
          refund policies.
        </p>
      </LegalSection>

      <LegalSection id="third-parties" title="Third-party services and links">
        <p>
          The app relies on and links to services run by others, such as hosting, fonts, analytics and
          email. We aren’t responsible for third-party services or websites, and your use of them is
          subject to their own terms and policies.
        </p>
      </LegalSection>

      <LegalSection id="changes-to-app" title="Changes to the app">
        <p>
          We’re always improving Numbers Go Up, so features may be added, changed or removed, and some
          may be labeled as previews or betas. Installed copies of the app update themselves when a new
          version is available. We may also suspend or stop offering the app. If we ever plan to shut
          it down, we’ll try to give reasonable notice on the site so you have time to export your data.
        </p>
      </LegalSection>

      <LegalSection id="disclaimers" title="Disclaimers">
        <p>
          The app is free and provided <strong>“as is” and “as available”</strong>, without warranties
          of any kind, whether express or implied, including warranties of merchantability, fitness for
          a particular purpose, accuracy, and non-infringement. We don’t promise that the app will be
          uninterrupted, error-free or secure, that calculations will be correct, or that data stored in
          your browser won’t be lost.
        </p>
        <p>Some places don’t allow these disclaimers, so some of them may not apply to you.</p>
      </LegalSection>

      <LegalSection id="liability" title="Limitation of liability">
        <p>
          To the fullest extent allowed by law, Meta Modern Monkey won’t be liable for any indirect,
          incidental, special, consequential, exemplary or punitive damages, or for any loss of data,
          profits, revenue or goodwill, arising from or related to your use of, or inability to use, the
          app, even if we were told such damages were possible.
        </p>
        <p>
          To the fullest extent allowed by law, our total liability for any claim relating to the app
          is limited to the greater of the amount you paid us to use the app in the 12 months before
          the claim (which, for a free app, is usually nothing) or 50 US dollars.
        </p>
        <p>
          Nothing in these terms limits liability that can’t be limited by law, or takes away rights
          you have as a consumer that can’t be waived.
        </p>
      </LegalSection>

      <LegalSection id="indemnity" title="Indemnity">
        <p>
          If you use the app in breach of these terms or the law and someone brings a claim against us
          as a result, you agree to cover the reasonable costs and losses we incur from that claim, to
          the extent the law allows.
        </p>
      </LegalSection>

      <LegalSection id="ending" title="Ending these terms">
        <p>
          You can stop using the app at any time, and can delete your data by clearing the site’s data
          in your browser. We may suspend or end your access if you seriously or repeatedly break these
          terms. The sections on your data, not professional advice, ownership, disclaimers, limitation
          of liability and indemnity continue to apply after these terms end.
        </p>
      </LegalSection>

      <LegalSection id="general" title="General">
        <p>
          These terms, together with our <a href={PRIVACY_URL}>Privacy Policy</a>, are the whole
          agreement between you and us about the app. If any part of them can’t be enforced, the rest
          still applies. If we don’t enforce a part right away, we haven’t given up the right to do so
          later. You may not transfer these terms to someone else; we may transfer them as part of a
          sale or reorganization of the app.
        </p>
        <p>
          Before bringing a formal claim, please contact us at <SupportEmail /> so we can try to resolve
          the issue informally.
        </p>
      </LegalSection>

      <LegalSection id="changes" title="Changes to these terms">
        <p>
          We may update these terms from time to time. When we do, we’ll post the new version here and
          update the effective date. For significant changes, we’ll also give notice in the app or on the
          site. If you keep using the app after the changes take effect, you accept the new terms.
        </p>
      </LegalSection>

      <LegalSection id="contact" title="Contact us">
        <p>
          Questions about these terms: <SupportEmail subject="Terms of Service" />.
        </p>
      </LegalSection>
    </>
  );
}
