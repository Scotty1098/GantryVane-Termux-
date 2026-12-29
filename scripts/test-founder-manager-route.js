const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl._writeToOutput = function (s) {
  if (s === "Enter founder password: ") process.stdout.write(s);
};

rl.question("Enter founder password: ", async (password) => {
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

    if (!data.success || !data.token) {
      console.log("Founder login failed.");
      return;
    }

    const response = await fetch(
      "http://127.0.0.1:3000/api/founder/organizations/manager",
      {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + data.token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({})
      }
    );

    const result = await response.json();
    console.log("Manager route HTTP status:", response.status);
    console.log("Expected validation status 400:", response.status === 400);
    console.log("Validation message:", result.error || "None");
  } catch (error) {
    console.log("Test error:", error.message);
  }
});
