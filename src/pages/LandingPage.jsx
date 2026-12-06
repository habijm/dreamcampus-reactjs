import { useFeaturedCampusesQuery } from '@/hooks/useCampusQueries'
import HeroSection from '@/pages/landing/HeroSection'
import TrustedStrip from '@/pages/landing/TrustedStrip'
import StatsSection from '@/pages/landing/StatsSection'
import FeaturesSection from '@/pages/landing/FeaturesSection'
import HowItWorksSection from '@/pages/landing/HowItWorksSection'
import FeaturedCampusesSection from '@/pages/landing/FeaturedCampusesSection'
import CtaBand from '@/pages/landing/CtaBand'

export default function LandingPage() {
  const { data: campuses = [], isLoading: loading } = useFeaturedCampusesQuery()

  return (
    <div className="overflow-x-hidden">
      <HeroSection />
      <TrustedStrip campuses={campuses} />
      <StatsSection />
      <FeaturesSection />
      <HowItWorksSection />
      <FeaturedCampusesSection campuses={campuses} loading={loading} />
      <CtaBand />
    </div>
  )
}
