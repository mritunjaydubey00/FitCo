import RegistrationFooter from '../components/RegistrationFooter/RegistrationFooter.jsx'
import RegistrationHeader from '../components/RegistrationHeader/RegistrationHeader.jsx'
import './HomePage.css'

function HomePage() {
  return (
    <div className="fitco-home">
      <RegistrationHeader />

      <main className="home-main">
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-hero-copy">
            <span className="home-eyebrow">
              <span aria-hidden="true" />
              STRONGER, TOGETHER
            </span>
            <h1 id="home-title">Fitness feels better <span>together.</span></h1>
            <p>
              Find your place in a community that helps people and gyms grow
              stronger side by side.
            </p>
          </div>

          <div className="home-paths" aria-label="Choose how to join FitCo">
            <article className="home-path-card home-path-card--member">
              <div className="home-path-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none">
                  <circle cx="16" cy="10" r="5" />
                  <path d="M6 27v-2a10 10 0 0 1 20 0v2z" />
                  <path d="M25 8v6m-3-3h6" />
                </svg>
              </div>
              <span className="home-path-label">FOR MEMBERS</span>
              <h2>Join the FitCo Circle</h2>
              <p>
                Create your account, connect with your gym, and be part of a
                community that keeps you moving.
              </p>
              <a className="home-path-link" href="/signup">
                Create your account
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M4 10h12m-5-5 5 5-5 5" />
                </svg>
              </a>
            </article>

            <article className="home-path-card home-path-card--gym">
              <div className="home-path-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none">
                  <path d="M4 13v6m4-10v14m16-14v14m4-10v6M8 16h16" />
                  <path d="M12 12v8m8-8v8" />
                </svg>
              </div>
              <span className="home-path-label">FOR GYM OWNERS</span>
              <h2>Take your gym online</h2>
              <p>
                Bring your gym to FitCo and make it easier for members to find
                you and stay connected.
              </p>
              <a className="home-path-link" href="/register-gym">
                Register your gym
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M4 10h12m-5-5 5 5-5 5" />
                </svg>
              </a>
            </article>
          </div>
        </section>
      </main>

      <RegistrationFooter />
    </div>
  )
}

export default HomePage
