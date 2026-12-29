const Stripe = require("stripe");

function registerPaymentRoutes(app, options) {
  const { db, save, queryOne, authenticate } = options;

  function getStripe() {
    if (!process.env.STRIPE_SECRET_KEY) return null;
    return new Stripe(process.env.STRIPE_SECRET_KEY);
  }

  function isoDate(seconds) {
    return seconds ? new Date(seconds * 1000).toISOString() : null;
  }

  function subscriptionStatus(status) {
    const statuses = {
      active: "active",
      trialing: "active",
      past_due: "past_due",
      unpaid: "past_due",
      canceled: "cancelled",
      incomplete: "pending",
      incomplete_expired: "cancelled",
      paused: "suspended"
    };
    return statuses[status] || "pending";
  }

  app.post(
    "/api/payments/stripe/checkout",
    authenticate,
    async (req, res) => {
      let localSubscriptionId = null;

      try {
        const stripe = getStripe();

        if (!stripe) {
          return res.status(503).json({
            success: false,
            error: "Stripe test credentials are not configured"
          });
        }

        if (req.user.role !== "citizen") {
          return res.status(403).json({
            success: false,
            error: "Consumer checkout is only available to Personal AI consumer accounts"
          });
        }

        const planCode =
          typeof req.body.planCode === "string"
            ? req.body.planCode.trim()
            : "";

        const allowedPlans = [
          "consumer_basic",
          "consumer_advanced",
          "consumer_premium",
          "consumer_basic_annual",
          "consumer_advanced_annual",
          "consumer_premium_annual"
        ];

        if (!allowedPlans.includes(planCode)) {
          return res.status(400).json({
            success: false,
            error: "Select a valid public Personal AI subscription"
          });
        }

        const plan = queryOne(
          `SELECT id, plan_code, name, account_type,
                  price_cents, billing_interval
           FROM subscription_plans
           WHERE plan_code = ? AND status = 'active'`,
          [planCode]
        );

        if (!plan || plan.account_type !== "consumer" ||
            plan.price_cents <= 0) {
          return res.status(400).json({
            success: false,
            error: "Subscription plan is unavailable"
          });
        }

        const existing = queryOne(
          `SELECT id FROM subscriptions
           WHERE user_id = ?
             AND status IN ('active', 'past_due', 'pending')
           LIMIT 1`,
          [req.user.id]
        );

        if (existing) {
          return res.status(409).json({
            success: false,
            error: "An existing subscription is already active or awaiting payment"
          });
        }

        db.run(
          `INSERT INTO subscriptions
           (user_id, plan_id, status, payment_provider)
           VALUES (?, ?, 'pending', 'stripe')`,
          [req.user.id, plan.id]
        );

        localSubscriptionId =
          queryOne("SELECT last_insert_rowid() AS id").id;

        save();

        const baseUrl =
          (process.env.PUBLIC_BASE_URL ||
            "https://gantrypersonalai.com").replace(/\/+$/, "");

        const metadata = {
          userId: String(req.user.id),
          planCode: plan.plan_code,
          localSubscriptionId: String(localSubscriptionId)
        };

        const session = await stripe.checkout.sessions.create({
          mode: "subscription",
          customer_email: req.user.email,
          client_reference_id: String(req.user.id),
          line_items: [{
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: plan.price_cents,
              recurring: {
                interval: plan.billing_interval
              },
              product_data: {
                name: plan.name
              }
            }
          }],
          metadata,
          subscription_data: { metadata },
          success_url:
            `${baseUrl}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${baseUrl}/billing/cancel`
        });

        res.status(200).json({
          success: true,
          checkoutUrl: session.url,
          checkoutSessionId: session.id
        });
      } catch (error) {
        if (localSubscriptionId !== null) {
          db.run(
            "DELETE FROM subscriptions WHERE id = ? AND status = 'pending'",
            [localSubscriptionId]
          );
          save();
        }

        console.error("Stripe checkout error:", error.message);

        res.status(500).json({
          success: false,
          error: "Unable to create secure checkout session"
        });
      }
    }
  );

  app.post(
    "/api/payments/stripe/webhook",
    async (req, res) => {
      const stripe = getStripe();
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
      const signature = req.headers["stripe-signature"];

      if (!stripe || !webhookSecret || !req.rawBody || !signature) {
        return res.status(503).json({
          success: false,
          error: "Stripe webhook verification is not configured"
        });
      }

      let event;

      try {
        event = stripe.webhooks.constructEvent(
          req.rawBody,
          signature,
          webhookSecret
        );
      } catch (error) {
        return res.status(400).json({
          success: false,
          error: "Invalid Stripe webhook signature"
        });
      }

      try {
        const prior = queryOne(
          `SELECT processing_status
           FROM payment_webhook_events
           WHERE provider = 'stripe' AND provider_event_id = ?`,
          [event.id]
        );

        if (prior && prior.processing_status === "processed") {
          return res.json({ received: true, duplicate: true });
        }

        db.run(
          `INSERT OR IGNORE INTO payment_webhook_events
           (provider, provider_event_id, event_type)
           VALUES ('stripe', ?, ?)`,
          [event.id, event.type]
        );
        save();

        const object = event.data.object;

        if (event.type === "checkout.session.completed") {
          const localId = Number(
            object.metadata && object.metadata.localSubscriptionId
          );

          if (Number.isSafeInteger(localId) && localId > 0) {
            db.run(
              `UPDATE subscriptions
               SET provider_subscription_id = ?,
                   provider_customer_id = ?,
                   payment_provider = 'stripe'
               WHERE id = ?`,
              [
                typeof object.subscription === "string"
                  ? object.subscription : null,
                typeof object.customer === "string"
                  ? object.customer : null,
                localId
              ]
            );
          }
        }

        if (event.type.startsWith("customer.subscription.")) {
          const sub = object;
          const localId = Number(
            sub.metadata && sub.metadata.localSubscriptionId
          );

          if (Number.isSafeInteger(localId) && localId > 0) {
            db.run(
              `UPDATE subscriptions
               SET status = ?,
                   provider_subscription_id = ?,
                   provider_customer_id = ?,
                   current_period_start = ?,
                   current_period_end = ?,
                   cancel_at_period_end = ?
               WHERE id = ?`,
              [
                subscriptionStatus(sub.status),
                sub.id,
                typeof sub.customer === "string" ? sub.customer : null,
                isoDate(sub.current_period_start),
                isoDate(sub.current_period_end),
                sub.cancel_at_period_end ? 1 : 0,
                localId
              ]
            );
          }
        }

        if (
          event.type === "invoice.paid" ||
          event.type === "invoice.payment_failed"
        ) {
          const invoice = object;
          const stripeSubscriptionId =
            invoice.subscription ||
            (invoice.parent &&
             invoice.parent.subscription_details &&
             invoice.parent.subscription_details.subscription);

          const local = stripeSubscriptionId
            ? queryOne(
                `SELECT id FROM subscriptions
                 WHERE provider_subscription_id = ?`,
                [stripeSubscriptionId]
              )
            : null;

          if (local && invoice.id) {
            db.run(
              `INSERT OR IGNORE INTO payment_records
               (subscription_id, provider, provider_payment_id,
                amount_cents, currency, status)
               VALUES (?, 'stripe', ?, ?, ?, ?)`,
              [
                local.id,
                invoice.id,
                event.type === "invoice.paid"
                  ? (invoice.amount_paid || 0)
                  : (invoice.amount_due || 0),
                (invoice.currency || "usd").toUpperCase(),
                event.type === "invoice.paid" ? "succeeded" : "failed"
              ]
            );
          }
        }

        db.run(
          `UPDATE payment_webhook_events
           SET processing_status = 'processed',
               processed_at = CURRENT_TIMESTAMP
           WHERE provider = 'stripe' AND provider_event_id = ?`,
          [event.id]
        );

        save();
        return res.json({ received: true });
      } catch (error) {
        db.run(
          `UPDATE payment_webhook_events
           SET processing_status = 'failed'
           WHERE provider = 'stripe' AND provider_event_id = ?`,
          [event.id]
        );
        save();

        console.error("Stripe webhook processing error:", error.message);

        return res.status(500).json({
          success: false,
          error: "Webhook processing failed"
        });
      }
    }
  );
}

module.exports = { registerPaymentRoutes };
