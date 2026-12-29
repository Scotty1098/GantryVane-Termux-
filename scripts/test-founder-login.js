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
    console.log("\nLogin HTTP status:", login.status);
    console.log("Login successful:", data.success === true);

    if (!data.token) {
      console.log("Login message:", data.error || data.message);
      return;
    }

    const response = await fetch(
      "http://127.0.0.1:3000/api/access-card/me",
      {headers: {Authorization: "Bearer " + data.token}}
    );

    const profile = await response.json();
    console.log("Profile HTTP status:", response.status);
    console.log("Personal AI:", profile.personalAI?.ai_name || "Not found");
    console.log("Access level:", profile.card?.access_level ?? "Not found");
    console.log("Card status:", profile.card?.status || "Not found");

    const aiResponse = await fetch(
      "http://127.0.0.1:3000/api/personal-ai/me",
      {headers: {Authorization: "Bearer " + data.token}}
    );

    const aiProfile = await aiResponse.json();
    console.log("Personal AI endpoint HTTP status:", aiResponse.status);
    console.log("Personal AI endpoint successful:", aiResponse.ok);
    console.log("Personal AI response:", JSON.stringify(aiProfile, null, 2));

    const memoryText = "Temporary GantryVane memory test. This memory should be deleted after verification.";

    const memoryCreateResponse = await fetch(
      "http://127.0.0.1:3000/api/personal-ai/memories",
      {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + data.token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          category: "test",
          content: memoryText
        })
      }
    );

    const memoryCreated = await memoryCreateResponse.json();
    console.log("Memory save HTTP status:", memoryCreateResponse.status);
    console.log("Memory save successful:", memoryCreated.success === true);

    if (memoryCreated.memory?.id) {
      const memoryId = memoryCreated.memory.id;

      const memoryReadResponse = await fetch(
        "http://127.0.0.1:3000/api/personal-ai/memories",
        { headers: { "Authorization": "Bearer " + data.token } }
      );

      const memoryList = await memoryReadResponse.json();
      const found = memoryList.memories?.some(
        m => m.id === memoryId && m.content === memoryText
      );

      console.log("Memory retrieval HTTP status:", memoryReadResponse.status);
      console.log("Temporary memory found:", found);


      const recallConversationResponse = await fetch(
        "http://127.0.0.1:3000/api/personal-ai/conversations",
        {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + data.token,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({title: "Sol-A6B1 Memory Recall Test"})
        }
      );

      const recallConversation = await recallConversationResponse.json();

      if (recallConversation.success && recallConversation.conversation) {
        const recallResponse = await fetch(
          `http://127.0.0.1:3000/api/personal-ai/conversations/${recallConversation.conversation.id}/messages`,
          {
            method: "POST",
            headers: {
              "Authorization": "Bearer " + data.token,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              message: "What exact phrase did I ask you to remember? Look at your saved memories. Reply with the phrase."
            })
          }
        );

        const recallData = await recallResponse.json();
        console.log("Memory recall HTTP status:", recallResponse.status);
        console.log("Sol-A6B1 memory recall:", recallData.message || recallData.error || JSON.stringify(recallData));
      } else {
        console.log("Memory recall conversation could not be created.");
      }

      const memoryDeleteResponse = await fetch(
        `http://127.0.0.1:3000/api/personal-ai/memories/${memoryId}`,
        {
          method: "DELETE",
          headers: { "Authorization": "Bearer " + data.token }
        }
      );

      const memoryDeleted = await memoryDeleteResponse.json();
      console.log("Memory cleanup HTTP status:", memoryDeleteResponse.status);
      console.log("Temporary memory deleted:", memoryDeleted.success === true);
    }

    const conversationResponse = await fetch(
      "http://127.0.0.1:3000/api/personal-ai/conversations",
      {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + data.token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({title: "Sol-A6B1 First Conversation"})
      }
    );

    const conversation = await conversationResponse.json();
    console.log("Conversation creation:", conversationResponse.status);

    if (conversation.success && conversation.conversation) {
      const id = conversation.conversation.id;

      const messageResponse = await fetch(
        `http://127.0.0.1:3000/api/personal-ai/conversations/${id}/messages`,
        {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + data.token,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            message: "Hello Sol-A6B1. Introduce yourself as my GantryVane Personal AI and explain how you can help me build the GantryVane AI World."
          })
        }
      );

      const message = await messageResponse.json();
      console.log("AI conversation HTTP status:", messageResponse.status);
      console.log("Sol-A6B1 response:", JSON.stringify(message, null, 2));
    }


  } catch (error) {
    console.log("Test error:", error.message);
  }
});
