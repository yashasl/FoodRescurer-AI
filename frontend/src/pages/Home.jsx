import { Link } from 'react-router-dom';
import {
  Leaf, UtensilsCrossed, Building2, ShoppingBag, Truck,
  Zap, MapPin, MessageCircle, Shield, TrendingUp,
  ChevronRight, Star, Clock, CheckCircle, ArrowRight
} from 'lucide-react';

const stats = [
  { value: 'Zero Waste', label: 'Mission', icon: Leaf, color: 'text-green-600' },
  { value: 'Real-time', label: 'AI Matching', icon: UtensilsCrossed, color: 'text-orange-600' },
  { value: 'Live Maps', label: 'Pickup Tracking', icon: Building2, color: 'text-blue-600' },
  { value: 'Free', label: 'For NGOs', icon: TrendingUp, color: 'text-teal-600' },
];

const roles = [
  {
    icon: UtensilsCrossed,
    title: 'Restaurant / Hotel',
    subtitle: 'You are a Donor',
    description: 'You have surplus food after service. Post it in 30 seconds — donate free to NGOs or sell at discount to customers. AI tells you urgency, safety risk, and recommended action.',
    features: ['Post surplus in seconds', 'AI Cook Planner before service', 'Chat with delivery partners', 'Track donations & impact'],
    cta: 'Post Surplus Food',
    href: '/register',
    color: 'border-green-200 bg-green-50',
    btnColor: 'bg-green-600 hover:bg-green-700',
    iconBg: 'bg-green-100 text-green-700',
    badge: 'DONOR',
    badgeColor: 'bg-green-100 text-green-800',
  },
  {
    icon: Building2,
    title: 'NGO / Food Bank',
    subtitle: 'You are a Receiver',
    description: 'You distribute food to people in need — homeless shelters, disaster relief, community kitchens. Browse free donations live, accept AI-matched food, coordinate pickups.',
    features: ['Live donation feed from restaurants', 'AI-matched food requests', 'Map view of nearby donors', 'Chat with donors before accepting'],
    cta: 'Find Free Food',
    href: '/register',
    color: 'border-blue-200 bg-blue-50',
    btnColor: 'bg-blue-600 hover:bg-blue-700',
    iconBg: 'bg-blue-100 text-blue-700',
    badge: 'RECEIVER',
    badgeColor: 'bg-blue-100 text-blue-800',
  },
  {
    icon: ShoppingBag,
    title: 'Individual Customer',
    subtitle: 'You are a Customer',
    description: 'Buy freshly prepared surplus food from nearby restaurants at discounted prices. Great food, less waste, and you save money. Browse the live marketplace and order instantly.',
    features: ['Live surplus marketplace', 'Up to 70% off restaurant prices', 'Map view of nearby food', 'Chat with the restaurant'],
    cta: 'Browse Marketplace',
    href: '/register',
    color: 'border-purple-200 bg-purple-50',
    btnColor: 'bg-purple-600 hover:bg-purple-700',
    iconBg: 'bg-purple-100 text-purple-700',
    badge: 'CUSTOMER',
    badgeColor: 'bg-purple-100 text-purple-800',
  },
  {
    icon: Truck,
    title: 'Delivery Partner',
    subtitle: 'You are a Delivery Partner',
    description: 'Pick up surplus food from restaurants and deliver it to NGOs or customers. See available jobs, distances, urgency levels, and earn by reducing food waste.',
    features: ['See available pickup jobs', 'Route map for every delivery', 'Chat with donor & receiver', 'Track completed deliveries'],
    cta: 'Start Delivering',
    href: '/register',
    color: 'border-orange-200 bg-orange-50',
    btnColor: 'bg-orange-500 hover:bg-orange-600',
    iconBg: 'bg-orange-100 text-orange-700',
    badge: 'DELIVERY',
    badgeColor: 'bg-orange-100 text-orange-800',
  },
];

