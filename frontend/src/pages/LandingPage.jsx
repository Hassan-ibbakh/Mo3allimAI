import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import Features from '../components/Features'
import HowItWorks from '../components/HowItWorks'
import Parents from '../components/Parents'
import Teachers from '../components/Teachers'
import Team from '../components/Team'
import Footer from '../components/Footer'

function LandingPage() {
  return (
    <div className="landing-page">
      <Navbar />

      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <Parents />
        <Teachers />
        <Team />
      </main>

      <Footer />
    </div>
  )
}

export default LandingPage