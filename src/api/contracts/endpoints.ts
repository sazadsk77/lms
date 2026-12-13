/**
 * Authoritative endpoint constants derived strictly from docs/api/openapi.json (46 paths, 63 operations).
 * Preserves exact PHP filenames, query-string action names, and capitalization.
 */
export const API_ENDPOINTS = {
  auth: {
    login: '/api/auth/login.php',
    verifyToken: '/api/auth/verify_token.php',
    me: '/api/auth/me.php',
    studentLogin: '/api/auth/student_login.php',
    teacherLogin: '/api/auth/teacher_login.php',
    adminLogin: '/api/auth/admin_login.php',
    parentLogin: '/api/auth/parent_login.php',
    superadminLogin: '/api/auth/superadmin_login.php',
  },
  catalog: {
    getContentGroups: '/index.php?action=get_content_groups',
    getTree: '/index.php?action=get_tree',
    studentLogin: '/index.php?action=student_login',
    listAllFolders: '/index.php?action=list_all_folders',
    listClasses: '/index.php?action=list_classes',
    createFolderMeta: '/index.php?action=create_folder_meta',
    createFolder: '/index.php?action=create_folder',
    updateFolder: '/index.php?action=update_folder',
    moveFolder: '/index.php?action=move_folder',
    deleteFolder: '/index.php?action=folder',
    requestDeleteFolder: '/index.php?action=request_delete_folder',
    listDeleteRequests: '/index.php?action=list_delete_requests',
    approveDeleteFolder: '/index.php?action=approve_delete_folder',
    rejectDeleteFolder: '/index.php?action=reject_delete_folder',
  },
  videosAndAccess: {
    addVideo: '/index.php?action=add_video',
    updateVideo: '/index.php?action=update_video',
    moveVideo: '/index.php?action=move_video',
    deleteVideo: '/index.php?action=video',
    listStudents: '/index.php?action=list_students',
    listEnrollments: '/index.php?action=list_enrollments',
    grantStudentAccess: '/index.php?action=Student_access',
    folderAccess: '/folder_access.php',
    validateAccess: '/ac.php',
  },
  mcqs: {
    base: '/mcqs.php',
    deleteVideoMcqs: '/mcqs.php?action=delete_video_mcqs',
  },
  timetable: {
    base: '/timetable.php',
    availableTeachers: '/timetable.php?action=available_teachers',
    saveConfig: '/timetable.php?action=save_config',
  },
  schoolsAndClasses: {
    schoolOnboard: '/school_onboard.php',
    onboardClass: '/onboard_class.php',
    sections: '/sections.php',
  },
  users: {
    onboardStudent: '/onboard_student.php',
    onboardStudentAlias: '/Student_onbaording.php',
    onboardTeacher: '/onboard_teacher.php',
    parentApi: '/parent_api.php',
    studentManage: '/student_manage.php',
    promoteStudent: '/student_manage.php?action=promote',
    reassignStudent: '/student_manage.php?action=reassign',
  },
} as const;
