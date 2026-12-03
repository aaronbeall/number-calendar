import { TERMS_URL } from '@/lib/site';
import { LegalSection, LegalSummary, SupportEmail } from './LegalPage';

/**
 * The privacy policy shown at /privacy. When the app starts sending anything new off the device
 * (a new analytics tool, sync, AI features), update this text and LEGAL_EFFECTIVE_DATE.
 */
export function PrivacyPolicy() {
  return (
    <>
      <p>
        Numbers Go Up is a calendar for the numbers you track every day. It was built so that those
        numbers stay with you. This policy explains exactly what that means, the small amount of
        information we do collect, and the choices you have.
      </p>

      <LegalSummary title="The short version">
        <ul>
          <li>There are no accounts. Everything you enter is saved in your own browser, on your own device. We never receive it.</li>
          <li>We use Google Analytics to count visits and see which pages get used. It doesn't see the numbers you enter.</li>
          <li>If you sign up for email updates, we keep your email address with our email provider, EmailOctopus, so we can send them. You can unsubscribe at any time.</li>
          <li>We don't sell your information, and we don't show ads.</li>
        </ul>
      </LegalSummary>

      <LegalSection id="who-we-are" title="Who we are">
        <p>
          Numbers Go Up (the “app”, available at numbersgoup.app) is made and run by Meta Modern Monkey
          (“we”, “us”). For any privacy question or request, email <SupportEmail subject="Privacy" />.
        </p>
        <p>
          This policy covers the Numbers Go Up website, the web app, and the installed version of the
          app (the progressive web app you can add to a home screen or desktop). Using them also means
          you agree to our <a href={TERMS_URL}>Terms of Service</a>.
        </p>
      </LegalSection>

      <LegalSection id="your-data" title="Your data stays on your device">
        <p>
          The calendars, numbers, notes, goals, targets, milestones and achievements you create are
          stored in your browser’s own storage on your device (IndexedDB). Your preferences, such as
          theme, chart settings and which tips you’ve dismissed, are kept in the same place
          (localStorage). None of this is sent to us or to anyone else, and we have no way to see it.
        </p>
        <p>This has a few consequences worth knowing:</p>
        <ul>
          <li>Your data is only on the device and browser where you entered it. It does not sync between devices.</li>
          <li>
            Clearing your browser’s site data, uninstalling the browser, using a private window, or
            the browser deciding to free up space can delete it. Because we never have a copy, we
            can’t restore it.
          </li>
          <li>Anyone with access to your device and browser profile can open the app and see your data.</li>
        </ul>
        <p>
          You can keep your own backups with the app’s export feature, and bring data back with
          import. Exported files are saved wherever you choose and are yours to look after. Importing
          reads the file in your browser; it isn’t uploaded anywhere.
        </p>
        <p>
          The app works offline. When you install it or visit it, your browser keeps a copy of the
          app’s code (a service worker cache) so it can open without a connection. That cache holds
          the app, not your data.
        </p>
      </LegalSection>

      <LegalSection id="what-we-collect" title="Information we do collect">
        <h3>Usage analytics</h3>
        <p>
          We use Google Analytics, a service from Google, to understand how many people visit and which
          parts of the site and app they use. When you load a page, Google Analytics sets cookies in
          your browser and records things like:
        </p>
        <ul>
          <li>the pages you view, including the page address and title, and how you got there (for example, the site that linked to us);</li>
          <li>your browser, operating system, device type and screen size;</li>
          <li>an approximate location (country or city), worked out from your IP address;</li>
          <li>when you visited and how long you stayed.</li>
        </ul>
        <p>
          Google Analytics doesn’t receive the numbers or notes you enter. Page titles in the app can
          include the name you gave a calendar, so avoid putting anything sensitive in a calendar’s
          name. We use analytics only in aggregate, to improve the app, and we don’t use it to identify
          you or for advertising. You can read{' '}
          <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">how Google uses this information</a>.
        </p>

        <h3>Email updates</h3>
        <p>
          If you choose to sign up for email updates, we collect your email address and the date you
          signed up. We send it to EmailOctopus, the service we use to store our mailing list and send
          the emails. EmailOctopus may also record whether an email was delivered and opened and which
          links were clicked, which helps us know whether the updates are useful.
        </p>
        <p>
          We use your address only to send news about Numbers Go Up. Every email has an unsubscribe
          link, and you can also ask us to remove you at <SupportEmail subject="Unsubscribe" />. See{' '}
          <a href="https://emailoctopus.com/legal/privacy" target="_blank" rel="noopener noreferrer">EmailOctopus’s privacy policy</a>{' '}
          for how they handle data.
        </p>

        <h3>Emails you send us</h3>
        <p>
          If you write to us, we receive your email address and whatever you include in the message.
          We use it to reply and to help you, and keep it only as long as needed for that.
        </p>

        <h3>Hosting and fonts</h3>
        <p>
          The site is hosted on GitHub Pages. Like any web server, GitHub receives your IP address and
          basic request details when your browser loads the site, and may keep them in security logs;
          see the{' '}
          <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">GitHub privacy statement</a>.
          The app’s typeface is loaded from Google Fonts, so your browser also requests it from Google;
          see the{' '}
          <a href="https://developers.google.com/fonts/faq/privacy" target="_blank" rel="noopener noreferrer">Google Fonts privacy FAQ</a>.
        </p>
      </LegalSection>

      <LegalSection id="sharing" title="Sharing and links">
        <p>
          When you use a share button, the app hands the text, link or image to your device’s own share
          menu, and you choose where it goes. Nothing is sent to us.
        </p>
        <p>
          The site links to other services, such as Patreon and Buy Me a Coffee for anyone who wants to
          support the app. If you follow those links or pay through them, their own privacy policies
          apply, and we only receive what those services share with creators (for example, your name
          and the amount of your support).
        </p>
      </LegalSection>

      <LegalSection id="how-we-use" title="How we use information">
        <p>We use the limited information above to:</p>
        <ul>
          <li>run, secure and fix the site and app;</li>
          <li>understand which features are used, so we can improve them;</li>
          <li>send email updates to people who asked for them;</li>
          <li>answer questions and support requests;</li>
          <li>meet legal obligations.</li>
        </ul>
        <p>
          We don’t sell or rent personal information, we don’t share it for cross-context behavioral
          advertising, and we don’t run ads in the app.
        </p>
        <p>
          If you’re in the European Economic Area, the UK or Switzerland, the legal bases we rely on
          are your consent (for email updates, which you can withdraw at any time by unsubscribing) and
          our legitimate interests in running, securing and improving a free app (for analytics, hosting
          and support emails).
        </p>
      </LegalSection>

      <LegalSection id="cookies" title="Cookies and browser storage">
        <p>
          Google Analytics uses cookies (named <code>_ga</code> and <code>_ga_…</code>) to tell visits
          apart. The app itself doesn’t use cookies; it uses your browser’s storage (IndexedDB and
          localStorage) only to save your data and preferences on your device, as described above.
        </p>
        <p>You can opt out of analytics by:</p>
        <ul>
          <li>blocking or clearing cookies for numbersgoup.app in your browser settings;</li>
          <li>using a content blocker that blocks Google Analytics; or</li>
          <li>
            installing the{' '}
            <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">Google Analytics opt-out browser add-on</a>.
          </li>
        </ul>
        <p>The app works the same either way.</p>
      </LegalSection>

      <LegalSection id="retention" title="How long we keep information">
        <ul>
          <li>Analytics data is kept by Google Analytics for no more than 14 months, then deleted automatically.</li>
          <li>Your email address stays on our mailing list until you unsubscribe or ask us to remove it.</li>
          <li>Support emails are kept as long as needed to help you and for our records.</li>
          <li>Your calendar data stays on your device until you delete it; we never hold it.</li>
        </ul>
      </LegalSection>

      <LegalSection id="your-rights" title="Your rights and choices">
        <p>
          Depending on where you live (for example, under the GDPR in Europe and the UK, or state laws
          such as the CCPA in California), you may have the right to ask us to:
        </p>
        <ul>
          <li>tell you what personal information we hold about you, and give you a copy;</li>
          <li>correct it;</li>
          <li>delete it;</li>
          <li>restrict or object to how we use it, including withdrawing consent;</li>
          <li>move it to another service.</li>
        </ul>
        <p>
          To make a request, email <SupportEmail subject="Privacy request" />. We’ll answer within 30
          days, may need to confirm the request comes from you, and won’t treat you differently for
          making it. You also have the right to complain to your local data protection authority.
        </p>
        <p>
          Because your calendar data never reaches us, you control it directly: you can view, export,
          change or delete it in the app at any time, and clearing the site’s data in your browser
          removes it completely.
        </p>
      </LegalSection>

      <LegalSection id="security" title="Security">
        <p>
          The site is served over HTTPS. Your calendar data is protected by your browser’s
          storage rules, which keep it readable only by this site on your device; its safety also
          depends on the security of your device and browser. We limit what we collect in the first
          place, and use reputable providers for the little we do. No system is perfectly secure, so
          please let us know at <SupportEmail subject="Security" /> if you find a problem.
        </p>
      </LegalSection>

      <LegalSection id="international" title="International transfers">
        <p>
          We and the services we use may process information in the United States and other countries
          whose data protection laws differ from yours. Where the law requires it, these transfers rely
          on safeguards such as the European Commission’s standard contractual clauses or the EU-US
          Data Privacy Framework.
        </p>
      </LegalSection>

      <LegalSection id="children" title="Children">
        <p>
          Numbers Go Up isn’t directed to children under 13 (or under 16 in the European Economic Area
          and the UK), and we don’t knowingly collect personal information from them. If you believe a
          child has signed up for email updates, contact us and we’ll remove the address.
        </p>
      </LegalSection>

      <LegalSection id="changes" title="Changes to this policy">
        <p>
          If we change how we handle information, we’ll update this page and its effective date. If we
          ever add a feature that sends your calendar data off your device, such as syncing between
          devices, it will be optional, we’ll explain it here first, and we’ll ask before turning it on.
          For significant changes we’ll also give notice in the app or by email to subscribers.
        </p>
      </LegalSection>

      <LegalSection id="contact" title="Contact us">
        <p>
          Questions, requests or concerns about privacy: <SupportEmail subject="Privacy" />.
        </p>
      </LegalSection>
    </>
  );
}
