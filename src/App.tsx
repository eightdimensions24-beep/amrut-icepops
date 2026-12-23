import Header from './components/Header';
// Mascot (Chuski) is switched off: see SHOW_MASCOT in src/lib/mascot.ts.
import Hero from './components/Hero';
import Story from './components/Story';
import FlavourExplorer from './components/FlavourExplorer';
import MixedPack from './components/MixedPack';
import Delivery from './components/Delivery';
import Faq from './components/Faq';
import StructuredData from './components/StructuredData';
import Footer from './components/Footer';
import MobileOrderBar from './components/MobileOrderBar';
import Experience3D from './components/Experience3D';
import { InkDefs } from './components/Doodles';

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Experience3D />
      <InkDefs />
      <Header />
      <main id="main">
        <Hero />
        <Story />
        <FlavourExplorer />
        <Delivery />
        <MixedPack />
        <Faq />
      </main>
      <Footer />
      <MobileOrderBar />
      <StructuredData />
    </>
  );
}
