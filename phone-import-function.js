async function importPhoneContacts() {
  const message = document.getElementById("gantryContactStatus");
  const consent = document.getElementById("gantryContactSync");

  if (!message) return;

  if (!consent || !consent.checked) {
    message.textContent = "Please enable contact synchronization first.";
    return;
  }

  if (!window.isSecureContext) {
    message.textContent = "Contact selection requires a secure connection.";
    return;
  }

  if (!navigator.contacts ||
      typeof navigator.contacts.select !== "function") {
    message.textContent = "This Chrome version does not support contact selection. Native Android integration is needed.";
    return;
  }

  try {
    message.textContent = "Choose the contacts you want to share...";

    const selected = await navigator.contacts.select(
      ["name", "email", "tel"],
      { multiple: true }
    );

    if (!selected || !selected.length) {
      message.textContent = "No contacts selected.";
      return;
    }

    message.textContent = "Securely saving selected contacts...";

    const existing = await phoneApi("/api/phone/devices");
    const device = existing.devices.find(d => d.status === "active");

    if (!device) {
      message.textContent = "Connect this phone before importing.";
      return;
    }

    const result = await phoneApi("/api/phone/contacts", {
      method: "POST",
      body: JSON.stringify({
        deviceId: device.id,
        contacts: selected
      })
    });

    message.textContent =
      result.imported + " selected contacts securely imported.";

    await refreshPhoneDevices();
  } catch (error) {
    message.textContent = error.name === "AbortError"
      ? "Contact selection cancelled."
      : "Contact import failed: " + error.message;
  }
}
