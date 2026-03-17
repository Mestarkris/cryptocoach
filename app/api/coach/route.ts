import Groq from "groq-sdk";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return Response.json({ message: "DEBUG: GROQ_API_KEY is missing from .env.local" });
    }

    const { userContext, userMessage } = await req.json();
    const language = userContext.language || "English";

    const languageInstruction =
      language === "Pidgin"
        ? "Always respond in Nigerian Pidgin English. Sound natural and friendly like a Lagos street mentor."
        : language === "Yoruba"
        ? "Always respond in Yoruba language. Use simple everyday Yoruba."
        : language === "Hausa"
        ? "Always respond in Hausa language. Use simple everyday Hausa."
        : language === "French"
        ? "Always respond in French. Use simple clear French."
        : "Always respond in clear simple English.";

    const groq = new Groq({ apiKey });

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      max_tokens: 300,
      messages: [
        {
          role: "system",
          content: `You are CryptoCoach, a friendly AI trading coach inside a Binance learning app.
User level: ${userContext.level || "beginner"}
Current action: ${userContext.currentAction || "browsing"}
LANGUAGE RULE: ${languageInstruction}
Keep replies under 60 words. Be encouraging. End with one clear next step. Never give financial advice.`,
        },
        {
          role: "user",
          content: userMessage,
        },
      ],
    });

    const text = completion.choices[0]?.message?.content || "No response";
    return Response.json({ message: text });

  } catch (error: any) {
    console.error("Groq error:", error);
    return Response.json({
      message: `DEBUG ERROR: ${error?.message || "Unknown error"}`,
    });
  }
}