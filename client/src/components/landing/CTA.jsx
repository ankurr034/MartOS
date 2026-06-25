import { ArrowRight } from 'lucide-react';
import Container from '../ui/Container.jsx';
import Button from '../ui/Button.jsx';

// Closing conversion band before the footer.
export default function CTA() {
  return (
    <section className="py-20">
      <Container>
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 px-8 py-14 text-center shadow-lift sm:px-16">
          <h2 className="text-3xl text-white sm:text-4xl">
            Truly, an ERP unlike any other for your shop
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-brand-100">
            Join shop owners modernising their counter with MartOS. Set up in
            minutes, no hardware required.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button to="/register" variant="white" size="lg">
              Start your free trial <ArrowRight size={18} />
            </Button>
            <Button href="#pricing" variant="ghost" size="lg" className="!text-white hover:!text-brand-100">
              View pricing
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