const howItWorks = [
  { step: '01', title: 'Restaurant posts surplus', desc: 'After service ends, list leftover food in 30 seconds. AI instantly checks urgency and safety.', icon: UtensilsCrossed, color: 'bg-green-100 text-green-700' },
  { step: '02', title: 'AI matches & notifies', desc: 'Our matching engine scores every NGO and customer against the listing — distance, quantity, urgency, reliability.', icon: Zap, color: 'bg-yellow-100 text-yellow-700' },
  { step: '03', title: 'NGO or customer selects', desc: 'Receivers browse the live feed and accept with one click. Customers buy from the marketplace. Both can chat with the donor.', icon: CheckCircle, color: 'bg-blue-100 text-blue-700' },
  { step: '04', title: 'Delivery picks up & drops', desc: 'A delivery partner accepts the job, collects from the restaurant, and delivers to the NGO or customer.', icon: Truck, color: 'bg-orange-100 text-orange-700' },
  { step: '05', title: 'Impact is recorded', desc: 'Every rescue is logged: servings saved, kg of waste avoided, CO₂ equivalent, people served.', icon: TrendingUp, color: 'bg-teal-100 text-teal-700' },
];

const features = [
  { icon: Zap,            title: 'Live food feed',        desc: 'Listings refresh every 20 seconds. New food highlighted in real time.' },
  { icon: MapPin,         title: 'Leaflet maps',          desc: 'See restaurant locations, pickup routes, and distance to every listing on OpenStreetMap.' },
  { icon: MessageCircle, title: 'Real-time chat',         desc: 'Chat between restaurant ↔ delivery partner ↔ NGO / customer via Socket.IO.' },
  { icon: Shield,         title: 'AI safety advisory',    desc: 'Every listing gets an AI safety assessment: LOW / MODERATE / HIGHER risk — never a false guarantee.' },
  { icon: Clock,          title: 'Urgency detection',     desc: 'CRITICAL, URGENT, NORMAL badges — automatically calculated from food age and deadline.' },
  { icon: Star,           title: 'Reliability scoring',   desc: 'Donors and receivers are scored on completion rate. AI uses this in matching.' },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      {/* ── Navbar ── */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-green-600 p-1.5 rounded-lg">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-gray-900 text-lg">FoodRescue <span className="text-green-600">AI</span></span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm text-gray-600 hover:text-gray-900 font-medium transition">Sign in</Link>
            <Link to="/register" className="bg-green-600 hover:bg-green-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition shadow-sm">
              Get started
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 pt-20 pb-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-green-100 text-green-800 text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
            <Zap className="w-3.5 h-3.5" /> AI-Powered · Real-time · Zero Waste
          </div>
          <h1 className="text-5xl sm:text-6xl font-extrabold text-gray-900 leading-tight mb-6">
            Food that would be wasted<br />
            <span className="text-green-600">rescued in minutes</span>
          </h1>
          <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed">
            FoodRescue AI connects restaurants with surplus food to NGOs, food banks, and customers —
            using Llama AI for smart matching, real-time chat, and live maps.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link to="/register"
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-8 py-4 rounded-2xl font-bold text-base transition shadow-lg shadow-green-200">
              Get started free <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/login"
              className="flex items-center gap-2 border-2 border-gray-200 hover:border-gray-300 text-gray-700 px-8 py-4 rounded-2xl font-semibold text-base transition">
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="py-14 px-4 bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map(s => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="text-center">
                  <Icon className={`w-7 h-7 mx-auto mb-2 ${s.color}`} />
                  <p className="text-3xl font-extrabold text-gray-900">{s.value}</p>
                  <p className="text-sm text-gray-500 mt-1">{s.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Who is this for ── */}
      <section className="py-20 px-4 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">Who is FoodRescue AI for?</h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto">
              One platform, four roles — every stakeholder in the food rescue chain has their own tailored dashboard.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {roles.map(r => {
              const Icon = r.icon;
              return (
                <div key={r.badge} className={`rounded-2xl border-2 p-6 ${r.color}`}>
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${r.iconBg}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${r.badgeColor}`}>{r.badge}</span>
                  </div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{r.subtitle}</p>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{r.title}</h3>
                  <p className="text-sm text-gray-600 mb-4 leading-relaxed">{r.description}</p>
                  <ul className="space-y-1.5 mb-5">
                    {r.features.map(f => (
                      <li key={f} className="flex items-center gap-2 text-sm text-gray-700">
                        <CheckCircle className="w-4 h-4 text-green-500 shrink-0" /> {f}
                      </li>
                    ))}
                  </ul>
                  <Link to={r.href}
                    className={`inline-flex items-center gap-2 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition ${r.btnColor}`}>
                    {r.cta} <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">How it works</h2>
            <p className="text-gray-500 text-lg">From surplus to rescued in under 30 minutes.</p>
          </div>
          <div className="space-y-6">
            {howItWorks.map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={s.step} className="flex items-start gap-5">
                  <div className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${s.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1 pt-1">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="text-xs font-bold text-gray-400 tracking-widest">{s.step}</span>
                      <h3 className="font-bold text-gray-900">{s.title}</h3>
                    </div>
                    <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
                  </div>
                  {i < howItWorks.length - 1 && (
                    <div className="hidden md:block w-px h-8 bg-gray-200 ml-6 mt-12 absolute" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Platform features ── */}
      <section className="py-20 px-4 bg-gradient-to-br from-green-50 to-teal-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">Built for real-world food rescue</h2>
            <p className="text-gray-500 text-lg">Every feature designed to handle the messy reality of perishable food logistics.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map(f => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition">
                  <div className="w-10 h-10 bg-green-50 text-green-600 rounded-xl flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2">{f.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Customer perspective highlight ── */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-purple-100 text-purple-800 text-xs font-bold px-3 py-1.5 rounded-full mb-5">
                <ShoppingBag className="w-3.5 h-3.5" /> FOR CUSTOMERS
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-5">
                Great restaurant food.<br />
                <span className="text-purple-600">Fraction of the price.</span>
              </h2>
              <p className="text-gray-500 text-lg mb-6 leading-relaxed">
                Restaurants and hotels prepare more food than they serve. Instead of throwing it away,
                they list it on FoodRescue AI. You buy it at up to 70% off — fresh, safe, and delivered.
              </p>
              <ul className="space-y-3 mb-8">
                {[
                  'Browse live surplus from restaurants near you',
                  'Filter by food type, price, and distance',
                  'See the map — find the closest pickup',
                  'Chat with the restaurant before ordering',
                  'AI safety rating on every item',
                  'No subscription — just buy what you want',
                ].map(item => (
                  <li key={item} className="flex items-center gap-3 text-gray-700 text-sm">
                    <CheckCircle className="w-4 h-4 text-purple-500 shrink-0" /> {item}
                  </li>
                ))}
              </ul>
              <Link to="/register"
                className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-semibold transition">
                Browse the marketplace <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="space-y-4">
              {[
                { step: '1', title: 'Sign up as a Customer', desc: 'Create your free account in under a minute.' },
                { step: '2', title: 'Browse live listings', desc: 'See surplus food available near you right now — updated in real time.' },
                { step: '3', title: 'Order & pick up', desc: 'Buy at a discount, see the map, chat with the restaurant, and collect.' },
              ].map(s => (
                <div key={s.step} className="flex items-start gap-4 bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 font-extrabold text-sm flex items-center justify-center shrink-0">{s.step}</div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{s.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 px-4 bg-gradient-to-br from-green-600 to-teal-600">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-5">
            Join the food rescue movement
          </h2>
          <p className="text-green-100 text-lg mb-8 leading-relaxed">
            Whether you're a restaurant with surplus, an NGO distributing meals, a customer looking for a deal,
            or a delivery partner — there's a dashboard built exactly for you.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link to="/register"
              className="flex items-center gap-2 bg-white text-green-700 hover:bg-green-50 px-8 py-4 rounded-2xl font-bold text-base transition shadow-lg">
              Create free account <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/login"
              className="flex items-center gap-2 border-2 border-white/40 hover:border-white text-white px-8 py-4 rounded-2xl font-semibold text-base transition">
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-gray-900 text-gray-400 py-10 px-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="bg-green-600 p-1.5 rounded-lg">
              <Leaf className="w-4 h-4 text-white" />
            </div>
            <span className="text-white font-bold">FoodRescue AI</span>
          </div>
          <p className="text-sm">Food safety assessments are advisory only · Always inspect food before acceptance</p>
          <div className="flex gap-4 text-sm">
            <Link to="/login" className="hover:text-white transition">Sign in</Link>
            <Link to="/register" className="hover:text-white transition">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
