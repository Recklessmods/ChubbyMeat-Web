import { Award, TrendingUp, Server, Sliders, Sparkles, Target, Shield, Zap, Wand2, User, MessageSquare } from 'lucide-react';
import { CONTACT_EMAIL } from '../config/api';

export default function FutureFeatures() {
  const features = [
    {
      icon: Award,
      title: 'Badges & Achievements',
      description: 'Earn exclusive badges for your profile by completing challenges and reaching milestones',
      color: 'from-yellow-500 to-amber-500',
      bgColor: 'from-yellow-500/10 to-amber-500/10',
      borderColor: 'border-yellow-500/20'
    },
    {
      icon: TrendingUp,
      title: 'Points & Rewards System',
      description: 'Collect points for activity and unlock premium features, special perks, and exclusive content',
      color: 'from-green-500 to-emerald-500',
      bgColor: 'from-green-500/10 to-emerald-500/10',
      borderColor: 'border-green-500/20'
    },
    {
      icon: Server,
      title: 'ChubbyMeat Servers',
      description: 'Create and manage your own community servers with custom channels, roles, and permissions',
      color: 'from-blue-500 to-cyan-500',
      bgColor: 'from-blue-500/10 to-cyan-500/10',
      borderColor: 'border-blue-500/20'
    },
    {
      icon: Sliders,
      title: 'Advanced Settings',
      description: 'Fine-tune your experience with expanded customization options, filters, and preferences',
      color: 'from-purple-500 to-fuchsia-500',
      bgColor: 'from-purple-500/10 to-fuchsia-500/10',
      borderColor: 'border-purple-500/20'
    },
    {
      icon: Shield,
      title: 'Enhanced Security',
      description: 'Two-factor authentication, verified badges, and advanced privacy controls',
      color: 'from-red-500 to-rose-500',
      bgColor: 'from-red-500/10 to-rose-500/10',
      borderColor: 'border-red-500/20'
    },
    {
      icon: Zap,
      title: 'Live Events',
      description: 'Participate in community events, contests, and exclusive live streams',
      color: 'from-orange-500 to-amber-500',
      bgColor: 'from-orange-500/10 to-amber-500/10',
      borderColor: 'border-orange-500/20'
    },
    {
      icon: Target,
      title: 'Advanced Matching',
      description: 'AI-powered matching algorithms to help you find the most compatible connections',
      color: 'from-pink-500 to-rose-500',
      bgColor: 'from-pink-500/10 to-rose-500/10',
      borderColor: 'border-pink-500/20'
    },
    {
      icon: Wand2,
      title: 'Profile Animations',
      description: 'Animated profile frames, custom backgrounds, and dynamic effects like Steam and Discord',
      color: 'from-violet-500 to-purple-500',
      bgColor: 'from-violet-500/10 to-purple-500/10',
      borderColor: 'border-violet-500/20'
    },
    {
      icon: MessageSquare,
      title: 'Message Animations',
      description: 'Animated stickers, emoji reactions with effects, and custom chat themes',
      color: 'from-indigo-500 to-blue-500',
      bgColor: 'from-indigo-500/10 to-blue-500/10',
      borderColor: 'border-indigo-500/20'
    },
    {
      icon: Sparkles,
      title: 'And Much More...',
      description: 'We have tons of exciting features in development. Share your ideas with us!',
      color: 'from-cyan-500 to-teal-500',
      bgColor: 'from-cyan-500/10 to-teal-500/10',
      borderColor: 'border-cyan-500/20'
    }
  ];

  return (
    <div className="h-full overflow-auto p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <div className="relative inline-block mb-6">
            <div className="absolute inset-0 bg-gradient-to-br from-rose-500 via-fuchsia-500 to-pink-500 rounded-full blur-3xl opacity-20 animate-pulse" />
            <div className="relative w-20 h-20 mx-auto bg-gradient-to-br from-rose-500 via-fuchsia-500 to-pink-500 rounded-3xl flex items-center justify-center shadow-2xl shadow-fuchsia-500/50">
              <Sparkles className="w-10 h-10 text-white" />
            </div>
          </div>

          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-rose-400 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent">
            Coming Soon
          </h1>
          <p className="text-lg dark:text-slate-400 text-gray-600 max-w-2xl mx-auto">
            We're constantly working on new features to make your experience better. Here's what's on the horizon.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={index}
                className={`group relative p-6 rounded-2xl bg-gradient-to-br ${feature.bgColor} border ${feature.borderColor} backdrop-blur-lg hover:scale-105 transition-all duration-500 cursor-pointer overflow-hidden`}
                style={{
                  animation: `fadeInUp 0.6s ease-out ${index * 0.1}s both`
                }}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />

                <div className="absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-br opacity-20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" style={{
                  background: `linear-gradient(to bottom right, var(--tw-gradient-stops))`
                }} />

                <div className="relative flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center flex-shrink-0 shadow-lg transform group-hover:rotate-12 group-hover:scale-110 transition-all duration-500`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className={`text-xl font-bold mb-2 bg-gradient-to-r ${feature.color} bg-clip-text text-transparent group-hover:scale-105 transition-transform duration-300 origin-left`}>
                      {feature.title}
                    </h3>
                    <p className="text-sm dark:text-slate-400 text-gray-600 leading-relaxed group-hover:text-slate-300 transition-colors duration-300">
                      {feature.description}
                    </p>
                  </div>
                </div>

                <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <Sparkles className="w-4 h-4 text-white animate-pulse" />
                </div>
              </div>
            );
          })}
        </div>

        <div className="relative p-8 rounded-2xl bg-gradient-to-br from-white/5 to-white/10 border border-white/10 backdrop-blur-lg text-center overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-gradient-to-br from-cyan-500/20 via-blue-500/20 to-purple-500/20 rounded-full blur-3xl opacity-50 group-hover:scale-150 transition-transform duration-1000" />

          <div className="relative">
            <h2 className="text-2xl font-bold mb-3 bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent animate-scale-in">
              Have Your Own Ideas?
            </h2>
            <p className="text-lg dark:text-slate-300 text-gray-700 mb-4">
              We'd love to hear your suggestions! Help shape the future of ChubbyMeat.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white font-semibold transition-all shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 hover:scale-110 transform duration-300"
            >
              <Sparkles className="w-5 h-5 animate-pulse" />
              Submit Your Ideas
            </a>
            <p className="text-sm dark:text-slate-400 text-gray-600 mt-3">
              Contributors get credited on our site!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
