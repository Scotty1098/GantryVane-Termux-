import {
  ACCESS_POLICY_BODY,
  ACCESS_POLICY_ENFORCEMENT,
  ACCESS_POLICY_LABEL,
  DEFENSIVE_ONLY_NOTE,
  DRAFT_POLICY_NOTE,
  LAWFUL_ACCESS_POLICY,
  NOT_GOVERNMENT_NOTE,
  OWNER_POLICY_SHORT,
  PASSWORD_POLICY_BODY,
  PASSWORD_POLICY_LABEL,
  TRANSPARENCY_NOTE,
  US_GOV_ELIGIBILITY_NOTE,
  US_LAW_COMPLIANCE_RULE,
  VERIFIED_GOV_APPROVAL_NOTE,
} from '../lib/policy'

export function CompliancePage() {
  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Owner-stated policy.</strong> {NOT_GOVERNMENT_NOTE} {US_GOV_ELIGIBILITY_NOTE} This is not authorization for classified, CUI, ITAR, CJIS, or sensitive operational data, and it is not FedRAMP, StateRAMP, FISMA, or IL-certified. A .gov or .mil address does not verify agency identity until email ownership or an authorized government identity provider is connected.
      </div>
      <div className="banner warn">
        <strong>{US_LAW_COMPLIANCE_RULE}</strong>
      </div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Compliance, Access & Governance</h2>
        <p>
          This page records the app owner&apos;s stated compliance and governance rule for GantryVane. It is a product policy for this independent prototype.
        </p>
        <div className="card">
          <strong>U.S. law compliance</strong>
          <p>{US_LAW_COMPLIANCE_RULE}</p>
        </div>
        <div className="card">
          <strong>Lawful access</strong>
          <p>{LAWFUL_ACCESS_POLICY}</p>
          <p>{VERIFIED_GOV_APPROVAL_NOTE}</p>
          <p>{DRAFT_POLICY_NOTE}</p>
        </div>
        <div className="card">
          <strong>Owner&apos;s rule</strong>
          <p>{OWNER_POLICY_SHORT}</p>
        </div>
        <div className="card">
          <strong>{ACCESS_POLICY_LABEL}</strong>
          <p>{ACCESS_POLICY_BODY}</p>
          <p>{ACCESS_POLICY_ENFORCEMENT}</p>
        </div>
        <div className="card">
          <strong>{PASSWORD_POLICY_LABEL}</strong>
          <p>{PASSWORD_POLICY_BODY}</p>
        </div>
        <div className="card">
          <strong>What this is not</strong>
          <p>
            GantryVane does not use government or military seals, names, badges, or branding. It does not claim authorization, endorsement, or a live connection to any U.S. or foreign agency.
          </p>
        </div>
        <div className="card">
          <strong>How version 1 applies the rule</strong>
          <p>
            The local assistant declines requests that ask it to act for a foreign agency or a non-authorized entity, and it declines requests that ask for help breaking U.S. law. Version 1 does not contact law enforcement, military systems, or any outside agency. Private organization records stay behind a signed-in session.
          </p>
        </div>
        <div className="card">
          <strong>Defensive security only</strong>
          <p>{DEFENSIVE_ONLY_NOTE}</p>
        </div>
        <div className="card">
          <strong>Transparency</strong>
          <p>{TRANSPARENCY_NOTE}</p>
        </div>
      </section>
    </div>
  )
}
