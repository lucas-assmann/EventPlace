import { Header } from '@/components/header'
import { lazy, Suspense } from 'react'
import { Outlet, Route, Routes } from 'react-router-dom'
import { Footer } from './components/footer'
import { PrivateRoute } from './components/private-route'
import { Home } from './pages/home'
import { Login } from './pages/login'
import { NotFound } from './pages/not-found'

// Cada página vira um arquivo JS próprio, baixado só quando a rota abre.
const AllEvents = lazy(() => import('./pages/all-event').then((m) => ({ default: m.AllEvents })))
const CheckInPage = lazy(() => import('./pages/check-in').then((m) => ({ default: m.CheckInPage })))
const EmailVerified = lazy(() => import('./pages/confirm-email').then((m) => ({ default: m.EmailVerified })))
const EditProfile = lazy(() => import('./pages/edit-profile').then((m) => ({ default: m.EditProfile })))
const EditEvent = lazy(() => import('./pages/edit-event').then((m) => ({ default: m.EditEvent })))
const EventPage = lazy(() => import('./pages/event').then((m) => ({ default: m.EventPage })))
const EventCheckinsPage = lazy(() => import('./pages/event-checkin').then((m) => ({ default: m.EventCheckinsPage })))
const LocalEvent = lazy(() => import('./pages/local').then((m) => ({ default: m.LocalEvent })))
const MyEvent = lazy(() => import('./pages/my-event').then((m) => ({ default: m.MyEvent })))
const NewEvent = lazy(() => import('./pages/new-event').then((m) => ({ default: m.NewEvent })))
const PaymentPage = lazy(() => import('./pages/payment').then((m) => ({ default: m.PaymentPage })))
const PaymentConfirm = lazy(() => import('./pages/payment-confirm').then((m) => ({ default: m.PaymentConfirm })))
const Profile = lazy(() => import('./pages/profile').then((m) => ({ default: m.Profile })))
const Register = lazy(() => import('./pages/register').then((m) => ({ default: m.Register })))
const TicketsPage = lazy(() => import('./pages/ticket').then((m) => ({ default: m.TicketsPage })))
const UpdatePasswordPage = lazy(() => import('./pages/update-password').then((m) => ({ default: m.UpdatePasswordPage })))
const VerifyCode = lazy(() => import('./pages/verify-code').then((m) => ({ default: m.VerifyCode })))

function PageFallback() {
  return <div className="flex min-h-[50vh] items-center justify-center text-sm text-white/40">Carregando...</div>
}

function RootLayout() {
  return (
    <div className="flex min-h-svh flex-col bg-zinc-950 px-4">
      <Header />
      <main className="flex-1">
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}

function AuthLayout() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Outlet />
    </Suspense>
  )
}

export function App() {
  return (
    <Routes>
      <Route element={<PrivateRoute />}>
        <Route element={<RootLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/ticket" element={<TicketsPage />} />
          <Route path="/event/:id" element={<EventPage />} />
          <Route path="/event/:id/edit" element={<EditEvent />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
          <Route path="/local" element={<LocalEvent />} />
          <Route path="/eventos" element={<AllEvents />} />
          <Route path="/new-event" element={<NewEvent />} />
          <Route path="/edit-profile" element={<EditProfile />} />
          <Route path="/profile/password" element={<UpdatePasswordPage />} />
          <Route path="/payment/:ticketId" element={<PaymentPage />} />
          <Route path="/payment/confirm" element={<PaymentConfirm />} />
          <Route path="/my/event" element={<MyEvent />} />
          <Route path="/checkin/:eventId" element={<CheckInPage />} />
          <Route path="/event/checkins/:eventId" element={<EventCheckinsPage />} />
          <Route path="/ticket/check-in/:eventId" element={<CheckInPage />} />
        </Route>
      </Route>

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-code" element={<VerifyCode />} />
        <Route path="*" element={<NotFound />} />
        <Route path="/confirm-email" element={<EmailVerified />} />
      </Route>
    </Routes>
  )
}
