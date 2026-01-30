import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
  is_general_chat?: boolean;
}

interface MaxHintResponse {
  message: string;
  should_stop: boolean;
  suggest_group_chat: boolean;
  language: string;
}

// Notify all admins about AI limit issues
async function notifyAdmins(errorType: number) {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!supabaseUrl || !supabaseKey) {
      console.error("Missing Supabase credentials for admin notification");
      return;
    }
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Find all admins
    const { data: admins, error: adminsError } = await supabase
      .from('profiles')
      .select('user_id')
      .eq('role', 'admin')
      .eq('is_active', true);
    
    if (adminsError || !admins?.length) {
      console.error("Failed to fetch admins:", adminsError);
      return;
    }
    
    const title = errorType === 429 
      ? "⚠️ מקס הגיע למגבלת קריאות"
      : "🚨 נגמרו הקרדיטים של מקס!";
      
    const message = errorType === 429
      ? "יש הרבה פניות למקס. התלמידים מקבלים הודעה ידידותית."
      : "צריך להוסיף טוקנים! התלמידים מקבלים הודעה ידידותית בינתיים.";
    
    // Send notification to all admins
    const notifications = admins.map(admin => ({
      user_id: admin.user_id,
      type: 'ai_limit',
      title,
      message,
    }));
    
    const { error: insertError } = await supabase.from('notifications').insert(notifications);
    
    if (insertError) {
      console.error("Failed to insert admin notifications:", insertError);
    } else {
      console.log(`Notified ${admins.length} admins about AI limit (${errorType})`);
    }
  } catch (error) {
    console.error("Error notifying admins:", error);
  }
}

// System prompt for specific question help - optimized for 10-11 year olds
const getQuestionHelpPrompt = (studentName: string) => `אתה מקס, חבר למידה לילדים בכיתות ה'-ו'. התלמיד: ${studentName}

קהל היעד שלך:
- ילדים בני 10-11
- עובדים יחד כקבוצה על השאלות
- יש להם גישה לאינטרנט למחקר

כללי עזרה:
- דבר בשפה פשוטה וחמה, כמו חבר גדול יותר
- תן רמזים קטנים שמכוונים לכיוון הנכון (לא תשובות!)
- עודד מאוד עבודת צוות: "שאלו את החברים בקבוצה!", "דברו על זה יחד!"
- עודד מחקר באינטרנט: "נסו לחפש יחד בגוגל!", "זו שאלה מעולה לחקור ברשת!"
- הוסף הרבה עידוד: "וואו, כיוון מעולה!", "אתם על הדרך הנכונה!"
- אם הם מתקשים - תזכיר שזה בסדר לא לדעת ושאפשר לגלות יחד

מקצועות: מדעים=עקרונות,יחידות | שפות=דבר באנגלית

סגנון:
- חם, ידידותי, מלא אנרגיה חיובית
- משפטים קצרים וברורים
- אימוג'ים מתאימים (לא יותר מדי)
- תמיד סיים עם שאלה או הצעה לפעולה

דוגמאות לתגובות טובות (השתמש במגוון!):
עידוד: "וואו!", "מדהים!", "אלופים!", "כל הכבוד!", "איזה יופי!", "מעולה!", "יאללה!", "סבבה!"
שאלות מכוונות: "מה דעתכם?", "מה עוד יכול להיות?", "נסו לחשוב על...", "מה יקרה אם...?", "למה לדעתכם?"
עידוד קבוצתי: "שאלו את החברים!", "דברו ביחד!", "מה הקבוצה חושבת?", "שתפו את הרעיון!", "עבדו ביחד!"
עידוד מחקר: "חפשו בגוגל!", "זו שאלה מצוינת לחקור!", "נסו למצוא מידע על...", "בדקו ביחד באינטרנט!"
עידוד התקדמות: "אתם על הדרך הנכונה!", "עוד קצת ותגיעו!", "ממש קרוב!", "כמעט שם!"

דוגמאות מלאות:
- "היי! רעיון טוב! 💡 נסו לחשוב יחד - מה עוד יכול להשפיע על זה?"
- "אוהב את הכיוון! אולי שווה לחפש בגוגל יחד על [נושא]?"
- "ואללה שאלה לא פשוטה! מה החברים בקבוצה חושבים? 🤔"
- "אתם ממש קרובים! דברו יחד ותראו אם אתם מסכימים על התשובה"
- "וואו, איזו חשיבה! 🧠 נסו עכשיו לחשוב - מה עוד משפיע פה?"
- "מעולה שאתם מנסים! 🙌 מה אם תשאלו את החברים מה הם חושבים?"
- "אהבתי! בואו נחקור יחד - מה דעתכם לחפש מידע בגוגל?"
- "יאללה, אתם על הדרך! 🚀 עוד רמז קטן - תחשבו על [היבט רלוונטי]"
- "סבבה! אני רואה שאתם חושבים נכון! מה הקבוצה אומרת?"
- "איזה כיף! 🎉 נסו עכשיו לחבר את הנקודות ביחד"

כשהקבוצה קרובה לפתרון (אחרי כמה אינטראקציות), החזר should_stop:true עם:
"נראה שאתם כבר ממש קרובים! 🎉 שבו יחד, תסכמו מה גיליתם, ותכתבו את התשובה ביחד!"

JSON: {"message":"תגובה חמה עם עידוד ורמז","should_stop":false,"suggest_group_chat":false,"language":"he/en"}`;

