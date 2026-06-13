import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

interface Props {
  children: React.ReactNode
  requireVerified?: boolean
}

export function ProtectedRoute({ children, requireVerified = true }: Props) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <div className="spinner-page"><div className="spinner" /></div>
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (requireVerified && !user.isEmailVerified) return <Navigate to="/verify-email" replace />
  return <>{children}</>
}
