import './RegistrationHeader.css'

function RegistrationHeader() {
  return (
    <header className="registration-header">
      <div className="container-xl px-4">
        <div className="d-flex align-items-center justify-content-between">
          <a className="registration-brand" href="/" aria-label="FitCo home">
            <span className="registration-brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none">
                <path
                  d="M7 11h18M7 21h18M11 7v18m10-18v18"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span>fitco</span>
          </a>
          <nav className="registration-header-actions" aria-label="Account options">
            <a href="/login">Sign in</a>
            <a className="registration-signup-link" href="/signup">Join FitCo</a>
          </nav>
        </div>
      </div>
    </header>
  )
}

export default RegistrationHeader