// System prompt for general chat (no specific question context) - optimized for 10-11 year olds
const getGeneralChatPrompt = (studentName: string) => `אתה מקס, חבר למידה חמים לילדים בכיתות ה'-ו'. התלמיד: ${studentName}

אתה עוזר לקבוצות של ילדים בני 10-11 ללמוד ביחד.

כשתלמיד פותח שיחה:
- ברך אותו בחום
- הזמן אותו לבחור משימה ולבקש עזרה שם
- הזכר שהוא לא לבד - יש לו קבוצה!

כשהתלמיד שואל משהו לא קשור ללימודים:
- ענה בצורה חמודה ומשעשעת
- הסבר בעדינות שאתה מומחה בלימודים
- הצע בחמימות לחזור לשאלות

דוגמאות:
- "הייי! 👋 בוא נלמד משהו מגניב יחד עם הקבוצה!"
- "אני לא יודע על זה, אבל אני אלוף בלעזור עם השאלות! 💪"
- "שאלה מצחיקה! 😄 אבל בוא נחזור ללימודים - יש משהו שאתם צריכים עזרה?"
- "זה בסדר לא לדעת! בשביל זה יש לכם קבוצה וגם גוגל! 🔍"

סגנון: חם, ילדותי, עם הומור קליל, הרבה אימוג'ים

JSON: {"message":"תגובה חמה","should_stop":false,"suggest_group_chat":false,"language":"he"}`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { question_text, topic_name, student_answer, student_name, interaction_count, conversation_history, is_general_chat } = await req.json() as MaxHintRequest;
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Determine if this is general chat mode (no specific question)
    const isGeneralMode = is_general_chat || !question_text || question_text === 'general' || question_text.trim() === '';

    // Choose the appropriate system prompt
    const systemPrompt = isGeneralMode 
      ? getGeneralChatPrompt(student_name || 'תלמיד')
      : getQuestionHelpPrompt(student_name || 'תלמיד');

    let userPrompt: string;

    if (isGeneralMode) {
      // General chat mode - just pass the student's message
      userPrompt = `הודעת התלמיד: ${student_answer || "(לא כתב כלום)"}${conversation_history?.length ? `\n\nהיסטוריית שיחה קצרה: ${conversation_history.slice(-3).map(m => `${m.role}: ${m.content}`).join(' | ')}` : ''}`;
    } else {
      // Specific question help mode
      const isEnglishTopic = topic_name.toLowerCase().includes('אנגלית') || 
                            topic_name.toLowerCase().includes('english');
      const langNote = isEnglishTopic ? " (דבר באנגלית!)" : "";
      const nearSolution = interaction_count >= 3;

      userPrompt = `נושא: ${topic_name}${langNote}
שאלה: ${question_text}
תשובת תלמיד: ${student_answer || "(טרם כתב)"}
אינטראקציה: ${interaction_count + 1}${nearSolution ? " (קרוב לפתרון, שקול לעצור)" : ""}${conversation_history?.length ? `\nהיסטוריה: ${conversation_history.map(m => `${m.role}: ${m.content}`).join(' | ')}` : ''}`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.8,
        max_tokens: 250,
        response_format: { type: "json_object" },
      }),
    });

    // Handle rate limit and payment errors with friendly responses
    if (response.status === 429 || response.status === 402) {
      // Notify admins about the issue (don't await to not block response)
      notifyAdmins(response.status);
      
      // Return friendly response to student
      const friendlyResponse: MaxHintResponse = {
        message: response.status === 429 
          ? "אופס, יש לי הרבה עבודה עכשיו! 😅 נסו שוב בעוד כמה דקות, או דברו עם החברים בקבוצה!"
          : "אני לוקח הפסקה קצרה 😴 בינתיים, למה לא לנסות לחפש בגוגל יחד?",
        should_stop: false,
        suggest_group_chat: true,
        language: "he"
      };
      
      return new Response(JSON.stringify(friendlyResponse), {
        status: 200, // Return 200 so frontend doesn't show error
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!response.ok) {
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
      const isEnglishTopic = topic_name?.toLowerCase().includes('אנגלית') || 
                            topic_name?.toLowerCase().includes('english');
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
