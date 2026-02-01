import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase client with user's token to verify admin role
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Verify user is authenticated and get claims
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabaseUser.auth.getClaims(token);

    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = claimsData.claims.sub;

    // Create admin client to check role and perform deletions
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Verify user is admin
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role, is_active")
      .eq("user_id", userId)
      .single();

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ error: "User not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (profile.role !== "admin" || !profile.is_active) {
      return new Response(
        JSON.stringify({ error: "Permission denied - admin only" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const { classId, groupNumber } = await req.json();

    if (!classId || !groupNumber) {
      return new Response(
        JSON.stringify({ error: "Missing classId or groupNumber" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Resetting group answers for class ${classId}, group ${groupNumber}`);

    // Find all students in the group
    const { data: students, error: studentsError } = await supabaseAdmin
      .from("profiles")
      .select("user_id")
      .eq("class_id", classId)
      .eq("group_number", groupNumber);

    if (studentsError) {
      console.error("Error fetching students:", studentsError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch students" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!students || students.length === 0) {
      return new Response(
        JSON.stringify({ deletedCount: 0, message: "No students found in this group" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const studentIds = students.map((s) => s.user_id);
    console.log(`Found ${studentIds.length} students in group`);

    // Get all answer IDs for these students
    const { data: answers, error: answersError } = await supabaseAdmin
      .from("answers")
      .select("id")
      .in("student_id", studentIds);

    if (answersError) {
      console.error("Error fetching answers:", answersError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch answers" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!answers || answers.length === 0) {
      return new Response(
        JSON.stringify({ deletedCount: 0, message: "No answers found for this group" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const answerIds = answers.map((a) => a.id);
    console.log(`Found ${answerIds.length} answers to delete`);

    // Get files to delete from storage
    const { data: files, error: filesError } = await supabaseAdmin
      .from("answer_files")
      .select("file_url")
      .in("answer_id", answerIds);

    if (filesError) {
      console.error("Error fetching files:", filesError);
      // Continue anyway - we still want to delete answers
    }

    // Delete files from storage
    if (files && files.length > 0) {
      const filePaths = files.map((f) => f.file_url).filter(Boolean);
      console.log(`Deleting ${filePaths.length} files from storage`);

      if (filePaths.length > 0) {
        const { error: storageError } = await supabaseAdmin.storage
          .from("submissions")
          .remove(filePaths);

        if (storageError) {
          console.error("Error deleting storage files:", storageError);
          // Continue anyway
        }
      }
    }

    // Delete answer_files records
    const { error: deleteFilesError } = await supabaseAdmin
      .from("answer_files")
      .delete()
      .in("answer_id", answerIds);

    if (deleteFilesError) {
      console.error("Error deleting answer_files:", deleteFilesError);
      return new Response(
        JSON.stringify({ error: "Failed to delete answer files" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Delete answers
    const { error: deleteAnswersError } = await supabaseAdmin
      .from("answers")
      .delete()
      .in("student_id", studentIds);

    if (deleteAnswersError) {
      console.error("Error deleting answers:", deleteAnswersError);
      return new Response(
        JSON.stringify({ error: "Failed to delete answers" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Successfully deleted ${answerIds.length} answers for group ${groupNumber}`);

    return new Response(
      JSON.stringify({
        success: true,
        deletedCount: answerIds.length,
        studentsCount: studentIds.length,
        filesDeleted: files?.length || 0,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Unexpected error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
