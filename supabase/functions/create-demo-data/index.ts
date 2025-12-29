import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const classIds = [
  '11111111-1111-1111-1111-111111111111', // ז1
  '22222222-2222-2222-2222-222222222222', // ז2
  '33333333-3333-3333-3333-333333333333', // ח1
  '44444444-4444-4444-4444-444444444444', // ח2
]

const demoTeachers = [
  { full_name: 'דר. רחל מזרחי', email: 'teacher1@demo.com' },
  { full_name: 'מר אלון בן-דוד', email: 'teacher2@demo.com' },
  { full_name: 'גב. שרה גולדשטיין', email: 'teacher3@demo.com' },
]

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const url = new URL(req.url)
    const action = url.searchParams.get('action') || 'teachers'

    console.log(`Starting demo creation, action: ${action}`)

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    const defaultPassword = 'Demo1234!'

    if (action === 'teachers') {
      // Create teachers
      const results: { email: string; success: boolean; error?: string }[] = []

      for (const teacher of demoTeachers) {
        console.log(`Creating teacher: ${teacher.email}`)

        try {
          const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email: teacher.email,
            password: defaultPassword,
            email_confirm: true,
            user_metadata: { full_name: teacher.full_name },
          })

          if (authError) {
            console.error(`Error creating teacher ${teacher.email}:`, authError)
            results.push({ email: teacher.email, success: false, error: authError.message })
            continue
          }

          if (!authData.user) {
            results.push({ email: teacher.email, success: false, error: 'No user returned' })
            continue
          }

          // Update profile to teacher role
          const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .update({ role: 'teacher', full_name: teacher.full_name })
            .eq('user_id', authData.user.id)

          if (profileError) {
            console.error(`Error updating profile:`, profileError)
          }

          // Update user_roles
          const { error: roleError } = await supabaseAdmin
            .from('user_roles')
            .update({ role: 'teacher' })
            .eq('user_id', authData.user.id)

          if (roleError) {
            console.error(`Error updating role:`, roleError)
          }

          // Assign to all classes
          for (const classId of classIds) {
            await supabaseAdmin.from('teacher_classes').insert({
              teacher_id: authData.user.id,
              class_id: classId,
            })
          }

          console.log(`Successfully created teacher: ${teacher.email}`)
          results.push({ email: teacher.email, success: true })

        } catch (error) {
          console.error(`Unexpected error for ${teacher.email}:`, error)
          results.push({ email: teacher.email, success: false, error: String(error) })
        }
      }

      return new Response(
        JSON.stringify({
          message: `Created ${results.filter(r => r.success).length} teachers`,
          password: defaultPassword,
          results,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else if (action === 'update-groups') {
      // Update student groups
      const { data: students, error: fetchError } = await supabaseAdmin
        .from('profiles')
        .select('id, class_id')
        .eq('role', 'student')
        .not('class_id', 'is', null)
        .order('class_id')

      if (fetchError) {
        throw fetchError
      }

      // Group students by class and assign group numbers
      const studentsByClass: Record<string, string[]> = {}
      for (const student of students || []) {
        if (!studentsByClass[student.class_id]) {
          studentsByClass[student.class_id] = []
        }
        studentsByClass[student.class_id].push(student.id)
      }

      let updated = 0
      for (const classId of Object.keys(studentsByClass)) {
        const classStudents = studentsByClass[classId]
        // Assign groups of 2-3 students
        let groupNum = 1
        for (let i = 0; i < classStudents.length; i++) {
          const { error } = await supabaseAdmin
            .from('profiles')
            .update({ group_number: groupNum })
            .eq('id', classStudents[i])

          if (!error) updated++
          
          // Move to next group every 2 students
          if ((i + 1) % 2 === 0) groupNum++
        }
      }

      return new Response(
        JSON.stringify({ message: `Updated ${updated} students with group numbers` }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action. Use ?action=teachers or ?action=update-groups' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    )

  } catch (error) {
    console.error('Error:', error)
    return new Response(
      JSON.stringify({ error: String(error) }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }
})
