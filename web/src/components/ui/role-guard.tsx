'use client'

import { ReactNode, useEffect } from 'react'
import { getSessionUser } from '@/lib/api'
import { canAccessRoute, defaultRouteForRole, type AppRole } from '@/lib/roles'

interface RoleGuardProps {
  route: string
  roles: AppRole[]
  children: ReactNode
}

export function RoleGuard({ route, roles, children }: RoleGuardProps) {
  const user = getSessionUser()
  const redirectScript = `(function(){try{var raw=localStorage.getItem('session_user');if(!raw){window.location.replace('/login');return;}var user=JSON.parse(raw);var allowed=${JSON.stringify(roles)};var fallback=user&&user.role==='STUDENT'?'/tickets':'/';if(allowed.indexOf(user.role)===-1){window.location.replace(fallback);}}catch(e){window.location.replace('/login');}})();`

  useEffect(() => {
    if (!user) {
      window.location.replace('/login')
      return
    }

    if (!roles.includes(user.role) || !canAccessRoute(user.role, route)) {
      window.location.replace(defaultRouteForRole(user.role))
    }
  }, [route, roles, user])

  if (!user || !roles.includes(user.role)) {
    return (
      <>
        <script dangerouslySetInnerHTML={{ __html: redirectScript }} />
        <div className="rounded-3xl border border-white/10 bg-white/5 px-6 py-5 text-slate-300">Redirigiendo según permisos...</div>
      </>
    )
  }

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: redirectScript }} />
      {children}
    </>
  )
}
