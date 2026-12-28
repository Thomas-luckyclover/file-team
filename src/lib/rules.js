// Task difficulty and the points an approved task is worth.
// Points count only once the lead (or the admin) approves a task as done.
export const DIFFICULTY = [
  { id: 'easy', label: 'Dễ', short: 'D', points: 1 },
  { id: 'medium', label: 'Vừa', short: 'V', points: 2 },
  { id: 'complex', label: 'Khó', short: 'K', points: 4 },
  { id: 'very_complex', label: 'Rất khó', short: 'RK', points: 8 },
]
export const DIFF = Object.fromEntries(DIFFICULTY.map((d) => [d.id, d]))
export const pointsOf = (t) => DIFF[t.difficulty]?.points ?? 0
export const isApproved = (t) => t.status === 'done'

// what a person may do with a task; the database enforces the same rules
export function taskRights(t, me, manage) {
  const mine = !!t && t.assignee === me
  return {
    edit: manage,                         // title, assignee, difficulty, due date, priority
    progress: manage || mine,             // status up to review, description
    approve: manage,                      // move to done, send back
    remove: manage,
  }
}
