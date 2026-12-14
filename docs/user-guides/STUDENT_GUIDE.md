# Student User Guide — LMS v3

- **Portal URL**: `/student/dashboard` (via unified `/login` using Admission ID or registered mobile number)
- **Available Capabilities**:
  - **Dashboard**: View your welcome summary, Admission ID, school, class/section, and quick links to My Learning, Timetable, and Profile.
  - **My Learning (`/student/learning`)**: Browse your assigned class folders and explicitly enrolled courses, filter loaded content, and switch Grid/List views.
  - **Folder & Lesson Playback (`/student/learning/folders/:folderId`, `/student/learning/videos/:videoId`)**: Access is validated per folder (`ac.php`); only **Published** lessons are shown. Play validated YouTube (`youtube-nocookie.com`) or compatible HTTPS videos.
  - **Practice Quiz**: Launch a 5-question randomized non-repeating quiz on any authorized published video. Answers and practice feedback are temporary in-memory only and are **not** stored as official grades on the server.
  - **Timetable (`/student/timetable`) & Profile (`/student/profile`)**: View your read-only weekly/daily class schedule and authenticated profile details.
- **Limitations**: Profile editing, password changes, video downloads, and persistent quiz/watch progress are not supported by the current API. Page refresh requires reauthentication because JWTs are stored in memory only.
