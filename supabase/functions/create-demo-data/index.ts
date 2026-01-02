import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const classDefinitions = [
  { id: '11111111-1111-1111-1111-111111111111', name: 'ז1', school_year: '2024-2025' },
  { id: '22222222-2222-2222-2222-222222222222', name: 'ז2', school_year: '2024-2025' },
  { id: '33333333-3333-3333-3333-333333333333', name: 'ח1', school_year: '2024-2025' },
  { id: '44444444-4444-4444-4444-444444444444', name: 'ח2', school_year: '2024-2025' },
]

const demoTeachers = [
  { full_name: 'דר. רחל מזרחי', email: 'teacher.z1@demo.school', class_index: 0 },
  { full_name: 'מר אלון בן-דוד', email: 'teacher.z2@demo.school', class_index: 1 },
  { full_name: 'גב. שרה גולדשטיין', email: 'teacher.h1@demo.school', class_index: 2 },
  { full_name: 'מר דוד כהן', email: 'teacher.h2@demo.school', class_index: 3 },
]

const demoStudents = [
  // ז1 students - group 1
  { full_name: 'יוסי כהן', class_index: 0, group: 1 },
  { full_name: 'מיכל לוי', class_index: 0, group: 1 },
  { full_name: 'דני אברהם', class_index: 0, group: 1 },
  { full_name: 'רונית שמעון', class_index: 0, group: 1 },
  // ז2 students - group 1
  { full_name: 'אבי גולן', class_index: 1, group: 1 },
  { full_name: 'שירה דוד', class_index: 1, group: 1 },
  { full_name: 'נועה משה', class_index: 1, group: 1 },
  { full_name: 'עומר יצחק', class_index: 1, group: 1 },
  // ח1 students - group 1
  { full_name: 'איתי יעקב', class_index: 2, group: 1 },
  { full_name: 'מאיה רחל', class_index: 2, group: 1 },
  { full_name: 'תומר גבריאל', class_index: 2, group: 1 },
  { full_name: 'הילה שושן', class_index: 2, group: 1 },
  // ח2 students - group 1
  { full_name: 'אור בן-עמי', class_index: 3, group: 1 },
  { full_name: 'ליאור פרץ', class_index: 3, group: 1 },
  { full_name: 'עדי מלכה', class_index: 3, group: 1 },
  { full_name: 'רועי סבג', class_index: 3, group: 1 },
]

function generateEmail(name: string, index: number): string {
  return `student${index + 1}@demo.school`
}

function generatePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  let password = ''
  for (let i = 0; i < 8; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return password + '!'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const url = new URL(req.url)
    const action = url.searchParams.get('action') || 'all'

    console.log(`Starting demo creation, action: ${action}`)

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    const results: { type: string; name: string; email?: string; password?: string; success: boolean; error?: string }[] = []

    // Action: classes - Create classes
    if (action === 'classes' || action === 'all') {
      console.log('Creating classes...')
      
      for (const classDef of classDefinitions) {
        try {
          const { error } = await supabaseAdmin
            .from('classes')
            .upsert({
              id: classDef.id,
              name: classDef.name,
              school_year: classDef.school_year,
              is_active: true,
            }, { onConflict: 'id' })

          if (error) {
            console.error(`Error creating class ${classDef.name}:`, error)
            results.push({ type: 'class', name: classDef.name, success: false, error: error.message })
          } else {
            console.log(`Created class: ${classDef.name}`)
            results.push({ type: 'class', name: classDef.name, success: true })
          }
        } catch (error) {
          results.push({ type: 'class', name: classDef.name, success: false, error: String(error) })
        }
      }
    }

    // Action: teachers - Create teachers
    if (action === 'teachers' || action === 'all') {
      console.log('Creating teachers...')
      const teacherPassword = 'Teacher123!'

      for (const teacher of demoTeachers) {
        console.log(`Creating teacher: ${teacher.email}`)

        try {
          // Check if user already exists
          const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers()
          const existingUser = existingUsers?.users.find(u => u.email === teacher.email)

          if (existingUser) {
            console.log(`Teacher ${teacher.email} already exists, skipping`)
            results.push({ type: 'teacher', name: teacher.full_name, email: teacher.email, success: true, error: 'Already exists' })
            continue
          }

          const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email: teacher.email,
            password: teacherPassword,
            email_confirm: true,
            user_metadata: { full_name: teacher.full_name },
          })

          if (authError) {
            console.error(`Error creating teacher ${teacher.email}:`, authError)
            results.push({ type: 'teacher', name: teacher.full_name, email: teacher.email, success: false, error: authError.message })
            continue
          }

          if (!authData.user) {
            results.push({ type: 'teacher', name: teacher.full_name, email: teacher.email, success: false, error: 'No user returned' })
            continue
          }

          // Update profile to teacher role
          const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .update({ 
              role: 'teacher', 
              full_name: teacher.full_name,
              initial_password: teacherPassword,
            })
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

          // Assign teacher to their specific class only
          const classId = classDefinitions[teacher.class_index].id
          await supabaseAdmin.from('teacher_classes').upsert({
            teacher_id: authData.user.id,
            class_id: classId,
          }, { onConflict: 'teacher_id,class_id', ignoreDuplicates: true })

          console.log(`Successfully created teacher: ${teacher.email}`)
          results.push({ 
            type: 'teacher', 
            name: teacher.full_name, 
            email: teacher.email, 
            password: teacherPassword,
            success: true 
          })

        } catch (error) {
          console.error(`Unexpected error for ${teacher.email}:`, error)
          results.push({ type: 'teacher', name: teacher.full_name, email: teacher.email, success: false, error: String(error) })
        }
      }
    }

    // Action: students - Create students
    if (action === 'students' || action === 'all') {
      console.log('Creating students...')

      for (let i = 0; i < demoStudents.length; i++) {
        const student = demoStudents[i]
        const email = generateEmail(student.full_name, i)
        const password = generatePassword()
        const classId = classDefinitions[student.class_index].id

        console.log(`Creating student: ${email}`)

        try {
          // Check if user already exists
          const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers()
          const existingUser = existingUsers?.users.find(u => u.email === email)

          if (existingUser) {
            console.log(`Student ${email} already exists, skipping`)
            results.push({ type: 'student', name: student.full_name, email, success: true, error: 'Already exists' })
            continue
          }

          const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email: email,
            password: password,
            email_confirm: true,
            user_metadata: { full_name: student.full_name },
          })

          if (authError) {
            console.error(`Error creating student ${email}:`, authError)
            results.push({ type: 'student', name: student.full_name, email, success: false, error: authError.message })
            continue
          }

          if (!authData.user) {
            results.push({ type: 'student', name: student.full_name, email, success: false, error: 'No user returned' })
            continue
          }

          // Update profile with class and group
          const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .update({ 
              role: 'student', 
              full_name: student.full_name,
              class_id: classId,
              group_number: student.group,
              initial_password: password,
            })
            .eq('user_id', authData.user.id)

          if (profileError) {
            console.error(`Error updating profile:`, profileError)
          }

          console.log(`Successfully created student: ${email}`)
          results.push({ 
            type: 'student', 
            name: student.full_name, 
            email, 
            password,
            success: true 
          })

        } catch (error) {
          console.error(`Unexpected error for ${email}:`, error)
          results.push({ type: 'student', name: student.full_name, email, success: false, error: String(error) })
        }
      }
    }

    // Summary
    const classes = results.filter(r => r.type === 'class' && r.success).length
    const teachers = results.filter(r => r.type === 'teacher' && r.success).length
    const students = results.filter(r => r.type === 'student' && r.success).length

    return new Response(
      JSON.stringify({
        message: `Created ${classes} classes, ${teachers} teachers, ${students} students`,
        results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error:', error)
    return new Response(
      JSON.stringify({ error: String(error) }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }
})
