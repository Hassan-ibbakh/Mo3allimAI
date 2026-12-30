import { BrowserRouter, Routes, Route } from 'react-router-dom'

import LandingPage from './pages/LandingPage'
import ChatbotPage from './pages/ChatbotPage'
import Login from './pages/Login'
import Register from './pages/Register'
import ProfileChoice from './pages/ProfileChoice'
import NotFound from './pages/NotFound'

function App() {
  return (
    <BrowserRouter basename="/app">
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/chatbot" element={<ChatbotPage />} />
        <Route path="/student" element={<ChatbotPage profile="learner" />} />
        <Route path="/teacher" element={<ChatbotPage profile="teacher" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/profile" element={<ProfileChoice />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App