import { UserRoundPlus } from 'lucide-react'
import type { Student } from '../lib/supabase'
import { Button } from './ui'
import { BrandMark } from './BrandMark'
import { StudentPicker } from './StudentPicker'

export function Header({
  signedIn = false,
  onSignOut,
  onSignIn,
  signInBusy = false,
  signInDisabled = false,
  loginHref = '/?login=google',
  students = [],
  selected = '',
  onSelect,
  onAddStudent,
  onDeleteStudent,
}: {
  loginHref?: string
  signedIn?: boolean
  onSignOut?: () => void
  onSignIn?: () => void
  signInBusy?: boolean
  signInDisabled?: boolean
  students?: Student[]
  selected?: string
  onSelect?: (id: string) => void
  onAddStudent?: () => void
  onDeleteStudent?: (student: Student) => void
}) {
  return (
    <header className="site-header">
      <div className="main-navigation">
        <a className="brand" href="./index.html" aria-label="논희 처음으로">
          <BrandMark decorative size={40} />
          <span className="brand-name">논희</span>
        </a>
        {signedIn ? (
          <div className="header-actions">
            <StudentPicker
              students={students}
              selected={selected}
              onSelect={onSelect}
              onDelete={onDeleteStudent}
            />
            <Button className="header-add-student" variant="secondary" onClick={onAddStudent}>
              <UserRoundPlus size={17} aria-hidden="true" /> 학생 등록
            </Button>
            <Button variant="text" onClick={onSignOut}>
              로그아웃
            </Button>
          </div>
        ) : onSignIn ? (
          <Button
            className="header-login"
            variant="text"
            loading={signInBusy}
            disabled={signInDisabled}
            onClick={onSignIn}
          >
            로그인
          </Button>
        ) : (
          <a className="header-login" href={loginHref}>
            로그인
          </a>
        )}
      </div>
    </header>
  )
}
