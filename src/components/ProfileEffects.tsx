interface ProfileEffectsProps {
  effectData: any;
  children: React.ReactNode;
}

export default function ProfileEffects({ effectData, children }: ProfileEffectsProps) {
  if (!effectData) return <>{children}</>;

  const renderEffect = () => {
    if (effectData.type === 'floating' && effectData.icon === 'heart') {
      return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="absolute text-2xl animate-float-up"
              style={{
                left: `${10 + i * 12}%`,
                animationDelay: `${i * 0.8}s`,
                animationDuration: `${3 + Math.random() * 2}s`,
              }}
            >
              ❤️
            </div>
          ))}
        </div>
      );
    }

    if (effectData.type === 'sparkle') {
      return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {[...Array(15)].map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 rounded-full animate-sparkle"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                backgroundColor: effectData.color || '#fbbf24',
                animationDelay: `${Math.random() * 2}s`,
              }}
            />
          ))}
        </div>
      );
    }

    if (effectData.type === 'confetti') {
      return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-4 animate-confetti"
              style={{
                left: `${Math.random() * 100}%`,
                backgroundColor: effectData.colors[i % effectData.colors.length],
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${2 + Math.random() * 2}s`,
              }}
            />
          ))}
        </div>
      );
    }

    if (effectData.type === 'falling' && effectData.icon === 'snowflake') {
      return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="absolute text-xl animate-snow"
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 5}s`,
                animationDuration: `${4 + Math.random() * 3}s`,
                color: effectData.color || '#dbeafe',
              }}
            >
              ❄️
            </div>
          ))}
        </div>
      );
    }

    return null;
  };

  return (
    <div className="relative">
      {renderEffect()}
      {children}
    </div>
  );
}
