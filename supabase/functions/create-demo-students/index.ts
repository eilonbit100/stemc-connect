import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const demoStudents = [
  { full_name: 'יוסי כהן', email: 'student1@demo.com', class_index: 0 },
  { full_name: 'מיכל לוי', email: 'student2@demo.com', class_index: 0 },
  { full_name: 'דני אברהם', email: 'student3@demo.com', class_index: 0 },
  { full_name: 'רונית שמעון', email: 'student4@demo.com', class_index: 1 },
  { full_name: 'אבי גולן', email: 'student5@demo.com', class_index: 1 },
  { full_name: 'שירה דוד', email: 'student6@demo.com', class_index: 1 },
  { full_name: 'עומר יצחק', email: 'student7@demo.com', class_index: 2 },
  { full_name: 'נועה משה', email: 'student8@demo.com', class_index: 2 },
  { full_name: 'איתי יעקב', email: 'student9@demo.com', class_index: 3 },
  { full_name: 'מאיה רחל', email: 'student10@demo.com', class_index: 3 },
]

const classIds = [
  '11111111-1111-1111-1111-111111111111', // ז1
  '22222222-2222-2222-2222-222222222222', // ז2
  '33333333-3333-3333-3333-333333333333', // ח1
  '44444444-4444-4444-4444-444444444444', // ח2
]

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    console.log('Starting demo students creation...')

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    const results: { email: string; success: boolean; error?: string }[] = []
    const defaultPassword = 'Demo1234!'

    for (const student of demoStudents) {
      console.log(`Creating student: ${student.email}`)

      try {
        // Create auth user
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: student.email,
          password: defaultPassword,
          email_confirm: true,
          user_metadata: {
            full_name: student.full_name,
          },
        })

        if (authError) {
          console.error(`Error creating auth user ${student.email}:`, authError)
          results.push({ email: student.email, success: false, error: authError.message })
          continue
        }

        if (!authData.user) {
          results.push({ email: student.email, success: false, error: 'No user returned' })
          continue
        }

        console.log(`Auth user created for ${student.email}, updating profile...`)

        // Update profile with class_id
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .update({ 
            class_id: classIds[student.class_index],
            full_name: student.full_name 
          })
          .eq('user_id', authData.user.id)

        if (profileError) {
          console.error(`Error updating profile for ${student.email}:`, profileError)
          results.push({ email: student.email, success: false, error: profileError.message })
          continue
        }

        console.log(`Successfully created student: ${student.email}`)
        results.push({ email: student.email, success: true })

      } catch (error) {
        console.error(`Unexpected error for ${student.email}:`, error)
        results.push({ email: student.email, success: false, error: String(error) })
      }
    }

    const successful = results.filter(r => r.success).length
    const failed = results.filter(r => !r.success).length

    console.log(`Completed: ${successful} successful, ${failed} failed`)

    return new Response(
      JSON.stringify({
        message: `Created ${successful} students, ${failed} failed`,
        password: defaultPassword,
        results,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('Error in create-demo-students:', error)
    return new Response(
      JSON.stringify({ error: String(error) }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})
