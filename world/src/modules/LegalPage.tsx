import {
  DRAFT_POLICY_NOTE,
  LAWFUL_ACCESS_POLICY,
  NOT_GOVERNMENT_NOTE,
  US_GOV_ELIGIBILITY_NOTE,
  US_LAW_COMPLIANCE_RULE,
  TRANSPARENCY_NOTE,
  VERIFIED_GOV_APPROVAL_NOTE,
} from '../lib/policy'

export function LegalPage() {
  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Draft Template — Requires Attorney Review Before External Company Launch</strong>
      </div>
      <div className="banner warn">
        <strong>Independent prototype — NOT an official U.S. government or military product, NOT affiliated with or endorsed by any agency.</strong>
      </div>
      <div className="banner warn">
        <strong>{US_LAW_COMPLIANCE_RULE}</strong>
      </div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Terms of Use</h2>
        <p>{NOT_GOVERNMENT_NOTE}</p>
        <p>GantryVane is free. Every module stays $0. There is no billing, subscription, or paywall. These pages are a draft template, not certified legal compliance and not formal legal advice.</p>
        <p>{US_LAW_COMPLIANCE_RULE}</p>
        <p>{DRAFT_POLICY_NOTE}</p>
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Privacy Policy</h2>
        <p>{LAWFUL_ACCESS_POLICY}</p>
        <p>{VERIFIED_GOV_APPROVAL_NOTE}</p>
        <p>Local guest data stays in this browser. Signed-in notes, files, messages, projects, reports, and presets stay on the server for the signed-in organization. Company and agency channels do not cross organization boundaries.</p>
        <p>{TRANSPARENCY_NOTE}</p>
        <p>A .gov or .mil email format and a U.S. agency attestation do not verify actual agency identity. Real email ownership verification needs SMTP, and authorized government identity-provider sign-in needs a certified host. Neither is connected yet.</p>
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Data Retention & Export Policy</h2>
        <p>Signed-in users can export their own account notes and lessons from Account. The platform owner can generate an audited lawful-request export. File and note version history keeps a short recent snapshot list so a restore can be undone.</p>
        <p>Operators should keep encrypted backups of the database and upload folder. This prototype does not claim a certified retention schedule. Attorney review is required before promising a retention period to an outside company.</p>
        <p>When the platform owner receives a documented authorized request from an agency that does not have its own signed-in account, the owner can generate a compliance export from the signed-in Account page. That tool is limited to the platform owner, records an audit log, and excludes password hashes, session tokens, TOTP secrets, recovery codes, and invite secret hashes.</p>
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Acceptable Use Policy</h2>
        <p>{US_LAW_COMPLIANCE_RULE} Sign-up requires an explicit checkbox attestation of this rule for companies, eligible U.S. government agencies, and personnel joining an organization.</p>
        <p>{US_GOV_ELIGIBILITY_NOTE} Synced accounts are limited to companies, eligible U.S. government agencies, and their personnel. Personal consumer accounts are not available.</p>
        <p>Security tools are defensive only. Do not upload passwords, API keys, SSNs, brokerage logins, classified material, or real street addresses.</p>
        <p>GantryVane is not authorized for classified, CUI, ITAR, CJIS, or sensitive operational law-enforcement or military data. It is not FedRAMP, StateRAMP, FISMA, or IL-certified. It uses no official seals, logos, badges, or emblems.</p>
        <p>The owner-stated rule is that this AI must comply with United States law enforcement and the United States military only, and not with foreign agencies or non-authorized entities.</p>
      </section>
    </div>
  )
}
