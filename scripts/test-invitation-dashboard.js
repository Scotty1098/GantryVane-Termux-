const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question("Enter founder password: ", async password => {
  rl.close();

  try {
    const login = await fetch("http://127.0.0.1:3000/api/auth/login", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        email: "scotttitus52@gmail.com",
        password
      })
    });

    const data = await login.json();

    console.log("Login HTTP status:", login.status);

    if (!data.token) {
      console.log("Login failed:", data.error || "Unknown error");
      return;
    }

    const response = await fetch(
      "http://127.0.0.1:3000/api/invitations",
      {
        headers: {
          Authorization: "Bearer " + data.token
        }
      }
    );

    const result = await response.json();

    console.log("Invitation dashboard HTTP status:", response.status);
    console.log("Dashboard authorized:", result.success === true);
    console.log("Invitation count:", result.invitations?.length ?? "Unavailable");
    console.log("Dashboard error:", result.error || "None");

  } catch (error) {
    console.log("Test error:", error.message);
  }
});
