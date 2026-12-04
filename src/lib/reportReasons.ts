/** Shared by the report dialog, the admin page and the worker. */
export const REPORT_REASONS = {
  not_owner: 'Dự án không phải của người này',
  not_web3: 'Dự án không phải web3',
  not_vietnamese: 'Người này không phải Việt Nam và đến với chapter Việt Nam để farm điểm',
  more_projects: 'Người này còn project nữa',
} as const

export type ReportReason = keyof typeof REPORT_REASONS
