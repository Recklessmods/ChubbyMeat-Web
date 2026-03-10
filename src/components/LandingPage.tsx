import { useState, useEffect } from 'react';
import { Heart, MessageCircle, Users, Shield, Zap, Star, Sparkles, Ban, Infinity, Crown, Gem, Rocket, Check } from 'lucide-react';
import LegalFooter from './LegalFooter';

interface LandingPageProps {
  onGetStarted: () => void;
  onLogin: () => void;
}

export default function LandingPage({ onGetStarted, onLogin }: LandingPageProps) {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const features = [
    {
      icon: Heart,
      title: 'Body Positivity',
      description: 'Celebrate who you are. A space where chubby men, bears, and chasers are celebrated, not just accepted',
      gradient: 'from-rose-500 to-orange-500'
    },
    {
      icon: Users,
      title: 'Real Connections',
      description: 'Find genuine matches, build real friendships, and join a thriving community that gets you',
      gradient: 'from-amber-500 to-yellow-500'
    },
    {
      icon: MessageCircle,
      title: 'Gaming Culture',
      description: 'Chat with fellow gamers, find people who share your interests, and hang out in gaming rooms',
      gradient: 'from-blue-500 to-cyan-500'
    },
    {
      icon: Users,
      title: 'Community Chat Rooms',
      description: 'Join rooms for gaming, food, bears, chasers, and late-night hangouts with people who get it',
      gradient: 'from-fuchsia-500 to-pink-500'
    },
    {
      icon: Zap,
      title: 'Modern Messaging',
      description: 'Read receipts, typing indicators, reactions, and photo sharing - messaging done right',
      gradient: 'from-emerald-500 to-teal-500'
    },
    {
      icon: Shield,
      title: 'Safe & Verified',
      description: 'Age-verified community with strong safety features. Report systems and moderation you can trust',
      gradient: 'from-yellow-500 to-orange-500'
    }
  ];

  const testimonials = [
    {
      name: 'Alex M.',
      text: 'Best dating app for chubby men! Completely free with all features included. No catches, no paywalls.',
      rating: 5
    },
    {
      name: 'Jordan K.',
      text: 'Love the video call feature! Everything is free and works perfectly. Met my boyfriend here!',
      rating: 5
    },
    {
      name: 'Chris P.',
      text: 'Finally an app that celebrates who I am. The community is welcoming and the features actually work!',
      rating: 5
    }
  ];

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white overflow-hidden relative">
      <div className="fixed inset-0 opacity-40">
        <div className="absolute top-0 left-0 h-[260px] w-[260px] sm:h-[420px] sm:w-[420px] lg:h-[600px] lg:w-[600px] bg-gradient-to-br from-rose-500 via-pink-500 to-orange-500 rounded-full filter blur-3xl animate-pulse" />
        <div className="absolute top-1/4 right-0 h-[240px] w-[240px] sm:h-[360px] sm:w-[360px] lg:h-[500px] lg:w-[500px] bg-gradient-to-br from-cyan-500 via-blue-500 to-teal-500 rounded-full filter blur-3xl animate-pulse delay-1000" />
        <div className="absolute bottom-0 left-1/4 h-[260px] w-[260px] sm:h-[400px] sm:w-[400px] lg:h-[550px] lg:w-[550px] bg-gradient-to-br from-emerald-500 via-green-500 to-teal-500 rounded-full filter blur-3xl animate-pulse delay-2000" />
        <div className="absolute bottom-1/4 right-1/4 h-[220px] w-[220px] sm:h-[320px] sm:w-[320px] lg:h-[450px] lg:w-[450px] bg-gradient-to-br from-amber-500 via-yellow-500 to-orange-500 rounded-full filter blur-3xl animate-pulse" style={{ animationDelay: '1.5s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[200px] w-[200px] sm:h-[280px] sm:w-[280px] lg:h-[400px] lg:w-[400px] bg-gradient-to-br from-fuchsia-500 via-purple-500 to-pink-500 rounded-full filter blur-3xl animate-pulse" style={{ animationDelay: '0.5s' }} />
      </div>

      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-950/50 to-slate-950 pointer-events-none" />

      <nav className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/5 px-4 py-4 backdrop-blur-xl sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-rose-500 via-fuchsia-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-fuchsia-500/50 animate-pulse">
            <Users className="w-7 h-7" />
          </div>
          <span className="text-lg font-bold bg-gradient-to-r from-rose-400 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent sm:text-2xl">
            Chubby Meat
          </span>
        </div>
        <button
          onClick={onLogin}
          className="min-h-[44px] rounded-xl border border-white/20 bg-gradient-to-r from-white/10 to-white/5 px-5 py-3 text-sm font-semibold transition-all duration-300 transform backdrop-blur-sm hover:scale-105 hover:from-white/20 hover:to-white/10 sm:px-8 sm:text-base"
        >
          Login
        </button>
      </nav>

      <div className="relative z-10">
        <section className="container mx-auto px-4 py-14 text-center sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div
            className="transform transition-all duration-1000"
            style={{ transform: `translateY(${scrollY * 0.2}px)` }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 mb-8 animate-bounce">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-medium text-emerald-200">100% Free Forever</span>
            </div>

            <h1 className="mb-4 text-5xl font-black leading-tight sm:mb-6 sm:text-6xl md:text-7xl lg:text-8xl">
              <span className="bg-gradient-to-r from-rose-400 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent animate-gradient drop-shadow-2xl">
                ChubbyMeat
              </span>
            </h1>
            <p className="mb-6 text-2xl font-bold text-slate-200 sm:text-3xl md:mb-8 md:text-4xl">
              The Social App for Big Men, Bears, and Chasers
            </p>

            <p className="text-lg md:text-xl text-slate-300 max-w-3xl mx-auto mb-8 leading-relaxed">
              Real connections. Gaming hangouts. Community spaces. No judgment, no paywalls, just people who celebrate who you are.
            </p>

            <div className="mb-8 inline-flex max-w-full flex-wrap items-center justify-center gap-3 rounded-xl border-2 border-rose-500/40 bg-rose-500/20 px-4 py-3 sm:px-6">
              <Heart className="w-6 h-6 text-rose-400" />
              <span className="text-lg font-bold text-rose-300">100% Free • All Features Included • No Hidden Costs</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <button
                onClick={onGetStarted}
                className="group relative min-h-[52px] w-full overflow-hidden rounded-2xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-pink-500 px-8 py-4 text-lg font-bold text-white transition-all duration-300 shadow-2xl shadow-fuchsia-500/50 transform hover:scale-105 hover:from-rose-600 hover:via-fuchsia-600 hover:to-pink-600 hover:shadow-fuchsia-500/70 sm:w-auto sm:px-12 sm:py-6 sm:text-xl"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse" />
                <span className="relative flex items-center gap-2">
                  Get Started Free
                  <Rocket className="w-6 h-6 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </span>
              </button>
              <button className="min-h-[52px] w-full rounded-2xl border-2 border-white/30 bg-gradient-to-r from-white/10 to-white/5 px-8 py-4 text-lg font-bold text-white transition-all duration-300 transform hover:scale-105 hover:from-white/20 hover:to-white/10 backdrop-blur-sm sm:w-auto sm:px-12 sm:py-6 sm:text-xl">
                Watch Demo
              </button>
            </div>

            <div className="mt-12 flex flex-col items-center justify-center gap-4 text-slate-400 sm:mt-16 sm:flex-row sm:gap-8">
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="w-8 h-8 rounded-full bg-gradient-to-br from-rose-500 to-orange-500 border-2 border-slate-900" />
                  ))}
                </div>
                <span className="text-sm">50K+ Active Users</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                <span className="text-sm">4.9/5 Rating</span>
              </div>
            </div>
          </div>
        </section>

        <section className="container mx-auto relative px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-500/5 to-transparent pointer-events-none" />
          <h2 className="relative mb-4 text-center text-4xl font-black sm:mb-6 sm:text-5xl md:text-6xl lg:text-7xl">
            <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-teal-400 bg-clip-text text-transparent animate-gradient">
              What Makes Us Different
            </span>
          </h2>
          <p className="mb-10 text-center text-lg text-slate-400 sm:mb-16 sm:text-xl">Built for community, not just dating</p>

          <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="group relative rounded-3xl border border-white/10 bg-gradient-to-br from-white/5 to-white/10 p-6 backdrop-blur-lg transition-all duration-500 transform hover:scale-[1.02] hover:border-white/30 hover:shadow-2xl hover:shadow-rose-500/20 sm:p-8"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold mb-3">{feature.title}</h3>
                  <p className="text-slate-400 leading-relaxed">{feature.description}</p>
                  <div className={`absolute inset-0 rounded-3xl bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />
                </div>
              );
            })}
          </div>
        </section>

        <section className="container mx-auto relative px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-emerald-500/5 to-transparent pointer-events-none" />
          <h2 className="relative mb-4 text-center text-4xl font-black sm:mb-6 sm:text-5xl md:text-6xl lg:text-7xl">
            <span className="bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 bg-clip-text text-transparent animate-gradient">
              Success Stories
            </span>
          </h2>
          <p className="text-center text-slate-400 text-xl mb-16">Real connections from real people</p>

          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <div
                key={index}
                className="p-8 rounded-3xl bg-gradient-to-br from-white/5 to-white/10 backdrop-blur-lg border border-white/10 hover:border-emerald-500/30 transition-all duration-300"
              >
                <div className="flex gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-slate-300 mb-6 italic leading-relaxed">"{testimonial.text}"</p>
                <p className="font-bold text-emerald-400">{testimonial.name}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="container mx-auto px-8 py-24">
          <h2 className="text-6xl font-black text-center mb-4">
            <span className="bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 bg-clip-text text-transparent animate-gradient">
              All Features Included
            </span>
          </h2>
          <p className="text-center text-slate-400 text-xl mb-16 max-w-2xl mx-auto">
            Everything you need to find your perfect match, completely free forever
          </p>

          <div className="max-w-4xl mx-auto mb-24">
            <div className="relative rounded-3xl bg-gradient-to-br from-rose-500/10 to-orange-500/10 border-2 border-rose-500 p-12 hover:scale-105 transition-all duration-300 hover:shadow-2xl hover:shadow-rose-500/30">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-6 py-2 rounded-full bg-gradient-to-r from-rose-500 to-orange-500 text-lg font-bold">
                100% FREE FOREVER
              </div>
              <div className="w-20 h-20 mx-auto mb-8 rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center shadow-lg shadow-rose-500/50">
                <Users className="w-10 h-10" />
              </div>
              <div className="text-center mb-8">
                <div className="text-6xl font-black mb-2">$0</div>
                <div className="text-slate-300 text-xl">No hidden costs, no premium tiers</div>
              </div>
              <div className="grid md:grid-cols-2 gap-6 mb-10">
                <ul className="space-y-4">
                  <li className="flex items-start gap-3">
                    <Check className="w-6 h-6 text-rose-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-200 text-lg">Unlimited swipes & matches</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="w-6 h-6 text-rose-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-200 text-lg">Unlimited messaging</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="w-6 h-6 text-rose-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-200 text-lg">HD video calls</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="w-6 h-6 text-rose-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-200 text-lg">Voice calls</span>
                  </li>
                </ul>
                <ul className="space-y-4">
                  <li className="flex items-start gap-3">
                    <Check className="w-6 h-6 text-rose-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-200 text-lg">See who liked you</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="w-6 h-6 text-rose-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-200 text-lg">Advanced filters</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="w-6 h-6 text-rose-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-200 text-lg">Profile customization</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="w-6 h-6 text-rose-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-200 text-lg">Privacy & security</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={onGetStarted}
                className="w-full py-6 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 font-bold text-xl transition-all shadow-lg hover:shadow-xl"
              >
                Get Started Free
              </button>
            </div>
          </div>
        </section>

        <section className="container mx-auto px-8 py-24">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-pink-500 p-16 text-center mb-12">
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 border border-white/30 mb-6">
                <Sparkles className="w-5 h-5" />
                <span className="font-bold">Join Today</span>
              </div>
              <h2 className="text-5xl font-black mb-6">Ready to Find Your Match?</h2>
              <p className="text-xl mb-10 text-white/90 max-w-3xl mx-auto leading-relaxed">
                Join our welcoming community today. All features included, completely free forever.
                <span className="font-bold"> Your perfect match is waiting!</span>
              </p>
              <button
                onClick={onGetStarted}
                className="px-12 py-6 rounded-2xl bg-white text-rose-600 hover:bg-slate-100 font-bold text-xl transition-all duration-300 shadow-2xl hover:scale-105 transform"
              >
                Join Free Now
              </button>
            </div>
            <div className="absolute top-0 left-0 w-full h-full opacity-20">
              <div className="absolute top-10 left-10 w-32 h-32 bg-white rounded-full animate-ping" />
              <div className="absolute bottom-10 right-10 w-40 h-40 bg-white rounded-full animate-ping" style={{ animationDelay: '1s' }} />
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <div className="p-6 rounded-2xl bg-gradient-to-br from-white/5 to-white/10 backdrop-blur-lg border border-white/10 text-center">
              <Users className="w-12 h-12 mx-auto mb-4 text-rose-400" />
              <h3 className="font-bold text-xl mb-2">100% Free</h3>
              <p className="text-slate-400 text-sm">Create your profile and start connecting today</p>
            </div>
            <div className="p-6 rounded-2xl bg-gradient-to-br from-white/5 to-white/10 backdrop-blur-lg border border-white/10 text-center">
              <Sparkles className="w-12 h-12 mx-auto mb-4 text-fuchsia-400" />
              <h3 className="font-bold text-xl mb-2">All Features Included</h3>
              <p className="text-slate-400 text-sm">No paywalls, no premium tiers, everything unlocked</p>
            </div>
            <div className="p-6 rounded-2xl bg-gradient-to-br from-white/5 to-white/10 backdrop-blur-lg border border-white/10 text-center">
              <Infinity className="w-12 h-12 mx-auto mb-4 text-cyan-400" />
              <h3 className="font-bold text-xl mb-2">Unlimited Everything</h3>
              <p className="text-slate-400 text-sm">Swipes, matches, messages, calls - all unlimited</p>
            </div>
          </div>
        </section>

        <LegalFooter />
      </div>
    </div>
  );
}
