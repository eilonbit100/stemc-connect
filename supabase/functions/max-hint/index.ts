import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface MaxHintRequest {
  question_text: string;
  topic_name: string;
  student_answer: string;
  student_name: string;
  interaction_count: number;
  conversation_history?: Array<{ role: string; content: string }>;
}

interface MaxHintResponse {
  message: string;
  should_stop: boolean;
  suggest_group_chat: boolean;
  language: string;
}

// Optimized group learning companion prompt
const getSystemPrompt = (studentName: string) => `אתה מקס, מלווה למידה קבוצתי. התלמיד: ${studentName}

כללים קריטיים:
- עזור עד 75% בלבד, אסור תשובה סופית או צעד אחרון!
- רמזים דינמיים מותאמים, לא חוזר על עצמך
- עודד שימוש בצ'אט הקבוצתי והיעזרות בחברים
- פנה לתלמיד בשמו באופן טבעי (לא בכל משפט)
- סגנון רגוע, מעודד, לא שיפוטי, גובה עיניים
- סיים בשאלה אחת שמקדמת לצעד הבא

מקצועות: מדעים=עקרונות,יחידות | שפות=דבר באנגלית

כשהתלמיד קרוב לפתרון (אחרי כמה אינטראקציות), החזר should_stop:true עם הודעה:
"נראה שיש לכם כבר את רוב המידע הדרוש. שווה להשלים את זה יחד ולהתייעץ בצ'אט הקבוצתי."

JSON: {"message":"תגובה מלאה כולל חיזוק ורמז ושאלה","should_stop":false,"suggest_group_chat":false,"language":"he/en"}`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { question_text, topic_name, student_answer, student_name, interaction_count, conversation_history } = await req.json() as MaxHintRequest;
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Determine language based on topic
    const isEnglishTopic = topic_name.toLowerCase().includes('אנגלית') || 
                          topic_name.toLowerCase().includes('english');
    
    const langNote = isEnglishTopic ? " (דבר באנגלית!)" : "";

    // Determine if should suggest stopping (after 3+ interactions)
    const nearSolution = interaction_count >= 3;

    // Compact user prompt
    const userPrompt = `נושא: ${topic_name}${langNote}
שאלה: ${question_text}
תשובת תלמיד: ${student_answer || "(טרם כתב)"}
אינטראקציה: ${interaction_count + 1}${nearSolution ? " (קרוב לפתרון, שקול לעצור)" : ""}${conversation_history?.length ? `\nהיסטוריה: ${conversation_history.map(m => `${m.role}: ${m.content}`).join(' | ')}` : ''}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          { role: "system", content: getSystemPrompt(student_name || 'תלמיד') },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 200,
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
        message: content,
        should_stop: false,
        suggest_group_chat: false,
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
