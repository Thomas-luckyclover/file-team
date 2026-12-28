# User Stories — Mạch Việc

Mạch Việc is a shared file space for small teams (student groups, clubs, freelance squads). Files live in **projects**; each project is split into **groups** shown as vertical columns, like a Kanban board.

This document lists the product backlog as user stories with acceptance criteria. Acceptance criteria are written in Given / When / Then form so they can be turned into test cases directly.

## Roles

| Role | Who | Can do |
|---|---|---|
| **Visitor** | Not signed in | Sign up, sign in |
| **Member** | Signed-in user listed in a project | See only their projects; create and move tasks, take tasks for themselves; upload, update, move, rename, delete files that are not locked |
| **Project lead** | Member with role `lead` in that project | Everything a member can in that project, plus add and remove members, assign tasks to anyone, rename the project, lock and unlock groups and files, edit locked items |
| **Admin** | The one email in the `admins` table | Everything, in every project: create, lock and delete projects, pick leads |

Priority uses MoSCoW: **M** = Must, **S** = Should, **C** = Could.

## Epic 1 — Account

### US-01 Sign up and sign in (M)
**As a** team member, **I want to** create an account with my email and a password **so that** my uploads and changes carry my name.

- Given I am a visitor, when I sign up with a valid email and a password of at least 6 characters, then my account is created and I land on the board.
- Given an email that already has an account, when I try to sign up, then I see "Email này đã có tài khoản" and am asked to sign in instead.
- Given a wrong password, when I sign in, then I see "Sai email hoặc mật khẩu" and stay on the sign-in form.
- Given I am signed in, when I press Sign out, then I return to the sign-in screen.

### US-02 See my role and set my name (S)
**As a** user, **I want to** see my role and the name others see **so that** I know what I am allowed to do.

- Given I sign in for the first time, then I am asked for a display name that shows on my tasks and files.
- Given I am signed in, then the sidebar shows my name and, for the admin, the Admin label; actions my role lacks are hidden or disabled with a reason.
- Given an email is entered in any letter case, then it is still recognised (emails are compared in lower case).

## Epic 2 — Projects

### US-03 Create a project (M)
**As the** admin, **I want to** create a project with a name and a short code **so that** each piece of work has its own space and tasks get readable numbers like WEB-12.

- Given I press + and enter a name, then the project is created with three starter groups and the members dialog opens.
- Given I leave the code empty, then one is made from the name's initials.
- Given I am not the admin, then I do not see the + button and the database refuses the insert.

### US-04 Rename, lock and delete a project (M)
- A lead or the admin can rename the project and change its code.
- Only the admin can lock or delete a project; deleting asks for the project's exact name and removes all files, versions and tasks.

### US-05 Members and leads (M)
**As a** lead, **I want to** add teammates by Gmail **so that** only the right people see the project.

- Given I am a lead or the admin, when I add an email, then that person sees the project as soon as they sign in with that email.
- Only the admin can make someone a lead or remove a lead.
- When a member is removed, their unfinished tasks become unassigned.
- A member who is in no project sees their email and a note to send it to the admin or a lead.

## Epic 3 — Groups (columns)

### US-06 Organise files into named groups (M)
**As a** member, **I want to** create groups with a name and a colour **so that** files are sorted the way my team thinks about them.

- Given a project that is not locked, when I add a group with a name and pick a colour, then a new column appears at the right end.
- When I rename a group or change its colour, then the column updates for everyone.
- When I choose "Chuyển sang trái / phải", then the column swaps place with its neighbour.
- Given a group with files, when I delete it, then I am warned how many files will be deleted and must confirm.

## Epic 4 — Files

### US-07 Upload files (M)
**As a** member, **I want to** upload files into a group by button or by dragging them from my computer **so that** sharing is one step.

- Given a group that is not locked, when I drop several files on its column, then each file is uploaded and appears as a card with type icon, size, version and uploader.
- Given a file larger than 50 MB, then it is skipped with a message naming it.
- Given a file with the same name already exists in that group, then I can choose to skip it, add it as a separate file, or upload it as the next version.

### US-08 Add an optional note to a file (M)
**As a** member, **I want to** write a short note on a file **so that** teammates know what changed or what is missing.

