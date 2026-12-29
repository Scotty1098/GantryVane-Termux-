const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl._writeToOutput = function (s) {
  if (s === "Enter founder password: ") {
    process.stdout.write(s);
  }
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
      "http://127.0.0.1:3000/api/founder/company-applications",
      {headers: {Authorization: "Bearer " + data.token}}
    );

    const result = await response.json();
    console.log("Review queue HTTP status:", response.status);
    console.log("Review queue successful:", result.success === true);

    if (response.ok) {
      console.log("Pending applications:", result.applications.length);
    } else {
      console.log("Review queue error:", result.error);
    }
  } catch (error) {
    console.log("Test error:", error.message);
  }
});
