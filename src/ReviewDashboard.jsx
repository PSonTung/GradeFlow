import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCheck,
  ChevronDown,
  FileUp,
  Keyboard,
  RotateCcw,
  TriangleAlert,
  X,
} from 'lucide-react'
import { createReviewItems, normalizeAssessment } from './data/assessment'

const STORAGE_KEY = 'gradeflow-review-demo-v1'
const LEGACY_DEMO_ID = 'demo-midterm'
const emptyAssessment = {
  id: 'no-assessment',
  title: 'Chưa có bài kiểm tra',
  className: '—',
  questionCount: 0,
  items: [],
}

const getScoreStatus = (finalScore, aiScore) => {
  if (finalScore > aiScore) return 'increased'
  if (finalScore < aiScore) return 'decreased'
  return 'unchanged'
}

const scoreStatusLabel = (status) => ({
  unchanged: 'Giữ điểm AI',
  increased: 'Tăng điểm',
  decreased: 'Giảm điểm',
}[status] || 'Chưa duyệt')

function readSavedState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    if (!saved || !Array.isArray(saved.items)) return null
    const assessment = normalizeAssessment(saved.assessment || demoAssessment)
    const savedById = new Map(saved.items.map((item) => [item.id, item]))
    return {
      assessment,
      items: assessment.items.map((item) => {
        const previous = savedById.get(item.id)
        const reviewed = Boolean(previous?.reviewed)
        const finalScore = Number.isFinite(previous?.finalScore) ? previous.finalScore : item.score
        const duration = Number.isFinite(previous?.duration) && previous.duration > 0 ? previous.duration : 0
        return {
          ...item,
          reviewed,
          decision: reviewed ? previous?.decision || 'kept' : null,
          finalScore,
          scoreStatus: reviewed ? getScoreStatus(finalScore, item.score) : null,
          teacherComment: typeof previous?.teacherComment === 'string' ? previous.teacherComment : '',
          duration,
        }
      }),
      durations: Array.isArray(saved.durations) ? saved.durations.filter((value) => Number.isFinite(value) && value >= 0) : [],
      published: Boolean(saved.published),
    }
  } catch {
    return null
  }
}

function getInitialAssessment() {
  const savedAssessment = readSavedState()?.assessment
  return savedAssessment?.id === LEGACY_DEMO_ID ? emptyAssessment : savedAssessment || emptyAssessment
}

function getInitialItems(assessment) {
  const saved = readSavedState()
  return saved?.assessment.id === assessment.id ? saved.items : createReviewItems(assessment)
}

const confidenceTone = (value) => (value < 70 ? 'low' : value < 85 ? 'medium' : 'high')
const formatScore = (value) => (Number.isInteger(Number(value) * 10) ? Number(value).toFixed(1) : Number(value).toFixed(2))
const formatClock = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

