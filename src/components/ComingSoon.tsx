import { Video } from 'lucide-react';

interface ComingSoonProps {
  feature: 'calls';
}

export default function ComingSoon({ feature }: ComingSoonProps) {
  const Icon = Video;
  const title = 'Video & Voice Calls';
  const description = 'Connect with your friends through high-quality video and voice calls';

  return (
    <div className="h-full flex items-center justify-center p-8">
      <div className="max-w-md w-full text-center">
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-full blur-3xl opacity-20 animate-pulse" />
          <div className="relative w-32 h-32 mx-auto bg-gradient-to-br from-cyan-500 to-blue-500 rounded-3xl flex items-center justify-center shadow-2xl shadow-cyan-500/50">
            <Icon className="w-16 h-16 text-white" />
          </div>
        </div>

        <h2 className="text-4xl font-bold mb-4 bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
          {title}
        </h2>

        <p className="text-lg dark:text-slate-400 text-gray-600 mb-8 leading-relaxed">
          {description}
        </p>

        <div className="inline-block px-8 py-4 rounded-2xl bg-gradient-to-br from-white/10 to-white/5 border border-white/20 backdrop-blur-lg">
          <p className="text-2xl font-bold bg-gradient-to-r from-rose-400 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent">
            Coming Soon
          </p>
          <p className="text-sm dark:text-slate-400 text-gray-600 mt-2">
            We're working hard to bring this feature to you
          </p>
        </div>

        <div className="mt-12 grid grid-cols-3 gap-6 text-center">
          <div className="p-4 rounded-xl bg-gradient-to-br from-white/5 to-white/10 border border-white/10">
            <div className="text-2xl font-bold text-cyan-400 mb-1">HD</div>
            <div className="text-xs dark:text-slate-400 text-gray-600">Quality</div>
          </div>
          <div className="p-4 rounded-xl bg-gradient-to-br from-white/5 to-white/10 border border-white/10">
            <div className="text-2xl font-bold text-blue-400 mb-1">Secure</div>
            <div className="text-xs dark:text-slate-400 text-gray-600">End-to-End</div>
          </div>
          <div className="p-4 rounded-xl bg-gradient-to-br from-white/5 to-white/10 border border-white/10">
            <div className="text-2xl font-bold text-purple-400 mb-1">Fast</div>
            <div className="text-xs dark:text-slate-400 text-gray-600">Low Latency</div>
          </div>
        </div>
      </div>
    </div>
  );
}
