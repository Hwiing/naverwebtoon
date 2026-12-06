import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, Minus, UserRound } from 'lucide-react'
import type { Student } from '../lib/supabase'

export function StudentPicker({
  students,
  selected,
  onSelect,
  onDelete,
}: {
  students: Student[]
  selected: string
  onSelect?: (id: string) => void
  onDelete?: (student: Student) => void
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const options = useRef(new Map<number, HTMLButtonElement>())
  const removeButtons = useRef(new Map<number, HTMLButtonElement>())
  const typeahead = useRef({ text: '', time: 0 })
  const id = useId()
  const student = students.find((s) => s.id === selected)
  function expand() {
    setActive(
      Math.max(
        0,
        students.findIndex((s) => s.id === selected),
      ),
    )
    setOpen(true)
  }
  function choose(index: number, restore = true) {
    if (students[index]) onSelect?.(students[index].id)
    setOpen(false)
    if (restore) button.current?.focus({ preventScroll: true })
  }
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [])
  useEffect(() => {
    setOpen(false)
  }, [selected])
  useEffect(() => {
    setActive((index) => Math.max(0, Math.min(index, students.length - 1)))
  }, [students.length])
  useEffect(() => {
    if (open) options.current.get(active)?.scrollIntoView({ block: 'nearest' })
  }, [open, active])
  return (
    <div
      className="student-picker"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setOpen(false)
          button.current?.focus({ preventScroll: true })
        }
      }}
    >
      <button
        ref={button}
        type="button"
        role="combobox"
        className="student-chip"
        aria-label="현재 선택한 학생"
        aria-describedby={`${id}-value`}
        aria-haspopup="grid"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-option-${active}` : undefined}
        disabled={!students.length}
        onClick={() => (open ? setOpen(false) : expand())}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setOpen(false)
            event.preventDefault()
            return
          }
          if (event.key === 'Tab') {
            if (open && onDelete && !event.shiftKey) {
              event.preventDefault()
              removeButtons.current.get(active)?.focus()
              return
            }
            if (open) choose(active, false)
            return
          }
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            if (open) choose(active)
            else expand()
            return
          }
          const direction = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
          if (direction || event.key === 'Home' || event.key === 'End') {
            event.preventDefault()
            if (!open) {
              expand()
              if (event.key === 'End') setActive(students.length - 1)
              else if (event.key === 'Home') setActive(0)
            } else
              setActive((index) =>
                event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? students.length - 1
                    : (index + direction + students.length) % students.length,
              )
            return
          }
          if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            const now = Date.now()
            const text =
              (now - typeahead.current.time < 700 ? typeahead.current.text : '') +
              event.key.toLocaleLowerCase('ko')
            typeahead.current = { text, time: now }
            const index = students.findIndex((s) =>
              s.display_name.toLocaleLowerCase('ko').startsWith(text),
            )
            if (index >= 0) {
              event.preventDefault()
              setOpen(true)
              setActive(index)
            }
          }
        }}
      >
        <UserRound size={17} aria-hidden="true" />
        <span id={`${id}-value`}>
          {student ? `${student.display_name} · 초등 ${student.grade}학년` : '학생을 등록해주세요'}
        </span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <div
        id={`${id}-list`}
        role="grid"
        aria-label="학생 선택"
        className={`student-list ${open ? 'student-list--open' : ''}`}
        aria-hidden={!open}
        inert={!open}
      >
        {students.map((s, index) => (
          <div
            key={s.id}
            role="row"
            id={`${id}-option-${index}`}
            aria-selected={s.id === selected}
            className={`student-option ${index === active ? 'student-option--active' : ''}`}
          >
            <div role="gridcell" className="student-option-name">
              <button
                type="button"
                tabIndex={-1}
                ref={(node) => {
                  if (node) options.current.set(index, node)
                  else options.current.delete(index)
                }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(index)}
              >
                <span>
                  {s.display_name} · 초등 {s.grade}학년
                </span>
                {s.id === selected && <Check size={16} aria-hidden="true" />}
              </button>
            </div>
            {onDelete && (
              <div role="gridcell">
                <button
                  type="button"
                  className="student-remove"
                  tabIndex={open ? 0 : -1}
                  aria-label={`${s.display_name} 학생 삭제`}
                  title="학생 삭제"
                  ref={(node) => {
                    if (node) removeButtons.current.set(index, node)
                    else removeButtons.current.delete(index)
                  }}
                  onFocus={() => setActive(index)}
                  onKeyDown={(event) => {
                    const direction =
                      event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
                    if (direction) {
                      event.preventDefault()
                      const next = (index + direction + students.length) % students.length
                      setActive(next)
                      removeButtons.current.get(next)?.focus()
                    } else if (event.key === 'ArrowLeft') {
                      event.preventDefault()
                      button.current?.focus()
                    }
                  }}
                  onClick={() => {
                    setOpen(false)
                    onDelete(s)
                  }}
                >
                  <Minus size={18} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
