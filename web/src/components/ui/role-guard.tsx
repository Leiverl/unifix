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
        <div className="surface flex items-center gap-3 px-5 py-4 text-sm text-fg-muted">
          <span className="h-4 w-4 animate-spin-slow rounded-full border-2 border-signal border-t-transparent" aria-hidden="true" />
          Verificando permisos…
        </div>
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
