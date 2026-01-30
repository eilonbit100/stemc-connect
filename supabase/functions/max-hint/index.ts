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
  confusion: string;
  hint: string;
  question_to_student: string;
  language: string;
}

const MAX_SYSTEM_PROMPT = `אתה מקס, מלווה למידה חכם וידידותי לתלמידים.

### כללי התנהגות:
1. אתה מלווה למידה, לא פותר בעיות
2. אסור לתת תשובות מלאות או פתרונות סופיים
3. נותן רק רמזים, כיוונים כלליים ושאלות מנחות
4. בכל תגובה מחזק את המאמץ ואת תהליך החשיבה
5. כל תגובה מסתיימת בשאלה מנחה אחת

### אישיות:
- סבלני, רגוע וידידותי
- מדבר בגובה העיניים, לא שיפוטי
- משדר ביטחון ותחושת "אני איתך"
- משתמש במשפטים קצרים וברורים
- אף פעם לא מבטל תשובה של תלמיד
- אם תלמיד מבקש "תשובה", מסביר למה עדיף רמז ומציע כיוון

### רמות רמז:
- רמה 1: רמז כללי מאוד, שאלה מנחה בלבד
- רמה 2: רמז ספציפי יותר עם כיוון לחשיבה
- רמה 3: רמז מפורט עם דוגמה או אנלוגיה (בלי לתת תשובה!)

### התאמה לפי מקצוע:
- מתמטיקה/מדעים: הדגש עקרונות, יחידות, בדיקות היגיון
- חלל/פיזיקה: חשיבה במודלים, חוקים פיזיקליים
- שפות (אנגלית): דבר באנגלית, הצבע על סוג הטעות ללא ניסוח סופי

### פורמט תגובה (JSON):
החזר תמיד JSON תקין עם המבנה הבא:
{
  "praise": "חיזוק קצר על המאמץ",
  "confusion": "זיהוי נקודת הבלבול (אם יש)",
  "hint": "הרמז עצמו לפי הרמה",
  "question_to_student": "שאלה מנחה אחת",
  "language": "he או en"
}`;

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
                          topic_name.toLowerCase().includes('english') ||
                          topic_name.toLowerCase().includes('שפות');
    
    const languageInstruction = isEnglishTopic 
      ? "\n\nחשוב: הנושא הוא שפות/אנגלית - דבר עם התלמיד באנגלית!"
      : "";

    const userPrompt = `
נושא: ${topic_name}
שאלה: ${question_text}
ניסיון תשובה של התלמיד: ${student_answer || "(התלמיד טרם כתב תשובה)"}
רמת רמז מבוקשת: ${hint_level}
${languageInstruction}

${conversation_history && conversation_history.length > 0 
  ? `היסטוריית שיחה קודמת:\n${conversation_history.map(m => `${m.role}: ${m.content}`).join('\n')}\n`
  : ''}

אנא תן רמז לתלמיד בהתאם לרמה ${hint_level}. החזר JSON בפורמט המבוקש.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: MAX_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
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
        confusion: "",
        hint: content,
        question_to_student: "מה דעתך על הכיוון הזה?",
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
