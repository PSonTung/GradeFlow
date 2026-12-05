function text(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function number(value, field, questionNumber) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) {
    throw new Error(`Câu ${questionNumber}: trường "${field}" phải là số hợp lệ.`)
  }
  return parsed
}

export function normalizeAssessment(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Tệp phải chứa một đối tượng bài kiểm tra dạng JSON.')
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error('Bài kiểm tra cần có ít nhất một câu trong mảng "items".')
  }

  const usedIds = new Set()
  const items = input.items.map((raw, index) => {
    const position = index + 1
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error(`Mục ${position} không phải là một câu hợp lệ.`)
    }

    const question = Number(raw.question)
    if (!Number.isInteger(question) || question < 1) {
      throw new Error(`Mục ${position}: "question" phải là số nguyên dương.`)
    }
    const student = text(raw.student)
    const subject = text(raw.subject)
    if (!student || !subject) {
      throw new Error(`Câu ${question}: cần có "student" và "subject".`)
    }

    const maxScore = number(raw.maxScore, 'maxScore', question)
    const score = number(raw.score, 'score', question)
    if (maxScore <= 0 || score < 0 || score > maxScore) {
      throw new Error(`Câu ${question}: điểm AI phải nằm trong khoảng 0–maxScore.`)
    }
    const confidence = raw.confidence === undefined ? 50 : number(raw.confidence, 'confidence', question)
    if (confidence < 0 || confidence > 100) {
      throw new Error(`Câu ${question}: "confidence" phải nằm trong khoảng 0–100.`)
    }

    const id = text(raw.id, `question-${question}-${position}`)
    if (usedIds.has(id)) throw new Error(`Mã câu "${id}" bị trùng.`)
    usedIds.add(id)

    const rubric = Array.isArray(raw.rubric) ? raw.rubric.map((criterion, criterionIndex) => {
      const criterionId = text(criterion?.id, `${id}-rubric-${criterionIndex + 1}`)
      const points = number(criterion?.points, 'rubric.points', question)
      if (points < 0) throw new Error(`Câu ${question}: điểm rubric không thể âm.`)
      return {
        ...criterion,
        id: criterionId,
        criterion: text(criterion?.criterion, `Tiêu chí ${criterionIndex + 1}`),
        points,
        expected: text(criterion?.expected),
        feedback: {
          checked: text(criterion?.feedback?.checked, 'Đã đối chiếu tiêu chí này.'),
          unchecked: text(criterion?.feedback?.unchecked, 'Cần kiểm tra tiêu chí này theo đáp án gốc.'),
        },
      }
    }) : []

    const rubricTotal = rubric.reduce((total, criterion) => total + criterion.points, 0)
    if (rubricTotal > maxScore + 0.000001) {
      throw new Error(`Câu ${question}: tổng điểm rubric lớn hơn maxScore.`)
    }

    const scoreOptions = Array.isArray(raw.scoreOptions)
      ? raw.scoreOptions.map((option) => number(option, 'scoreOptions', question))
      : [...new Set([0, score, maxScore])]
    if (scoreOptions.some((option) => option < 0 || option > maxScore)) {
      throw new Error(`Câu ${question}: mốc scoreOptions phải nằm trong khoảng 0–maxScore.`)
    }

    return {
      ...raw,
      id,
      student,
      question,
      subject,
      score,
      maxScore,
      reason: text(raw.reason, 'Cần giáo viên rà soát câu trả lời.'),
      issueType: text(raw.issueType, 'Khác'),
      confidence,
      severity: raw.severity === 'high' || raw.severity === 'medium'
        ? raw.severity
        : confidence < 70 ? 'high' : 'medium',
      topic: text(raw.topic, subject),
      context: text(raw.context),
      answer: text(raw.answer, 'Chưa có nội dung bài làm.'),
      note: text(raw.note),
      rubric,
      scoreOptions: [...new Set(scoreOptions)].sort((a, b) => a - b),
      comparison: text(raw.comparison, 'Chưa có ghi chú đối chiếu từ hệ thống chấm.'),
      confidenceNote: text(raw.confidenceNote),
    }
  })

  const questionCount = input.questionCount === undefined
    ? Math.max(items.length, ...items.map((item) => item.question))
    : Number(input.questionCount)
  if (!Number.isInteger(questionCount) || questionCount < Math.max(...items.map((item) => item.question))) {
    throw new Error('"questionCount" phải là số nguyên và không nhỏ hơn số câu lớn nhất.')
  }

  return {
    id: text(input.id, `assessment-${Date.now()}`),
    title: text(input.title, 'Bài kiểm tra mới'),
    className: text(input.className, 'Chưa xác định'),
    questionCount,
    items,
  }
}

export function createReviewItems(assessment) {
  return assessment.items.map((item) => ({
    ...item,
    reviewed: false,
    decision: null,
    finalScore: item.score,
    scoreStatus: null,
    teacherComment: '',
    duration: 0,
  }))
}
