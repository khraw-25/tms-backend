import { Outlet } from 'react-router-dom'

export function AuthLayout() {
  return (
    <div className="auth-layout">
      <div className="auth-card">
        <div className="auth-brand">
          <img src="/TeamLab_logo.png" alt="TeamLab" />
          <p>Plan, track, and ship together.</p>
        </div>
        <Outlet />
      </div>
    </div>
  )
}
