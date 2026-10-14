import { BrowserRouter, Routes, Route } from 'react-router-dom'
import HomePortal from '../components/HomePortal'
import AboutPage from '../components/about/AboutPage'
import VerifyPage from '../components/verification/VerifyPage'
import PublicBusinessProfile from '../components/public/PublicBusinessProfile'

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePortal {...({} as any)} />} />
        <Route path="/about" element={<AboutPage {...({} as any)} />} />
        <Route path="/verify" element={<VerifyPage {...({} as any)} />} />
        <Route path="/verify/:id" element={<VerifyPage {...({} as any)} />} />
        <Route path="/business/:id" element={<PublicBusinessProfile {...({} as any)} />} />
      </Routes>
    </BrowserRouter>
  )
}
