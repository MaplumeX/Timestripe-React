import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSettings, GoalCompletionFilter } from '../../contexts/SettingsContext'
import { TONE_COLORS, ToneId } from '../../utils/colors'
import { FilterIcon } from '../icons'

export const GoalFilterFab: React.FC = () => {
  const { goalFilters, setGoalFilters } = useSettings()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // 点击外部关闭
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const selectedSummary = useMemo(() => {
    const comp = goalFilters.completion === 'all'
      ? '全部'
      : goalFilters.completion === 'completed'
        ? '已完成'
        : '未完成'
    const colorCount = goalFilters.colors.length
    if (colorCount === 0) return `${comp} · 颜色不限`
    return `${comp} · 颜色${colorCount}项`
  }, [goalFilters])

  const toggleColor = (value: string) => {
    setGoalFilters(prev => {
      const exists = prev.colors.includes(value)
      const colors = exists ? prev.colors.filter(c => c !== value) : [...prev.colors, value]
      return { ...prev, colors }
    })
  }

  const setCompletion = (value: GoalCompletionFilter) => {
    setGoalFilters(prev => ({ ...prev, completion: value }))
  }

  // tone 选项
  const toneOptions = TONE_COLORS.map(c => c.id)


  return (
    <div className="c-goal-filter__container" ref={menuRef}>
      <button className="c-goal-filter__fab" onClick={() => setOpen(v => !v)} aria-label="打开筛选" title="筛选">
        <FilterIcon size={20} />
      </button>
      {open && (
        <div className="filter-menu-dropdown c-goal-filter__dropdown">
          {/* 完成状态 - 圆形图标行 */}
          <div className="c-goal-filter__row">
            <button
              type="button"
              className={`c-goal-filter__swatch ${goalFilters.completion === 'all' ? 'is-selected' : ''}`}
              onClick={() => setCompletion('all')}
              style={{ backgroundColor: 'var(--bg-secondary)' }}
              aria-label="全部"
            >
              ∑
            </button>
            <button
              type="button"
              className={`c-goal-filter__swatch ${goalFilters.completion === 'completed' ? 'is-selected' : ''}`}
              onClick={() => setCompletion('completed')}
              style={{ backgroundColor: '#22c55e', color: '#fff' }}
              aria-label="已完成"
            >
              ✓
            </button>
            <button
              type="button"
              className={`c-goal-filter__swatch ${goalFilters.completion === 'pending' ? 'is-selected' : ''}`}
              onClick={() => setCompletion('pending')}
              style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}
              aria-label="未完成"
            >
              •
            </button>
          </div>
          {/* 颜色 - 圆形图标行 */}
          <div className="c-goal-filter__row">
            {/* 未设置 */}
            <button
              type="button"
              className={`c-goal-filter__swatch c-goal-filter__swatch--none ${goalFilters.colors.includes('none') ? 'is-selected' : ''}`}
              onClick={() => toggleColor('none')}
              aria-label="未设置"
            />
            {/* tone 颜色 */}
            {toneOptions.map((tone) => {
              const swatchBg: Record<ToneId, string> = {
                yellow: '#ecce32',
                blue: '#278dea',
                red: '#df496d',
                green: '#92ce14',
                orange: '#f2713a',
                purple: '#6f47a3'
              }
              const swatchFg: Record<ToneId, string> = {
                yellow: '#000000',
                green: '#000000',
                orange: '#000000',
                blue: '#ffffff',
                red: '#ffffff',
                purple: '#ffffff'
              }
              const selected = goalFilters.colors.includes(tone)
              return (
                <button
                  key={tone}
                  type="button"
                  className={`c-goal-filter__swatch ${selected ? 'is-selected' : ''}`}
                  onClick={() => toggleColor(tone)}
                  aria-label={tone}
                  style={{ backgroundColor: swatchBg[tone], color: swatchFg[tone] }}
                >
                  {selected ? '✓' : ''}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
