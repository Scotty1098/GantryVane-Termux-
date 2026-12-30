export const OWNER_POLICY_TITLE = 'Compliance & Governance Policy'

export const OWNER_POLICY_SHORT =
  "Owner's stated rule: this AI must comply with United States law enforcement and the United States military only, and not with foreign agencies or non-authorized entities."

export const TRANSPARENCY_NOTE =
  'Version 1 runs on local built-in logic and interactive generators in your browser. It is not a self-training frontier model. If the server has an optional OpenAI or xAI key, signed-in chat may send the question and grounded notes to that provider. The browser never receives those keys. When server TTS is enabled, text read aloud is sent to the xAI TTS API. That playback is AI-Generated Speech (xAI Custom Voice), not live human speech.'

export const NOT_GOVERNMENT_NOTE =
  'GantryVane is an independent prototype. It is not an official U.S. government, law enforcement, or military product, it uses no official seals or branding, and it claims no live government integration or endorsement.'

export const US_LAW_COMPLIANCE_RULE =
  'All users must comply with all applicable United States federal, state, and local laws and lawful U.S. local, state, and federal law-enforcement requests at all times.'

export const US_GOV_ELIGIBILITY_NOTE =
  'Eligible U.S. local, county, tribal, state, and federal government agencies, including U.S. law-enforcement agencies, may register under the U.S. government organization type for $0 synced access after owner review. Foreign government domains are rejected.'

export const LAWFUL_ACCESS_POLICY =
  'The owner\'s standing policy is that authorized United States government and lawful U.S. local, state, and federal law-enforcement requests are honored to the full extent permitted by law, with zero login fee and zero waitlist priority restriction. An agency that needs its own workspace signs in with an approved organization account. A request that arrives without an agency account is handled only by the signed-in platform owner through the audited lawful-export tool. This app does not provide an unauthenticated monitoring route, public admin dashboard, magic URL, credential-free view of private data, or a way to impersonate official government systems.'

export const VERIFIED_GOV_APPROVAL_NOTE =
  'Verified .gov or .mil auto-approval, which would skip manual owner review, stays off until real SMTP email verification or an authorized federal identity provider is connected and the mailbox is cryptographically verified. The server flag AUTO_APPROVE_VERIFIED_US_GOV defaults to false and cannot approve an account while email_verified_at is empty. A typed .gov or .mil address can be spoofed and does not skip login or owner review.'

export const DRAFT_POLICY_NOTE =
  'These notices are draft product policy for an independent prototype. They require attorney review before onboarding real companies or claiming statutory procedures. GantryVane is not FedRAMP, StateRAMP, FISMA, or IL-certified, and it is not authorized for classified, CUI, ITAR, or CJIS data.'

export const DEFENSIVE_ONLY_NOTE =
  'Security features are defensive only. The studio does not provide offensive hacking, exploitation, payload generation, or intrusion tools.'

export const ACCESS_POLICY_LABEL = 'Free for Everyone — Open Independent Prototype'

export const ACCESS_POLICY_BODY =
  'GantryVane is free for everyone. Every module stays $0. There is no paywall, no fee, no subscription, and no credit card. Local guest mode stays open. Synced accounts are limited to companies, eligible U.S. government agencies, and their personnel. Email ownership verification and MFA are not connected yet. This is not an official government product.'

export const PASSWORD_POLICY_LABEL = 'Intended Production Password Policy (Documentation Only)'

export const PASSWORD_POLICY_BODY =
  'The intended production password policy uses a minimum of 8 to 15 characters. Password-only accounts should use 15 or more characters. When 2-step verification or MFA is enabled, the minimum is 8 or more characters. Passwords are not capped at 15 characters. Long passphrases of up to 64 to 128 characters are allowed, consistent with modern NIST guidance. This prototype does not collect passwords and has no sign-in form.'

export const ACCESS_POLICY_ENFORCEMENT =
  'Hosting visibility — Private, Team, or Public — is controlled on the Publish card. Private is the default on that card until the owner chooses otherwise. This app does not add a login, password, 2FA, or card form of its own. MFA, such as TOTP, passkeys, or hardware security keys, remains documented for a future production backend and is not enforced here. GantryVane is an independent prototype. It is not affiliated with Tesla or any other company, and it is not a government or military product. It uses no official logos or seals, includes no street address, and does not claim affiliation or endorsement.'

export function policyReply(): string {
  return [
    'Compliance & Governance Policy (owner-stated, not a government notice)',
    '',
    NOT_GOVERNMENT_NOTE,
    '',
    OWNER_POLICY_SHORT,
    '',
    US_LAW_COMPLIANCE_RULE,
    '',
    LAWFUL_ACCESS_POLICY,
    '',
    'In this version, the assistant only applies that rule as a local product policy: it declines requests that ask it to act for a foreign agency or a non-authorized entity, and it declines requests that ask for help breaking U.S. law. It does not contact any agency or military system.',
    '',
    DEFENSIVE_ONLY_NOTE,
    '',
    TRANSPARENCY_NOTE,
    '',
    ACCESS_POLICY_LABEL,
    ACCESS_POLICY_BODY,
    '',
    PASSWORD_POLICY_LABEL,
    PASSWORD_POLICY_BODY,
    '',
    'Open Settings or the footer link for the full policy page.',
  ].join('\n')
}
