import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Hero from '../components/marketing/Hero.jsx';
import { Benefits, FinalCta, HowItWorks, JobsPreview } from '../components/marketing/Sections.jsx';
import StudentDeals from '../components/student-shop/StudentDeals.jsx';
import Accommodation from './Accommodation.jsx';

export default function Home() {
  const { hash } = useLocation();

  // React Router doesn't scroll to #anchors by itself.
  useEffect(() => {
    if (!hash) return;
    const id = setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 60);
    return () => clearTimeout(id);
  }, [hash]);

  return (
    <>
      <Hero />
      <JobsPreview />
      <HowItWorks />


<StudentDeals variant="landing" />
<Accommodation />
      <Benefits />
      <FinalCta />
    </>
  );
}