- Given I open a file, when I type a note and press "Lưu ghi chú", then the note shows on the card (first two lines) and in the file panel.
- Given I clear the note and save, then the card shows no note.

### US-09 Update a file and keep its history (M)
**As a** member, **I want to** upload a new version of a file **so that** everyone gets the latest copy without losing older ones.

- Given a file that is not locked, when I press "Up bản mới" and choose a file, then the version number goes up by one and the card shows the new version.
- The version history lists every version with number, size, time and uploader, newest first.
- When I download an older version, then the file name carries the version, for example `report (v2).docx`.
- When I restore an older version, then it is copied as a new version on top; no version is ever overwritten.

### US-10 Move, rename and delete files (M)
**As a** member, **I want to** drag a card to another column, rename it or delete it **so that** the board reflects reality.

- Given a file and a target group that are both not locked, when I drag the card onto the column, then the file moves there.
- I can also move a file from the "Nằm trong nhóm" list in the file panel.
- When I delete a file, then all of its versions are deleted after I confirm.

### US-11 Find files quickly (S)
**As a** member, **I want to** search by file name or note **so that** I do not scroll through every column.

- When I type in the search box, then only matching cards stay visible in each column, and empty columns say "Không có file khớp".

## Epic 5 — Download

### US-12 Download one file (M)
- When I press "Tải bản mới nhất", then the latest version downloads with its original name.

### US-13 Download a whole project as a zip (M)
**As a** member, **I want to** download the entire project as one zip **so that** I can hand everything in or keep a backup.

- When I press "Tải cả dự án", then a zip downloads containing the latest version of every file, with one folder per group.
- Files with the same name inside one folder are renamed with a number instead of overwriting each other.
- If some files fail to download, then the zip still downloads and I am told how many were skipped.

### US-14 Download one group as a zip (M)
- When I press the download icon on a column, then a zip with that group's files downloads, named `<project> - <group>.zip`.

## Epic 6 — Locking

### US-15 Lock files and groups (M)
**As a** lead, **I want to** lock items **so that** final or submitted work cannot be changed by accident.

- Leads and the admin can lock or unlock a file or a group; only the admin can lock a whole project.
- Given an item is locked, then members can still view and download it, but cannot rename, update, move, add into or delete it; the column shows why and the database refuses the change.
- A locked group or project locks every file inside it.

## Epic 7 — Tasks

### US-16 Kanban board (M)
**As a** member, **I want to** see the project's tasks in four columns, Cần làm, Đang làm, Chờ duyệt and Xong, **so that** everyone knows what is moving.

- Each card shows its number (CODE-n), priority, due date and assignee.
- I can drag a card to another column or add a task at the bottom of a column.
- A task that is not done and past its due date has a red edge and "Trễ n ngày"; due today or tomorrow is amber.
- Filters: all, mine, overdue, unassigned, or one person.

### US-17 Assign work (M)
- A lead or the admin can assign a task to anyone in the project; a member can only take a task for themselves.
- Only people in the project (or the admin) can be assignees; the database checks this.
- A task can be deleted by a lead, the admin or the person who created it.

## Epic 8 — Real-time and quality

### US-18 See teammates' changes live (S)
- Given two people have the same project open, when one uploads, moves or locks a file, then the other's board refreshes within a second or two.

### US-19 Use it on a phone (S)
- On a narrow screen, the project list becomes a slide-in menu, columns snap and scroll sideways, dialogs open as bottom sheets, and the app can be installed to the home screen.

### US-20 Try it without a backend (C)
- Given the app is built without Supabase settings, then it opens in demo mode with sample data kept in the browser and a role switcher (Admin, Trưởng dự án, Thành viên).

## Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-01 | Every permission rule is enforced in the database with Row Level Security, not only in the UI. |
| NFR-02 | Only the Supabase anon key is ever placed in the frontend; the service_role key is never used. |
| NFR-03 | Stored files are in a private bucket and are reachable only by users who can see their project. |
| NFR-04 | Maximum file size is 50 MB (Supabase free tier limit). |
| NFR-05 | Text meets WCAG AA contrast; all actions work by keyboard; motion respects `prefers-reduced-motion`. |
| NFR-06 | The interface is in Vietnamese; the code and documentation are in English. |
