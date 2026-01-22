import { useMemo } from 'react';
import { SubmissionView } from './useTeacherSubmissions';
import { StudentWithGroup } from './useTeacherGroupStats';

export interface QuestionStat {
  id: string;
  title: string;
  topicName: string;
  taskGroupName: string;
  avgGrade: number;
  count: number;
}

export interface ClassStat {
  id: string;
  name: string;
  avgGrade: number;
  totalSubmissions: number;
  approvedCount: number;
  studentsCount: number;
}

export interface GroupStat {
  classId: string;
  className: string;
  groupNumber: number;
  avgGrade: number;
  totalSubmissions: number;
  approvedCount: number;
  studentsCount: number;
}

export interface TeacherClass {
  id: string;
  name: string;
  students_count?: number;
}

export function useTeacherReportsData(
  submissions: SubmissionView[] | undefined,
  classes: TeacherClass[] | undefined,
  studentsWithGroups?: StudentWithGroup[]
) {
  return useMemo(() => {
    if (!submissions || submissions.length === 0) {
      return {
        topQuestions: [],
        lowQuestions: [],
        classStats: [],
        groupStats: [],
        topClass: null,
        topGroup: null,
      };
    }

    // Build student -> group mapping
    const studentGroupMap = new Map<string, { classId: string; groupNumber: number }>();
    studentsWithGroups?.forEach(s => {
      if (s.class_id && s.group_number) {
        studentGroupMap.set(s.user_id, {
          classId: s.class_id,
          groupNumber: s.group_number,
        });
      }
    });

    // Build class name map
    const classNameMap = new Map<string, string>();
    classes?.forEach(c => classNameMap.set(c.id, c.name));

    // Calculate question stats
    const questionMap = new Map<string, {
      id: string;
      title: string;
      topicName: string;
      taskGroupName: string;
      grades: number[];
    }>();

    submissions.forEach(s => {
      if (s.grade !== null && s.question_id) {
        if (!questionMap.has(s.question_id)) {
          questionMap.set(s.question_id, {
            id: s.question_id,
            title: s.question_summary || 'שאלה',
            topicName: s.topic_name || 'לא ידוע',
            taskGroupName: s.task_group_name || 'לא ידוע',
            grades: [],
          });
        }
        questionMap.get(s.question_id)!.grades.push(s.grade);
      }
    });

    const questionStats: QuestionStat[] = Array.from(questionMap.values())
      .filter(q => q.grades.length >= 1)
      .map(q => ({
        id: q.id,
        title: q.title,
        topicName: q.topicName,
        taskGroupName: q.taskGroupName,
        avgGrade: Math.round(q.grades.reduce((a, b) => a + b, 0) / q.grades.length),
        count: q.grades.length,
      }));

    const topQuestions = [...questionStats]
      .sort((a, b) => b.avgGrade - a.avgGrade)
      .slice(0, 5);

    const lowQuestions = questionStats
      .filter(q => q.avgGrade < 70)
      .sort((a, b) => a.avgGrade - b.avgGrade)
      .slice(0, 5);

    // Calculate class stats
    const classMap = new Map<string, {
      id: string;
      name: string;
      grades: number[];
      total: number;
      approved: number;
    }>();

    classes?.forEach(cls => {
      classMap.set(cls.id, {
        id: cls.id,
        name: cls.name,
        grades: [],
        total: 0,
        approved: 0,
      });
    });

    submissions.forEach(s => {
      if (s.class_id && classMap.has(s.class_id)) {
        const cls = classMap.get(s.class_id)!;
        cls.total++;
        if (s.status === 'approved') {
          cls.approved++;
        }
        if (s.grade !== null) {
          cls.grades.push(s.grade);
        }
      }
    });

    const classStats: ClassStat[] = Array.from(classMap.values())
      .filter(c => c.total > 0)
      .map(c => ({
        id: c.id,
        name: c.name,
        avgGrade: c.grades.length > 0 
          ? Math.round(c.grades.reduce((a, b) => a + b, 0) / c.grades.length)
          : 0,
        totalSubmissions: c.total,
        approvedCount: c.approved,
        studentsCount: classes?.find(cls => cls.id === c.id)?.students_count || 0,
      }))
      .sort((a, b) => b.avgGrade - a.avgGrade);

    // Calculate actual group stats based on student group numbers
    const groupMap = new Map<string, {
      classId: string;
      className: string;
      groupNumber: number;
      grades: number[];
      total: number;
      approved: number;
      studentIds: Set<string>;
    }>();

    // Initialize groups from students data
    studentsWithGroups?.forEach(student => {
      if (student.class_id && student.group_number) {
        const key = `${student.class_id}-${student.group_number}`;
        if (!groupMap.has(key)) {
          groupMap.set(key, {
            classId: student.class_id,
            className: classNameMap.get(student.class_id) || 'לא ידוע',
            groupNumber: student.group_number,
            grades: [],
            total: 0,
            approved: 0,
            studentIds: new Set(),
          });
        }
        groupMap.get(key)!.studentIds.add(student.user_id);
      }
    });

    // Add submission stats to groups
    submissions.forEach(s => {
      const studentGroup = studentGroupMap.get(s.student_id);
      if (studentGroup) {
        const key = `${studentGroup.classId}-${studentGroup.groupNumber}`;
        const group = groupMap.get(key);
        if (group) {
          group.total++;
          if (s.status === 'approved') {
            group.approved++;
          }
          if (s.grade !== null) {
            group.grades.push(s.grade);
          }
        }
      }
    });

    const groupStats: GroupStat[] = Array.from(groupMap.values())
      .filter(g => g.total > 0 || g.studentIds.size > 0)
      .map(g => ({
        classId: g.classId,
        className: g.className,
        groupNumber: g.groupNumber,
        avgGrade: g.grades.length > 0 
          ? Math.round(g.grades.reduce((a, b) => a + b, 0) / g.grades.length)
          : 0,
        totalSubmissions: g.total,
        approvedCount: g.approved,
        studentsCount: g.studentIds.size,
      }))
      .sort((a, b) => b.avgGrade - a.avgGrade);

    // Find top class and top group
    const topClass = classStats.length > 0 ? classStats[0] : null;
    const topGroup = groupStats.length > 0 && groupStats[0].avgGrade > 0 ? groupStats[0] : null;

    return {
      topQuestions,
      lowQuestions,
      classStats,
      groupStats,
      topClass,
      topGroup,
    };
  }, [submissions, classes, studentsWithGroups]);
}

export function getMedalEmoji(position: number): string {
  switch (position) {
    case 1: return '🥇';
    case 2: return '🥈';
    case 3: return '🥉';
    default: return `${position}`;
  }
}

export function getGradeColor(grade: number): string {
  if (grade >= 90) return 'text-green-600';
  if (grade >= 70) return 'text-blue-600';
  if (grade >= 55) return 'text-yellow-600';
  return 'text-red-600';
}

export function getGradeBgColor(grade: number): string {
  if (grade >= 90) return 'bg-green-500/10';
  if (grade >= 70) return 'bg-blue-500/10';
  if (grade >= 55) return 'bg-yellow-500/10';
  return 'bg-red-500/10';
}