function App() {
  const [assessment, setAssessment] = useState(getInitialAssessment)
  const [items, setItems] = useState(() => getInitialItems(assessment))
  const [durations, setDurations] = useState(() => readSavedState()?.durations || [])
  const [published, setPublished] = useState(() => readSavedState()?.published || false)
  const [selectedId, setSelectedId] = useState(() => {
    const saved = readSavedState()
    return saved?.assessment.id === assessment.id
      ? saved.items.find((item) => !item.reviewed)?.id || assessment.items[0]?.id || null
      : assessment.items[0]?.id || null
  })
  const [sortMode, setSortMode] = useState('priority')
  const [issueFilter, setIssueFilter] = useState('all')
  const [mobilePane, setMobilePane] = useState('answer')
  const [rubricSelections, setRubricSelections] = useState({})
  const [editing, setEditing] = useState(false)
  const [draftScore, setDraftScore] = useState('')
  const [showReport, setShowReport] = useState(() => {
    const saved = readSavedState()
    return Boolean(saved?.items.length && saved.items.every((item) => item.reviewed) && !saved.published)
  })
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [toast, setToast] = useState('')
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const openedAt = useRef(Date.now())
  const fileInputRef = useRef(null)
  const previousReviewedCount = useRef(items.filter((item) => item.reviewed).length)

  useEffect(() => {
    if (items.length === 0) {
      localStorage.removeItem(STORAGE_KEY)
      return
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ assessment, items, durations, published }))
  }, [assessment, items, durations, published])

  const sortedItems = useMemo(() => {
    const copy = [...items]
    if (sortMode === 'confidence') return copy.sort((a, b) => a.confidence - b.confidence)
    return copy.sort((a, b) => {
      if (a.reviewed !== b.reviewed) return a.reviewed ? 1 : -1
      if (a.severity !== b.severity) return a.severity === 'high' ? -1 : 1
      return a.confidence - b.confidence
    })
  }, [items, sortMode])

  const visibleItems = useMemo(
    () => sortedItems.filter((item) => issueFilter === 'all' || item.issueType === issueFilter),
    [issueFilter, sortedItems],
  )
  const issueTypes = useMemo(() => [...new Set(items.map((item) => item.issueType))], [items])
  const current = items.find((item) => item.id === selectedId) || sortedItems.find((item) => !item.reviewed) || sortedItems[0]
  const remaining = items.filter((item) => !item.reviewed).length
  const reviewedCount = items.length - remaining
  const completed = remaining === 0
  const progressSegmentCount = Math.min(10, items.length)
  const segmentProgress = reviewedCount / items.length * progressSegmentCount
  const reviewTitle = `${assessment.title} · ${assessment.questionCount} câu`
  const keptScoreCount = items.filter((item) => item.reviewed && item.scoreStatus === 'unchanged').length
  const adjustedScoreCount = items.filter((item) => item.reviewed && ['increased', 'decreased'].includes(item.scoreStatus)).length
  const increasedScoreCount = items.filter((item) => item.reviewed && item.scoreStatus === 'increased').length
  const decreasedScoreCount = items.filter((item) => item.reviewed && item.scoreStatus === 'decreased').length
  const measuredDurations = items.map((item) => item.duration).filter((duration) => Number.isFinite(duration) && duration > 0)
  const averageSeconds = measuredDurations.length
    ? measuredDurations.reduce((sum, value) => sum + value, 0) / measuredDurations.length
    : null
  const averageTimeLabel = averageSeconds === null
    ? '—'
    : Number.isInteger(averageSeconds) ? String(averageSeconds) : averageSeconds.toFixed(1)
  const checkedRubric = current ? rubricSelections[current.id] || {} : {}
  const rubricScore = current?.rubric.reduce((sum, criterion) => sum + (checkedRubric[criterion.id] ? criterion.points : 0), 0) || 0
  const parsedDraftScore = draftScore.trim() === '' ? null : Number(draftScore)
  const finalScorePreview = editing
    ? Number.isFinite(parsedDraftScore) ? parsedDraftScore : null
    : current?.finalScore ?? current?.score ?? null
  const timerValue = current?.reviewed
    ? current.duration > 0 ? current.duration : null
    : elapsedSeconds
  const timerCaption = current?.reviewed
    ? current.duration > 0 ? 'Đã lưu' : 'Mẫu · chưa đo'
    : 'Phiên câu này'
  const timerMode = current?.reviewed
    ? current.duration > 0 ? 'timer-saved' : 'timer-unmeasured'
    : 'timer-running'

  useEffect(() => {
    if (current?.id !== selectedId) setSelectedId(current?.id)
  }, [current, selectedId])

  useEffect(() => {
    if (reviewedCount === items.length && previousReviewedCount.current < items.length && items.length > 0) {
      setShowReport(true)
    }
    previousReviewedCount.current = reviewedCount
  }, [reviewedCount, items.length])

  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    if (!current || current.reviewed) return undefined
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - openedAt.current) / 1000))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [current?.id, current?.reviewed])

  const selectItem = useCallback((id) => {
    setSelectedId(id)
    setMobilePane('answer')
    setEditing(false)
    openedAt.current = Date.now()
    setElapsedSeconds(0)
  }, [])

  useEffect(() => {
    if (visibleItems.some((item) => item.id === selectedId)) return
    const nextItem = visibleItems.find((item) => !item.reviewed) || visibleItems[0]
    if (nextItem) selectItem(nextItem.id)
  }, [selectItem, selectedId, visibleItems])

  const moveSelection = useCallback((direction) => {
    const currentIndex = visibleItems.findIndex((item) => item.id === selectedId)
    const nextIndex = Math.min(Math.max(currentIndex + direction, 0), visibleItems.length - 1)
    if (visibleItems[nextIndex]) selectItem(visibleItems[nextIndex].id)
  }, [selectItem, selectedId, visibleItems])

  const markReviewed = useCallback((finalScore) => {
    if (!current || current.reviewed) return
    const elapsed = Math.max(1, Math.round((Date.now() - openedAt.current) / 1000))
    const nextDurations = [...durations, elapsed]
    const scoreStatus = getScoreStatus(finalScore, current.score)
    setDurations(nextDurations)
    setItems((previous) => previous.map((item) => (
      item.id === current.id
        ? { ...item, reviewed: true, decision: scoreStatus === 'unchanged' ? 'kept' : 'edited', scoreStatus, finalScore, duration: elapsed }
        : item
    )))
    setEditing(false)
    const nextItem = visibleItems.find((item) => item.id !== current.id && !item.reviewed)
      || sortedItems.find((item) => item.id !== current.id && !item.reviewed)
    if (nextItem) {
      if (!visibleItems.some((item) => item.id === nextItem.id)) {
        setIssueFilter('all')
        setToast('Đã xử lý hết dạng lỗi này; tiếp tục với các câu còn lại.')
      }
      setSelectedId(nextItem.id)
      openedAt.current = Date.now()
      setElapsedSeconds(0)
    } else {
      setToast('Đã rà soát xong tất cả câu hỏi.')
      setShowReport(true)
    }
  }, [current, durations, issueFilter, sortedItems, visibleItems])

  const activateAssessment = (nextAssessment, message) => {
    const freshItems = createReviewItems(nextAssessment)
    setAssessment(nextAssessment)
    setItems(freshItems)
    setDurations([])
    setPublished(false)
    setSelectedId(freshItems[0].id)
    setSortMode('priority')
    setIssueFilter('all')
    setMobilePane('answer')
    setRubricSelections({})
    setEditing(false)
    setShowReport(false)
    openedAt.current = Date.now()
    setElapsedSeconds(0)
    previousReviewedCount.current = 0
    setToast(message)
  }

  const resetAssessment = () => {
    activateAssessment(assessment, `Đã đặt lại tiến độ "${assessment.title}".`)
  }

  const returnToSetup = () => {
    if (!window.confirm('Quay về màn hình ban đầu? Tiến độ bài đang mở sẽ bị xóa.')) return
    setAssessment(emptyAssessment)
    setItems([])
    setDurations([])
    setPublished(false)
    setSelectedId(null)
    setSortMode('priority')
    setIssueFilter('all')
    setRubricSelections({})
    setEditing(false)
    setShowReport(false)
    setShowShortcuts(false)
    setToast('')
    previousReviewedCount.current = 0
  }

  const restoreDemo = async () => {
    const { demoAssessment } = await import('./data/demoAssessment')
    activateAssessment(demoAssessment, 'Đã chuyển về bộ demo 3 cảnh báo.')
  }

  const importAssessmentFile = async (event) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return

    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('Dung lượng tệp vượt quá 5 MB.')
      const imported = normalizeAssessment(JSON.parse(await file.text()))
      activateAssessment(imported, `Đã nạp "${imported.title}" · ${imported.items.length} câu cần rà soát.`)
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Tệp JSON không hợp lệ.'
      setToast(`Không thể nạp bài kiểm tra: ${detail}`)
    } finally {
      input.value = ''
    }
  }

  const confirmEdit = () => {
    if (!current) return
    const parsedScore = draftScore.trim() === '' ? Number.NaN : Number(draftScore)
    if (!Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > current.maxScore) {
      setToast(`Điểm phải nằm trong khoảng 0–${formatScore(current.maxScore)}.`)
      return
    }
    markReviewed(parsedScore)
  }

  const setRubricCriterion = (criterionId, checked) => {
    if (!current) return
    setRubricSelections((previous) => ({
      ...previous,
      [current.id]: { ...(previous[current.id] || {}), [criterionId]: checked },
    }))
  }

  const updateTeacherComment = (comment) => {
    if (!current) return
    setItems((previous) => previous.map((item) => (
      item.id === current.id ? { ...item, teacherComment: comment } : item
    )))
  }

  const addTeacherComment = (suggestion) => {
    if (!current || !suggestion) return
    const comments = (current.teacherComment || '').split('\n').map((comment) => comment.trim()).filter(Boolean)
    if (!comments.includes(suggestion)) updateTeacherComment([...comments, suggestion].join('\n'))
  }

  const applyRubricScore = () => {
    setDraftScore(String(rubricScore))
    setEditing(true)
    setMobilePane('rubric')
  }

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target
      const isTyping = target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      if (event.key === 'Escape') {
        setShowReport(false)
        setShowShortcuts(false)
        setEditing(false)
        return
      }
      if (isTyping || showReport || showShortcuts) return
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        moveSelection(-1)
      } else if (event.key === 'ArrowDown') {
        event.preventDefault()
        moveSelection(1)
      } else if (event.key === '?') {
        event.preventDefault()
        setShowShortcuts(true)
      } else if (event.code === 'Space' || event.key === 'Enter') {
        event.preventDefault()
        if (editing) confirmEdit()
        else if (current && !current.reviewed) markReviewed(current.score)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [confirmEdit, current, editing, markReviewed, moveSelection, showReport, showShortcuts])

  const severityLabel = current?.severity === 'high' ? 'Cảnh báo cao' : 'Cảnh báo trung bình'

  if (items.length === 0) {
    return (
      <div className="app-shell setup-shell">
        <header className="setup-topbar">
          <span className="setup-brand">GradeFlow</span>
          <span>Rà soát bài chấm</span>
        </header>
        <main className="setup-content">
          <div className="setup-copy">
            <span className="setup-kicker">KHÔNG GIAN RÀ SOÁT</span>
            <h1>Chọn bài kiểm tra để bắt đầu</h1>
            <p>Nạp dữ liệu bài kiểm tra của bạn. Nội dung môn học và kỳ kiểm tra sẽ lấy từ tệp đã chọn.</p>
            <div className="setup-actions">
              <button className="setup-primary" onClick={() => fileInputRef.current?.click()}><FileUp size={16} /> Nạp bài kiểm tra</button>
              <a className="setup-secondary" href="/assessment-template.json" download>Tải mẫu JSON</a>
              <button className="setup-demo" onClick={restoreDemo}><RotateCcw size={14} /> Mở dữ liệu demo</button>
            </div>
            <input
              ref={fileInputRef}
              className="assessment-file-input"
              type="file"
              accept="application/json,.json"
              aria-label="Tệp bài kiểm tra JSON"
              onChange={importAssessmentFile}
            />
            <span className="setup-footnote">Hỗ trợ tệp JSON · tối đa 5 MB</span>
          </div>
        </main>
        {toast && (
          <div className={`toast-message ${toast.startsWith('Không thể nạp') ? 'toast-error' : 'toast-success'}`} role="status" aria-live="polite">
            {toast.startsWith('Không thể nạp') ? <TriangleAlert size={16} /> : <Check size={16} />}
            <span>{toast}</span>
            <button type="button" onClick={() => setToast('')}>Đóng</button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="exam-title">{reviewTitle}</div>
        <div className="header-progress" aria-label={`Đã duyệt ${reviewedCount} trên ${items.length} câu cần rà soát`}>
          <div className="progress-segments" aria-hidden="true">
            {Array.from({ length: progressSegmentCount }, (_, index) => {
              const fill = Math.max(0, Math.min(1, segmentProgress - index))
              return <span key={index} className={fill === 1 ? 'segment segment-done' : 'segment'} style={{ '--segment-fill': `${fill * 100}%` }} />
            })}
          </div>
          <span>Đã duyệt <b>{reviewedCount}/{items.length}</b></span>
        </div>
        <div className={`live-timer ${timerMode} ${timerValue !== null && timerValue >= 15 ? 'timer-over' : ''}`} aria-label={`Thời gian rà soát: ${timerValue === null ? timerCaption : formatClock(timerValue)}`}>
          <span className="timer-display">{timerValue === null ? '—' : formatClock(timerValue)}</span>
          <span className="timer-target">{timerCaption}</span>
        </div>
        {completed && <button className="report-trigger" onClick={() => setShowReport(true)}>Báo cáo</button>}
        <button className="reset-button" onClick={returnToSetup} title="Quay về màn hình chọn bài"><FileUp size={13} /> Đổi bài</button>
        <button className="reset-button" onClick={resetAssessment} title="Đặt lại tiến độ bài kiểm tra"><RotateCcw size={13} /> Reset</button>
      </header>

      <main className="review-layout">
        <aside className="queue-panel">
          <div className="queue-heading">
            <div><h1>Câu cần rà soát</h1><span>{remaining} cảnh báo đang chờ · {assessment.questionCount} câu đề</span></div>
            <div className="queue-heading-actions">
              <button className="assessment-control" onClick={() => fileInputRef.current?.click()} aria-label="Nạp bài kiểm tra từ JSON" title="Nạp bài kiểm tra từ JSON">
                <FileUp size={13} /><span>Nạp bài</span>
              </button>
              <a className="assessment-template" href="/assessment-template.json" download title="Tải mẫu dữ liệu JSON">Mẫu</a>
              <button className="demo-control" onClick={restoreDemo} aria-label="Quay về bộ demo 3 cảnh báo" title="Quay về bộ demo 3 cảnh báo">
                <RotateCcw size={12} /><span>Demo</span>
              </button>
              <span className="queue-count">{remaining}</span>
            </div>
          </div>
          <input
            ref={fileInputRef}
            className="assessment-file-input"
            type="file"
            accept="application/json,.json"
            aria-label="Tệp bài kiểm tra JSON"
            onChange={importAssessmentFile}
          />
          <div className="queue-toolbar">
            <label className="queue-select sort-wrap">
              <select aria-label="Sắp xếp cảnh báo" title="Sắp xếp cảnh báo" value={sortMode} onChange={(event) => setSortMode(event.target.value)}>
                <option value="priority">Ưu tiên</option>
                <option value="confidence">Tin cậy: thấp → cao</option>
              </select>
              <ChevronDown size={12} />
            </label>
            <label className="queue-select sort-wrap">
              <select aria-label="Lọc theo dạng lỗi cảnh báo" title="Lọc theo dạng lỗi cảnh báo" value={issueFilter} onChange={(event) => setIssueFilter(event.target.value)}>
                <option value="all">Tất cả dạng lỗi</option>
                {issueTypes.map((issueType) => <option key={issueType} value={issueType}>{issueType}</option>)}
              </select>
              <ChevronDown size={12} />
            </label>
          </div>
          <div className="queue-list">
            {visibleItems.map((item) => {
              const active = current?.id === item.id
              const confidence = confidenceTone(item.confidence)
              return (
                <button key={item.id} className={`queue-item ${active ? 'queue-item-active' : ''} ${item.reviewed ? 'queue-item-done' : ''}`} aria-pressed={active} onClick={() => selectItem(item.id)}>
                  <span className={`queue-status-dot ${item.reviewed ? 'status-complete' : item.severity === 'high' ? 'status-high' : 'status-medium'}`} />
                  <span className="queue-item-content">
                    <span className="queue-item-topline">
                      <span className="queue-student">{item.student}</span>
                      <span className={`status-badge ${item.reviewed ? 'badge-done' : 'badge-pending'}`}>{item.reviewed ? 'Đã xử lý' : 'Chờ rà soát'}</span>
                    </span>
                    <span className="queue-question">Câu {item.question} <span>·</span> {item.subject}</span>
                    <span className="queue-issue">{item.issueType}</span>
                    <span className="queue-meta">
                      <span>AI {formatScore(item.score)}/{formatScore(item.maxScore)}</span>
                      {(item.reviewed || (editing && active)) && (
                        <span className="queue-final-score">Cuối {formatScore(active && editing ? finalScorePreview : item.finalScore ?? item.score)}</span>
                      )}
                      {item.reviewed && <span className={`score-status-tag score-status-${item.scoreStatus}`}>{scoreStatusLabel(item.scoreStatus)}</span>}
                      <span className={`confidence-badge confidence-${confidence}`}>{item.confidence}%</span>
                    </span>
                  </span>
                  {active && <ArrowRight className="active-arrow" size={14} />}
                </button>
              )
            })}
          </div>
          <div className="queue-bottom">
            <span>Lớp {assessment.className}</span>
            <button className="shortcut-trigger" onClick={() => setShowShortcuts(true)}><Keyboard size={13} /> Phím tắt <kbd>?</kbd></button>
          </div>
        </aside>

        <section className="workspace">
          {current ? (
            <>
              <div className="workspace-heading">
                <div className="student-title">
                  <h2>{current.student}</h2>
                  <span>Lớp {assessment.className} <i>·</i> Câu {current.question} <i>·</i> {current.subject}</span>
                </div>
                <div className="work-metrics">
                  <span
                    className="suggested-score"
                    aria-label={`AI đề xuất ${formatScore(current.score)} trên ${formatScore(current.maxScore)} điểm`}
                  >
                    <span className="suggested-score-label">AI đề xuất</span>
                    <b>{formatScore(current.score)} / {formatScore(current.maxScore)}</b>
                  </span>
                  <span className={`severity-badge ${current.severity === 'high' ? 'severity-high' : 'severity-medium'}`}><TriangleAlert size={13} />{severityLabel}</span>
                  <span className={`confidence-value confidence-${confidenceTone(current.confidence)}`}>{current.confidence}% tin cậy</span>
                </div>
              </div>

              <div className="work-content" key={current.id}>
                <nav className="mobile-pane-tabs" aria-label="Nội dung đối chiếu">
                  <button className={mobilePane === 'answer' ? 'tab-active' : ''} onClick={() => setMobilePane('answer')}>Bài làm</button>
                  <button className={mobilePane === 'rubric' ? 'tab-active' : ''} onClick={() => setMobilePane('rubric')}>Đáp án &amp; thang điểm</button>
                </nav>

                <section className={`prompt-pane student-pane ${mobilePane === 'answer' ? 'pane-active' : ''}`}>
                  <div className="pane-heading"><h3>Đề bài gốc</h3><span>{current.topic}</span></div>
                  <div className="prompt-copy">{current.context}</div>
                  <div className="answer-heading">
                    <h3>Bài làm của học sinh</h3>
                    <span>Câu {current.question}</span>
                  </div>
                  <div className="answer-sheet">
                    <div className="paper-header"><span>PHIẾU TRẢ LỜI</span><span>{assessment.className} · {current.student}</span></div>
                    <div className="answer-lines">
                      {current.answer.split('\n').map((line, index) => (
                        <div key={`${current.id}-${index}`} className={`answer-line ${index === 1 ? current.id === 'q4' ? 'answer-line-erased' : 'answer-line-flagged' : ''}`}>
                          <span className="line-number">{index + 1}</span><span>{line}</span>
                          {index === 1 && <span className="line-annotation">{current.id === 'q4' ? 'nghi vấn' : 'cần xem lại'}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                  <p className="teacher-note">{current.note}</p>
                </section>

                <aside className={`answer-side rubric-pane ${mobilePane === 'rubric' ? 'pane-active' : ''}`}>
                  <div className="rubric-heading">
                    <h3>Đáp án &amp; thang điểm gốc</h3>
                    <span>Tối đa {formatScore(current.maxScore)} điểm</span>
                  </div>
                  <div className="rubric-list">
                    {current.rubric.map((criterion) => (
                      <div className="rubric-entry" key={criterion.id}>
                        <label className="rubric-row">
                          <input
                            type="checkbox"
                            checked={Boolean(checkedRubric[criterion.id])}
                            onChange={(event) => setRubricCriterion(criterion.id, event.target.checked)}
                            aria-label={`Đối chiếu: ${criterion.criterion}`}
                          />
                          <span className="rubric-copy"><b>{criterion.criterion}</b><small>{criterion.expected}</small></span>
                          <span className="rubric-points">{formatScore(criterion.points)}</span>
                        </label>
                        <div className="rubric-feedback-row">
                          <small>{checkedRubric[criterion.id] ? 'Đạt' : 'Chưa đạt'}: {checkedRubric[criterion.id] ? criterion.feedback.checked : criterion.feedback.unchecked}</small>
                          <button type="button" onClick={() => addTeacherComment(checkedRubric[criterion.id] ? criterion.feedback.checked : criterion.feedback.unchecked)}>Thêm</button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <label className="teacher-comment-field">
                    <span>Nhận xét giáo viên</span>
                    <textarea
                      aria-label="Nhận xét của giáo viên"
                      placeholder="Chọn gợi ý từ rubric hoặc nhập nhận xét…"
                      value={current.teacherComment || ''}
                      onChange={(event) => updateTeacherComment(event.target.value)}
                      rows={3}
                    />
                  </label>
                  <div className="rubric-total"><span>Tổng điểm</span><b>{formatScore(current.rubric.reduce((sum, criterion) => sum + criterion.points, 0))} / {formatScore(current.maxScore)}</b></div>
                  <div className="score-comparison">
                    <div><span>AI đề xuất</span><b>{formatScore(current.score)}</b></div>
                    <div><span>Điểm tick</span><b>{formatScore(rubricScore)}</b></div>
                    <div><span>Điểm cuối</span><b>{finalScorePreview === null ? '—' : formatScore(finalScorePreview)}</b></div>
                  </div>
                  <div className={`score-delta ${rubricScore >= current.score ? 'delta-positive' : 'delta-negative'}`}>
                    Điểm tick {rubricScore - current.score >= 0 ? '+' : ''}{formatScore(rubricScore - current.score)} so với AI
                  </div>
                  <div className="comparison-block">
                    <span>AI SO VỚI ĐÁP ÁN GỐC</span>
                    <p>{current.comparison}</p>
                    {current.confidenceNote && <p className="confidence-explanation">{current.confidenceNote}</p>}
                    <button className="apply-rubric" disabled={current.reviewed} onClick={applyRubricScore}>Dùng điểm theo rubric</button>
                  </div>
                  {editing && (
                    <div className="score-shortcuts">
                      <div><b>Mốc điểm nhanh</b><span>Tối đa {formatScore(current.maxScore)}</span></div>
                      <div className="score-options">
                        {current.scoreOptions.map((score) => (
                          <button key={score} className={Number(draftScore) === score ? 'score-option score-option-active' : 'score-option'} onClick={() => setDraftScore(String(score))}>{formatScore(score)}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  {current.reviewed && <div className="final-score">Điểm cuối <b>{formatScore(current.finalScore)} / {formatScore(current.maxScore)}</b></div>}
                </aside>
              </div>

              <div className="action-bar">
                <div className="flag-reason">
                  <span className="reason-marker"><TriangleAlert size={14} /></span>
                  <div><span>Lý do AI gắn cờ</span><b>{current.reason}</b></div>
                </div>
                {editing ? (
                  <div className="edit-score-row">
                    <label htmlFor="score-input">Điểm cuối</label>
                    <input id="score-input" type="number" min="0" max={current.maxScore} step="0.01" value={draftScore} onChange={(event) => setDraftScore(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); confirmEdit() } }} autoFocus />
                    <span className="input-max">/ {formatScore(current.maxScore)}</span>
                    <button className="cancel-edit" onClick={() => setEditing(false)}>Hủy</button>
                    <button className="save-edit" onClick={confirmEdit}><Check size={14} /> Lưu &amp; duyệt <kbd>Enter</kbd></button>
                  </div>
                ) : (
                  <div className="decision-actions">
                    <button className="keep-button" disabled={current.reviewed} onClick={() => markReviewed(current.score)}>Giữ điểm AI</button>
                    <button className="edit-button" disabled={current.reviewed} onClick={() => { setDraftScore(String(current.score)); setEditing(true); setMobilePane('rubric') }}>Sửa điểm</button>
                    <button className={`primary-button ${current.reviewed ? 'primary-disabled' : ''}`} disabled={current.reviewed} onClick={() => markReviewed(current.finalScore ?? current.score)}>
                      {current.reviewed ? <Check size={15} /> : <CheckCheck size={15} />}
                      {current.reviewed ? 'Đã duyệt' : 'Duyệt & Câu tiếp theo'}
                      {!current.reviewed && <kbd>Space</kbd>}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="empty-state"><CheckCheck size={25} /><h2>Đã rà soát xong</h2><button className="reset-button" onClick={resetAssessment}><RotateCcw size={13} /> Đặt lại bài kiểm tra</button></div>
          )}
        </section>
      </main>

      {showShortcuts && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowShortcuts(false) }}>
        <div className="shortcut-modal modal-card" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title">
          <button className="modal-close" onClick={() => setShowShortcuts(false)} aria-label="Đóng" autoFocus><X size={16} /></button>
          <span className="modal-kicker">PHÍM TẮT</span>
          <h2 id="shortcuts-title">Điều khiển rà soát</h2>
          <div className="shortcut-list">
            <div><span>Duyệt và chuyển câu tiếp theo</span><span className="key-pair"><kbd>Space</kbd><i>hoặc</i><kbd>Enter</kbd></span></div>
            <div><span>Câu trước</span><kbd><ArrowUp size={13} /></kbd></div>
            <div><span>Câu tiếp theo</span><kbd><ArrowDown size={13} /></kbd></div>
            <div><span>Đóng cửa sổ</span><kbd>Esc</kbd></div>
          </div>
          <button className="modal-primary" onClick={() => setShowShortcuts(false)}>Đóng</button>
        </div>
      </div>}

      {showReport && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowReport(false) }}>
        <div className="report-modal modal-card" role="dialog" aria-modal="true" aria-labelledby="report-title">
          <button className="modal-close" onClick={() => setShowReport(false)} aria-label="Đóng" autoFocus><X size={16} /></button>
          <span className="modal-kicker">HOÀN TẤT RÀ SOÁT</span>
          <h2 id="report-title">Báo cáo tổng quan đợt rà soát</h2>
          <div className="report-stats">
            <div><span>CÂU ĐÃ DUYỆT</span><b>{reviewedCount}<small> / {items.length}</small></b></div>
            <div><span>THỜI GIAN TRUNG BÌNH</span><b>{averageTimeLabel}<small>{averageSeconds === null ? ' chưa có mẫu đo' : ` giây / câu · ${measuredDurations.length} mẫu`}</small></b></div>
          </div>
          <div className={`report-target ${averageSeconds === null ? 'target-unmeasured' : averageSeconds < 15 ? 'target-met' : 'target-missed'}`}>
            {averageSeconds === null ? 'Chưa có mẫu đo để đánh giá mục tiêu <15s' : `Mục tiêu <15s ${averageSeconds < 15 ? 'đạt' : 'chưa đạt'} · ${averageTimeLabel} giây trung bình/câu`}
          </div>
          <div className="report-decision-stats">
            <div><span>GIỮ NGUYÊN ĐIỂM AI</span><b>{keptScoreCount} câu</b></div>
            <div><span>ĐÃ ĐIỀU CHỈNH ĐIỂM</span><b>{adjustedScoreCount} câu</b><small>Tăng {increasedScoreCount} · Giảm {decreasedScoreCount}</small></div>
          </div>
          <div className="report-score-list">
            <div className="report-list-heading"><span>CÂU / NHẬN XÉT</span><span>TRẠNG THÁI / ĐIỂM</span></div>
            {items.map((item) => {
              const status = item.scoreStatus || getScoreStatus(item.finalScore ?? item.score, item.score)
              return (
                <div className="report-score-row" key={item.id}>
                  <div className="report-score-info">
                    <span>{item.student} <small>· Câu {item.question} · {item.subject}</small></span>
                    <p>{item.teacherComment?.trim() || 'Chưa có nhận xét.'}</p>
                  </div>
                  <div className="report-score-result">
                    <span className={`score-status-tag score-status-${status}`}>{scoreStatusLabel(status)}</span>
                    <b>{formatScore(item.finalScore ?? item.score)} / {formatScore(item.maxScore)}</b>
                  </div>
                </div>
              )
            })}
          </div>
          <button className={`modal-primary publish-button ${published ? 'published' : ''}`} disabled={published} onClick={() => { setPublished(true); setShowReport(false); setToast('Đã xác nhận và công bố điểm cho học sinh.') }}>
            {published ? <><Check size={15} /> Đã công bố điểm</> : <>Xác nhận &amp; Công bố điểm cho Học sinh <ArrowRight size={15} /></>}
          </button>
          <div className="report-footer-actions">
            <button className="report-later" onClick={() => setShowReport(false)}>Đóng báo cáo</button>
            <button className="report-reset" onClick={resetAssessment}><RotateCcw size={12} /> Đặt lại bài kiểm tra</button>
          </div>
        </div>
      </div>}

      {toast && (
        <div className={`toast-message ${toast.startsWith('Điểm phải') || toast.startsWith('Không thể nạp') ? 'toast-error' : 'toast-success'}`} role="status" aria-live="polite">
          {toast.startsWith('Điểm phải') || toast.startsWith('Không thể nạp') ? <TriangleAlert size={16} /> : <Check size={16} />}
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')}>Tiếp tục</button>
        </div>
      )}
    </div>
  )
}

export default App
