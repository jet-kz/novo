import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Novo",
  description: "How Novo collects, uses and protects your information.",
};

const UPDATED = "22 December 2026";
const EMAIL = "info@novong.com";

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="flex flex-col gap-2 scroll-mt-24">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
      <div className="flex flex-col gap-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className="max-w-3xl mx-auto px-5 py-10 md:py-14 flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">Privacy Policy</h1>
        <p className="text-xs text-slate-500">Last updated {UPDATED}</p>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Novo (novong.com) is operated by <strong>Novong Limited</strong>, a company registered in Nigeria. Novo connects customers with stores and delivery riders. This policy explains what
          information we collect when you use Novo, why, and the choices you have.
        </p>
      </header>

      <Section title="Information we collect">
        <ul className="list-disc pl-5 flex flex-col gap-1.5">
          <li><strong>Account details:</strong> your name, email address, phone number and password (stored only as a secure hash).</li>
          <li><strong>Orders:</strong> what you order, delivery addresses, notes you add, and order history.</li>
          <li><strong>Location:</strong> the delivery address you choose and, for riders, location while delivering, so orders can be delivered and tracked.</li>
          <li><strong>Payments:</strong> payment status and references. Card and bank details are entered with our payment partners and are not stored by Novo.</li>
          <li><strong>Stores and riders:</strong> business details, bank details for payouts, and, if a store owner connects one, a WhatsApp number for order alerts.</li>
          <li><strong>Device and usage data:</strong> basic technical information such as browser type and pages used, to keep the service working and secure.</li>
        </ul>
      </Section>

      <Section title="How we use it">
        <ul className="list-disc pl-5 flex flex-col gap-1.5">
          <li>To take, deliver and track orders, and to process payments, refunds and payouts.</li>
          <li>To send order updates by email, push notification, in-app message and, for store owners who turn it on, WhatsApp.</li>
          <li>To provide customer support and resolve disputes.</li>
          <li>To prevent fraud and keep accounts secure.</li>
          <li>To improve Novo.</li>
        </ul>
        <p>We do not sell your personal information.</p>
      </Section>

      <Section title="Who we share it with">
        <ul className="list-disc pl-5 flex flex-col gap-1.5">
          <li><strong>Stores and riders</strong> receive the details needed to prepare and deliver your order (such as your name, phone number and delivery address).</li>
          <li><strong>Payment partners</strong> process payments, refunds and payouts.</li>
          <li><strong>Service providers</strong> that run parts of Novo for us, such as hosting, email delivery and WhatsApp messaging (Meta). They may only use the information to provide their service to us.</li>
          <li><strong>Authorities</strong>, when the law requires it.</li>
        </ul>
      </Section>

      <Section title="WhatsApp">
        <p>
          Store owners can connect a WhatsApp number in their settings to receive new orders and manage them
          from the chat. We use the number only for this, it is verified with a one-time code, and it can be
          disconnected at any time in Settings. Messages are sent through the WhatsApp Business Platform
          provided by Meta.
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          We keep your information while your account is open and afterwards only as long as needed for
          orders, payments, legal and tax records, or to resolve disputes.
        </p>
      </Section>

      <Section title="Your choices and rights">
        <p>
          You can view and update your details in your profile. You can ask us for a copy of your
          information, to correct it, or to delete it, by emailing <a className="text-[#087F5B] font-semibold" href={`mailto:${EMAIL}`}>{EMAIL}</a>.
          These rights are provided under the Nigeria Data Protection Act 2023.
        </p>
      </Section>

      <Section id="delete" title="Deleting your data">
        <p>
          To delete your Novo account and personal information, email <a className="text-[#087F5B] font-semibold" href={`mailto:${EMAIL}?subject=Delete%20my%20account`}>{EMAIL}</a> from
          the email address on your account with the subject &quot;Delete my account&quot;. We will confirm and
          complete the deletion within 30 days, except for records we must keep by law (for example payment
          records).
        </p>
      </Section>

      <Section title="Security">
        <p>
          We use encryption in transit, hashed passwords and access controls to protect your information.
          No system is perfectly secure, so please keep your password private.
        </p>
      </Section>

      <Section title="Changes and contact">
        <p>
          We may update this policy and will change the date above when we do. Questions? Email{" "}
          <a className="text-[#087F5B] font-semibold" href={`mailto:${EMAIL}`}>{EMAIL}</a>.
        </p>
      </Section>
    </main>
  );
}
