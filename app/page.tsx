import "swiper/css";
import { NormalPage } from "@/source/components/reusable/SimplePages";
import WelcomeHero from "@/source/components/home/WelcomeHero";
import FeaturedBooks from "@/source/components/home/FeaturedBooks";
import HowItWorks from "@/source/components/home/HowItWorks";
import NewArrivals from "@/source/components/home/NewArrivals";
import WhyChooseUS from "@/source/components/home/WhyChooseUS";
import AuthorsCTA from "@/source/components/home/AuthorsCTA";
import ClosingCTA from "@/source/components/home/ClosingCTA";

export default function Home() {
  return (
    <NormalPage useStart>
      <WelcomeHero />
      <FeaturedBooks />
      <HowItWorks />
      <NewArrivals />
      <WhyChooseUS />
      <AuthorsCTA />
      <ClosingCTA />
    </NormalPage>
  );
}
