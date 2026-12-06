(() => {
  const messages = {
    en: {
      settings: 'Settings',
      appearance: 'Appearance',
      language: 'Language',
      light: 'Light',
      dark: 'Dark',
      english: 'English',
      thai: 'Thai',
      back: 'Back',
      openSettings: 'Open settings',
      scheduleControls: 'Schedule controls',
      taskStatus: 'Task status',
      inProgress: 'In progress',
      completed: 'Completed',
      addDeadline: 'Add deadline',
      searchPlaceholder: 'Search for a schedule',
      searchSchedules: 'Search schedules',
      showMonthlyCalendar: 'Show monthly calendar',
      showDeadlineList: 'Show deadline list',
      dueDateFilter: 'Due date filter',
      all: 'All',
      soon: '(≤ 3 days)',
      monthlyCalendar: 'Monthly deadline calendar',
      previousMonth: 'Previous month',
      nextMonth: 'Next month',
      deadlineStatus: 'Deadline status',
      taskOptions: 'Task options',
      newDeadline: 'New Deadline',
      editDeadline: 'Edit Deadline',
      edit: 'Edit',
      close: 'Close',
      taskName: 'TASK NAME',
      taskNamePlaceholder: 'e.g., Submit Business Report',
      subtitle: 'SUBTITLE',
      subtitlePlaceholder: 'Brief context or deliverable',
      dueDate: 'DUE DATE',
      dueTime: 'DUE TIME',
      category: 'CATEGORY',
      categoryPlaceholder: 'Work, Finance....',
      followUpDate: 'FOLLOW-UP DATE',
      cancel: 'Cancel',
      save: 'Save',
      deadlineActions: 'Deadline actions',
      markCompleted: 'Mark as Completed',
      delete: 'Delete',
      restoreDeadline: 'Restore Deadline',
      closeConfirmation: 'Close confirmation',
      noDeadlinesFound: 'No deadlines found.',
      noDeadlinesOnDate: 'No deadlines on this date.',
      deadline: 'deadline',
      deadlines: 'deadlines',
      thisMonth: 'this month',
      overdueBy: 'OVERDUE BY {days} DAYS',
      dueToday: 'DUE TODAY',
      today: 'TODAY',
      dayLeft: 'DAY LEFT',
      daysLeft: 'DAYS LEFT',
      due: 'Due',
      dueDateLabel: 'DUE DATE',
      dueTimeLabel: 'DUE TIME',
      categoryLabel: 'CATEGORY',
      followUpDateLabel: 'FOLLOW-UP DATE',
      deleteDeadlineQuestion: 'Delete deadline?',
      markCompletedQuestion: 'Mark as completed?',
      deletePrefix: 'Do you want to permanently delete ',
      markPrefix: 'Mark ',
      completedSuffix: ' as completed?',
      cannotUndo: 'This action cannot be undone.',
      canRestore: 'You can restore this deadline later.',
      confirm: 'Confirm',
      couldNotSave: 'Could not save changes',
      deadlineUpdated: 'Deadline updated',
      deadlineSaved: 'Deadline saved',
      deadlineDeleted: 'Deadline deleted',
      deadlineRestored: 'Deadline restored',
      deadlineMarkedCompleted: 'Deadline marked as completed',
      weekdayMon: 'MON',
      weekdayTue: 'TUE',
      weekdayWed: 'WED',
      weekdayThu: 'THU',
      weekdayFri: 'FRI',
      weekdaySat: 'SAT',
      weekdaySun: 'SUN'
    },
    th: {
      settings: 'ตั้งค่า',
      appearance: 'ลักษณะที่ปรากฏ',
      language: 'ภาษา',
      light: 'โหมดสว่าง',
      dark: 'โหมดมืด',
      english: 'อังกฤษ',
      thai: 'ไทย',
      back: 'ย้อนกลับ',
      openSettings: 'เปิดการตั้งค่า',
      scheduleControls: 'ตัวควบคุมกำหนดการ',
      taskStatus: 'สถานะงาน',
      inProgress: 'กำลังดำเนินการ',
      completed: 'เสร็จแล้ว',
      addDeadline: 'เพิ่มกำหนดการ',
      searchPlaceholder: 'ค้นหากำหนดการ',
      searchSchedules: 'ค้นหากำหนดการ',
      showMonthlyCalendar: 'แสดงปฏิทินรายเดือน',
      showDeadlineList: 'แสดงรายการกำหนดการ',
      dueDateFilter: 'ตัวกรองวันครบกำหนด',
      all: 'ทั้งหมด',
      soon: '(ภายใน 3 วัน)',
      monthlyCalendar: 'ปฏิทินกำหนดการรายเดือน',
      previousMonth: 'เดือนก่อนหน้า',
      nextMonth: 'เดือนถัดไป',
      deadlineStatus: 'สถานะกำหนดการ',
      taskOptions: 'ตัวเลือกงาน',
      newDeadline: 'กำหนดการใหม่',
      editDeadline: 'แก้ไขกำหนดการ',
      edit: 'แก้ไข',
      close: 'ปิด',
      taskName: 'ชื่องาน',
      taskNamePlaceholder: 'เช่น ส่งรายงานธุรกิจ',
      subtitle: 'รายละเอียดเพิ่มเติม',
      subtitlePlaceholder: 'บริบทหรือสิ่งที่ต้องส่งโดยย่อ',
      dueDate: 'วันครบกำหนด',
      dueTime: 'เวลาครบกำหนด',
      category: 'หมวดหมู่',
      categoryPlaceholder: 'งาน, การเงิน...',
      followUpDate: 'วันติดตามผล',
      cancel: 'ยกเลิก',
      save: 'บันทึก',
      deadlineActions: 'การดำเนินการกับกำหนดการ',
      markCompleted: 'ทำเครื่องหมายว่าเสร็จแล้ว',
      delete: 'ลบ',
      restoreDeadline: 'กู้คืนกำหนดการ',
      closeConfirmation: 'ปิดหน้าต่างยืนยัน',
      noDeadlinesFound: 'ไม่พบกำหนดการ',
      noDeadlinesOnDate: 'ไม่มีงานที่ครบกำหนดวันนี้',
      deadline: 'รายการ',
      deadlines: 'รายการ',
      thisMonth: 'เดือนนี้',
      overdueBy: 'เกินกำหนด {days} วัน',
      dueToday: 'ครบกำหนดวันนี้',
      today: 'วันนี้',
      dayLeft: 'เหลือ 1 วัน',
      daysLeft: 'วันก่อนครบกำหนด',
      due: 'ครบกำหนด',
      dueDateLabel: 'วันครบกำหนด',
      dueTimeLabel: 'เวลาครบกำหนด',
      categoryLabel: 'หมวดหมู่',
      followUpDateLabel: 'วันติดตามผล',
      deleteDeadlineQuestion: 'ลบกำหนดการนี้หรือไม่?',
      markCompletedQuestion: 'ทำเครื่องหมายว่าเสร็จแล้วหรือไม่?',
      deletePrefix: 'ต้องการลบกำหนดการ ',
      markPrefix: 'ทำเครื่องหมาย ',
      completedSuffix: ' ว่าเสร็จแล้วหรือไม่?',
      cannotUndo: 'การดำเนินการนี้ไม่สามารถย้อนกลับได้',
      canRestore: 'คุณสามารถกู้คืนกำหนดการนี้ได้ภายหลัง',
      confirm: 'ยืนยัน',
      couldNotSave: 'บันทึกการเปลี่ยนแปลงไม่สำเร็จ',
      deadlineUpdated: 'อัปเดตกำหนดการแล้ว',
      deadlineSaved: 'บันทึกกำหนดการแล้ว',
      deadlineDeleted: 'ลบกำหนดการแล้ว',
      deadlineRestored: 'กู้คืนกำหนดการแล้ว',
      deadlineMarkedCompleted: 'ทำเครื่องหมายว่าเสร็จแล้ว',
      weekdayMon: 'จ.',
      weekdayTue: 'อ.',
      weekdayWed: 'พ.',
      weekdayThu: 'พฤ.',
      weekdayFri: 'ศ.',
      weekdaySat: 'ส.',
      weekdaySun: 'อา.'
    }
  };

  const getLanguage = () => localStorage.getItem('deadline-language') === 'th' ? 'th' : 'en';
  const translate = (key, values = {}) => {
    const language = getLanguage();
    let message = messages[language][key] || messages.en[key] || key;
    Object.keys(values).forEach(name => {
      message = message.replace('{' + name + '}', values[name]);
    });
    return message;
  };

  const applyTranslations = () => {
    const language = getLanguage();
    document.documentElement.lang = language;
    document.querySelectorAll('[data-i18n]').forEach(element => {
      element.textContent = translate(element.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
      element.setAttribute('placeholder', translate(element.dataset.i18nPlaceholder));
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach(element => {
      element.setAttribute('aria-label', translate(element.dataset.i18nAriaLabel));
    });
    document.title = language === 'th'
      ? document.body.dataset.titleTh || 'Deadline'
      : document.body.dataset.titleEn || 'Deadline';
  };

  window.deadlineTranslate = translate;
  window.deadlineLanguage = getLanguage;
  window.setDeadlineLanguage = language => {
    if (language !== 'en' && language !== 'th') {
      throw new RangeError('Unsupported language: ' + language);
    }
    localStorage.setItem('deadline-language', language);
    applyTranslations();
  };

  applyTranslations();
})();
