import { BrowserRouter, Navigate, Route, Routes, Outlet } from 'react-router-dom'
import AppShell from './components/AppShell'
import AdminLayout from './components/admin/AdminLayout'
import ProtectedRoute from './components/ProtectedRoute'
import Toast from './components/Toast'
import { AuthProvider } from './context/AuthContext'
import Auth from './pages/Auth'
import Browse from './pages/Browse'
import ListingDetail from './pages/ListingDetail'
import ListingForm from './pages/ListingForm'
import MyListings from './pages/MyListings'
import NotFound from './pages/NotFound'
import Orders from './pages/Orders'
import PasswordReset from './pages/PasswordReset'
import WalletPage from './pages/Wallet'
import AdminAuditLogs from './pages/admin/AdminAuditLogs'
import AdminComments from './pages/admin/AdminComments'
import AdminListings from './pages/admin/AdminListings'
import AdminOrders from './pages/admin/AdminOrders'
import AdminOverview from './pages/admin/AdminOverview'
import AdminReports from './pages/admin/AdminReports'
import AdminUsers from './pages/admin/AdminUsers'
import AdminWallets from './pages/admin/AdminWallets'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<AppShell><Outlet /></AppShell>}>
            <Route path="/" element={<Browse />} />
            <Route path="/login" element={<Auth />} />
            <Route path="/register" element={<Auth />} />
            <Route path="/forgot-password" element={<PasswordReset />} />
            <Route path="/reset-password" element={<PasswordReset />} />
            <Route path="/listings/:id" element={<ListingDetail />} />
            <Route
              path="/sell"
              element={
                <ProtectedRoute>
                  <ListingForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/sell/:id"
              element={
                <ProtectedRoute>
                  <ListingForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-listings"
              element={
                <ProtectedRoute>
                  <MyListings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders"
              element={
                <ProtectedRoute>
                  <Orders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/wallet"
              element={
                <ProtectedRoute>
                  <WalletPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/admin/overview" replace />} />
            <Route path="overview" element={<AdminOverview />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="listings" element={<AdminListings />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="comments" element={<AdminComments />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="wallets" element={<AdminWallets />} />
            <Route path="audit-logs" element={<AdminAuditLogs />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
        <Toast />
      </AuthProvider>
    </BrowserRouter>
  )
}
