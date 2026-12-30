function registerPaymentRoutes(app) {
  const freeResponse = (req, res) => {
    res.status(410).json({
      success: false,
      error: "GANTRY Personal AI is free. There are no subscriptions, checkout pages, or in-app purchases."
    });
  };

  app.post("/api/payments/stripe/checkout", freeResponse);
  app.post("/api/payments/stripe/webhook", freeResponse);
  app.get("/api/payments/plans", (req, res) => {
    res.json({
      success: true,
      free: true,
      plans: [{
        planCode: "free",
        name: "GANTRY Personal AI Free",
        priceCents: 0,
        billingInterval: "none"
      }]
    });
  });
}

module.exports = { registerPaymentRoutes };
