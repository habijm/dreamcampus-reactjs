import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

const mockGetSession = jest.fn()
const mockSignOut = jest.fn()
const mockOnAuthStateChange = jest.fn()
const mockMaybeSingle = jest.fn()

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: (...args) => mockGetSession(...args),
      signOut: (...args) => mockSignOut(...args),
      onAuthStateChange: (...args) => mockOnAuthStateChange(...args),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: (...args) => mockMaybeSingle(...args),
        }),
      }),
    }),
  },
}))

jest.mock('@/lib/darkMode', () => ({
  useDarkMode: () => ({ isDark: false, toggle: jest.fn() }),
}))

jest.mock('@/lib/recycleBin', () => ({
  getBinCount: () => 0,
}))

import { AuthProvider, RequirePermission } from '@/lib/AuthContext'
import AdminLayout from '@/components/admin/AdminLayout'
import { PERMISSIONS } from '@/lib/rbac'

function renderWithAuth(initialEntry = '/admin/kampus') {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/admin/login" element={<div>Halaman Login</div>} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route
              path="kampus"
              element={
                <div>
                  <span>Konten Kampus</span>
                  <RequirePermission
                    permission={PERMISSIONS.CAMPUS_UPDATE}
                    fallback={<span>No Update</span>}
                  >
                    <button>Edit Kampus</button>
                  </RequirePermission>
                  <RequirePermission
                    permission={PERMISSIONS.CAMPUS_DELETE_ALL}
                    fallback={<span>No Delete All</span>}
                  >
                    <button>Hapus Semua</button>
                  </RequirePermission>
                </div>
              }
            />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  )
}

describe('AuthProvider, AdminLayout & RequirePermission guards', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: jest.fn() } },
    })
    mockSignOut.mockResolvedValue({ error: null })
  })

  test('redirects unauthenticated user to /admin/login', async () => {
    mockGetSession.mockResolvedValue({ data: { session: null }, error: null })

    renderWithAuth()

    await waitFor(() => {
      expect(screen.getByText('Halaman Login')).toBeInTheDocument()
    })
  })

  test('denies access and allows sign out when logged-in user has null role (even with user_metadata)', async () => {
    mockGetSession.mockResolvedValue({
      data: {
        session: {
          user: {
            id: 'user-null',
            email: 'intruder@example.com',
            user_metadata: { role: 'admin' },
          },
        },
      },
      error: null,
    })
    mockMaybeSingle.mockResolvedValue({ data: null, error: null })

    renderWithAuth()

    await waitFor(() => {
      expect(screen.getByText('Tidak Punya Akses')).toBeInTheDocument()
    })
    expect(screen.queryByText('Konten Kampus')).not.toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /keluar/i }))
    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalled()
    })
  })

  test('allows admin and shows all guarded actions including delete_all', async () => {
    mockGetSession.mockResolvedValue({
      data: {
        session: { user: { id: 'user-admin', email: 'boss@dreamcampus.id' } },
      },
      error: null,
    })
    mockMaybeSingle.mockResolvedValue({ data: { role: 'admin' }, error: null })

    renderWithAuth()

    await waitFor(() => {
      expect(screen.getByText('Konten Kampus')).toBeInTheDocument()
    })
    expect(screen.getByText('boss@dreamcampus.id')).toBeInTheDocument()
    expect(screen.getByText('Admin')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit Kampus' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hapus Semua' })).toBeInTheDocument()
  })

  test('allows editor to update but hides delete_all', async () => {
    mockGetSession.mockResolvedValue({
      data: {
        session: { user: { id: 'user-editor', email: 'editor@dreamcampus.id' } },
      },
      error: null,
    })
    mockMaybeSingle.mockResolvedValue({ data: { role: 'editor' }, error: null })

    renderWithAuth()

    await waitFor(() => {
      expect(screen.getByText('Konten Kampus')).toBeInTheDocument()
    })
    expect(screen.getByText('editor@dreamcampus.id')).toBeInTheDocument()
    expect(screen.getByText('Editor')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit Kampus' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Hapus Semua' })).not.toBeInTheDocument()
    expect(screen.getByText('No Delete All')).toBeInTheDocument()
  })

  test('allows viewer read-only and blocks update and delete_all', async () => {
    mockGetSession.mockResolvedValue({
      data: {
        session: { user: { id: 'user-viewer', email: 'viewer@dreamcampus.id' } },
      },
      error: null,
    })
    mockMaybeSingle.mockResolvedValue({ data: { role: 'viewer' }, error: null })

    renderWithAuth()

    await waitFor(() => {
      expect(screen.getByText('Konten Kampus')).toBeInTheDocument()
    })
    expect(screen.getByText('viewer@dreamcampus.id')).toBeInTheDocument()
    expect(screen.getByText('Viewer')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Edit Kampus' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Hapus Semua' })).not.toBeInTheDocument()
    expect(screen.getByText('No Update')).toBeInTheDocument()
    expect(screen.getByText('No Delete All')).toBeInTheDocument()
  })
})
