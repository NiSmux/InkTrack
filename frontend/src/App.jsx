import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth'
import { ToastProvider } from './components/ui'
import Layout from './components/Layout'
import Home from './pages/Home'
import { GenreBooksPage, GenresPage } from './pages/Genres'
import BooksPage from './pages/Books'
import BookDetailPage from './pages/BookDetail'
import { LoginPage, RegisterPage } from './pages/Auth'
import { AccountPage, NotFoundPage, ProfilePage } from './pages/Profile'
import AdminPage from './pages/Admin'
import ModerationPage from './pages/Moderation'

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="genres" element={<GenresPage />} />
              <Route path="genres/:genreId" element={<GenreBooksPage />} />
              <Route path="genres/:genreId/books/:bookId" element={<BookDetailPage />} />
              <Route path="books" element={<BooksPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="users/:id" element={<ProfilePage />} />
              <Route path="account" element={<AccountPage />} />
              <Route path="admin" element={<AdminPage />} />
              <Route path="moderation" element={<ModerationPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
