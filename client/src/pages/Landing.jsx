import Navbar from '../components/landing/Navbar.jsx';
import Hero from '../components/landing/Hero.jsx';
import ValueProps from '../components/landing/ValueProps.jsx';
import ModulesGrid from '../components/landing/ModulesGrid.jsx';
import Verticals from '../components/landing/Verticals.jsx';
import Stats from '../components/landing/Stats.jsx';
import Pricing from '../components/landing/Pricing.jsx';
import CTA from '../components/landing/CTA.jsx';
import Footer from '../components/landing/Footer.jsx';

// The public marketing homepage — Zoho-ERP-style, top to bottom.
export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <Hero />
        <ValueProps />
        <ModulesGrid />
        <Verticals />
        <Stats />
        <Pricing />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
