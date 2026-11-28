import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import Features from '../components/Features'
import Parents from '../components/Parents'
import Teachers from '../components/Teachers'
import Footer from '../components/Footer'

function LandingPage() {
  return (
    <div className="landing-page">
      <Navbar />

      <main>
        <Hero />
        <Features />
        <Parents />
        <Teachers />
      </main>

      <Footer />
    </div>
  )
}

export default LandingPage