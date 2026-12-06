import type { Bundle } from './workflow'

export const PORTFOLIO_PAGE_SIZE = 20
export const PORTFOLIO_MAX_RECORDS = 50

export type PortfolioCandidate = {
  record_id: string
  run_id: string
  date: string
  topic: string
  asset_id: string
  status: 'needs_review' | 'approved'
  content_hash: string
}

export type PortfolioSelection =
  { mode: 'period'; start: string; end: string } | { mode: 'records'; recordIds: string[] }

export type PortfolioPage = { total: number; records: PortfolioCandidate[] }

export type PortfolioSnapshot = {
  student: { id: string; display_name: string; grade: number }
  period_start: string
  period_end: string
  records: (PortfolioCandidate & { asset_sha256: string; payload: Bundle })[]
}
