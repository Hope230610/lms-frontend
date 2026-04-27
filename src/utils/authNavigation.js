export const resolveHomePath = (role) => {
  if (role === 'ADMIN') return '/admin'
  if (role === 'USER') return '/user'
  return '/login'
}

