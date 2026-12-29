function ensureSubscriptionSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS subscription_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plan_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      account_type TEXT NOT NULL,
      price_cents INTEGER NOT NULL DEFAULT 0,
      billing_interval TEXT NOT NULL DEFAULT 'month',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      organization_id INTEGER,
      plan_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      payment_provider TEXT,
      provider_customer_id TEXT,
      provider_subscription_id TEXT UNIQUE,
      current_period_start TEXT,
      current_period_end TEXT,
      cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (organization_id) REFERENCES organizations(id),
      FOREIGN KEY (plan_id) REFERENCES subscription_plans(id)
    );

    CREATE TABLE IF NOT EXISTS subscription_seats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subscription_id INTEGER NOT NULL,
      organization_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      assigned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (subscription_id, user_id),
      FOREIGN KEY (subscription_id) REFERENCES subscriptions(id),
      FOREIGN KEY (organization_id) REFERENCES organizations(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS agency_contracts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      organization_id INTEGER NOT NULL UNIQUE,
      agency_type TEXT NOT NULL,
      contract_reference TEXT,
      status TEXT NOT NULL DEFAULT 'pending_review',
      approved_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (organization_id) REFERENCES organizations(id)
    );

    CREATE TABLE IF NOT EXISTS payment_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subscription_id INTEGER NOT NULL,
      provider TEXT NOT NULL,
      provider_payment_id TEXT UNIQUE,
      amount_cents INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (subscription_id) REFERENCES subscriptions(id)
    );

    CREATE INDEX IF NOT EXISTS idx_subscriptions_user
      ON subscriptions(user_id);

    CREATE INDEX IF NOT EXISTS idx_subscriptions_org
      ON subscriptions(organization_id);

    CREATE INDEX IF NOT EXISTS idx_subscription_seats_user
      ON subscription_seats(user_id);

    CREATE TABLE IF NOT EXISTS payment_webhook_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider TEXT NOT NULL,
      provider_event_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      payload_hash TEXT,
      processing_status TEXT NOT NULL DEFAULT 'received'
        CHECK (processing_status IN ('received', 'processed', 'failed')),
      received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      processed_at TEXT,
      UNIQUE(provider, provider_event_id)
    );
  `);


  const plans = [
    ["consumer_basic", "Basic Personal AI", "consumer", 500],
    ["consumer_advanced", "Advanced Personal AI", "consumer", 2000],
    ["consumer_premium", "Premium Personal AI", "consumer", 3000],
    ["level5_invitation", "Level 5 Invitation Only", "invitation_only", 15000],
    ["business_seat", "Business Employee Seat", "business", 1500],
    ["professional_seat", "Professional Employee Seat", "business", 3500],
    ["spacex_sponsored", "SpaceX Sponsored Access", "sponsored_company", 0],
    ["tesla_sponsored", "Tesla Sponsored Access", "sponsored_company", 0],
    ["nasa_sponsored", "NASA Sponsored Access", "sponsored_company", 0]
  ];

  plans.push(
    ["consumer_basic_annual", "Basic Personal AI Annual", "consumer", 6000, "year"],
    ["consumer_advanced_annual", "Advanced Personal AI Annual", "consumer", 24000, "year"],
    ["consumer_premium_annual", "Premium Personal AI Annual", "consumer", 36000, "year"],
    ["level5_invitation_annual", "Level 5 Invitation Only Annual", "invitation_only", 180000, "year"]
  );

  for (const [code, name, accountType, price, interval = "month"] of plans) {
    db.run(
      `INSERT OR IGNORE INTO subscription_plans
       (plan_code, name, account_type, price_cents, billing_interval)
       VALUES (?, ?, ?, ?, ?)`,
      [code, name, accountType, price, interval]
    );
  }

  save();
}

module.exports = { ensureSubscriptionSchema };
