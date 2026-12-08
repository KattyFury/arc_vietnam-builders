/** Shared by the report dialog, the admin page and the worker. */
export const REPORT_REASONS = {
  not_owner: 'Dự án không phải của người này',
  not_web3: 'Dự án không phải web3',
  more_projects: 'Người này còn dự án khác',
  wrong_info: 'Website nhầm thông tin',
} as const

export type ReportReason = keyof typeof REPORT_REASONS
