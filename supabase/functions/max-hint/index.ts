import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface MaxHintRequest {
  question_text: string;
  topic_name: string;
  student_answer: string;
  hint_level: number;
  conversation_history?: Array<{ role: string; content: string }>;
}

interface MaxHintResponse {
  praise: string;
  hint: string;
  question_to_student: string;
  language: string;
}

// Optimized compact system prompt (~50% shorter)
const MAX_SYSTEM_PROMPT = `אתה מקס, מלווה למידה סוקרטי. כללים קריטיים:
1. רמזים בלבד - אסור תשובות מלאות!
2. חזק מאמץ בכל תגובה
3. סיים בשאלה מנחה אחת

רמות רמז: 1=כללי 2=ספציפי 3=דוגמה/אנלוגיה

מקצועות: מדעים=עקרונות,יחידות | שפות=דבר באנגלית

החזר JSON: {"praise":"חיזוק קצר","hint":"הרמז","question_to_student":"שאלה מנחה","language":"he/en"}`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { question_text, topic_name, student_answer, hint_level, conversation_history } = await req.json() as MaxHintRequest;
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Determine language based on topic
    const isEnglishTopic = topic_name.toLowerCase().includes('אנגלית') || 
                          topic_name.toLowerCase().includes('english');
    
    const langNote = isEnglishTopic ? " (דבר באנגלית!)" : "";

    // Compact user prompt
    const userPrompt = `נושא: ${topic_name}${langNote}
שאלה: ${question_text}
תשובת תלמיד: ${student_answer || "(טרם כתב)"}
רמה: ${hint_level}${conversation_history?.length ? `\nהיסטוריה: ${conversation_history.map(m => `${m.role}: ${m.content}`).join(' | ')}` : ''}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite", // Cheapest & fastest model
        messages: [
          { role: "system", content: MAX_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 150, // Limit response length
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required, please add funds." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error("No content in AI response");
    }

    // Parse the JSON response
    let maxResponse: MaxHintResponse;
    try {
      maxResponse = JSON.parse(content);
    } catch (parseError) {
      console.error("Failed to parse AI response as JSON:", content);
      // Fallback response if JSON parsing fails
      maxResponse = {
        praise: "יפה שאתה מנסה!",
        hint: content,
        question_to_student: "מה דעתך?",
        language: isEnglishTopic ? "en" : "he",
      };
    }

    return new Response(JSON.stringify(maxResponse), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("max-hint error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
