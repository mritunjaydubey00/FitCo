import './FeedbackNotice.css'

const noticeTypes = {
  error: {
    title: 'Something went wrong',
    role: 'alert',
    icon: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5m0 4h.01" /></>,
  },
  warning: {
    title: 'Needs your attention',
    role: 'status',
    icon: <><path d="M12 3 22 20H2z" /><path d="M12 9v5m0 3h.01" /></>,
  },
  success: {
    title: 'All set',
    role: 'status',
    icon: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></>,
  },
  info: {
    title: 'Just so you know',
    role: 'status',
    icon: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-9h.01" /></>,
  },
}

function FeedbackNotice({ type = 'info', title, message, className = '' }) {
  const noticeType = Object.prototype.hasOwnProperty.call(noticeTypes, type) ? type : 'info'
  const notice = noticeTypes[noticeType]

  return (
    <div
      className={`feedback-notice feedback-notice--${noticeType} ${className}`.trim()}
      role={notice.role}
      aria-atomic="true"
    >
      <span className="feedback-notice__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {notice.icon}
        </svg>
      </span>
      <span className="feedback-notice__content">
        <span className="feedback-notice__title">{title || notice.title}</span>
        <span className="feedback-notice__message">{message}</span>
      </span>
    </div>
  )
}

export default FeedbackNotice
