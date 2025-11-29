import React from 'react';

const Background: React.FC = () => {
  const wheels = Array.from({ length: 15 });

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-black">
      {wheels.map((_, i) => (
        <div
          key={i}
          className="absolute text-slate-700 opacity-10"
          style={{
            left: `${Math.random() * 100}%`,
            animation: `floatUp ${10 + Math.random() * 20}s linear infinite`,
            animationDelay: `${Math.random() * 10}s`,
            fontSize: `${20 + Math.random() * 60}px`
          }}
        >
          <i className="fas fa-dharmachakra"></i> {/* Wheel icon */}
        </div>
      ))}
      <div className="absolute bottom-0 left-0 w-full h-1/3 bg-gradient-to-t from-black to-transparent"></div>
    </div>
  );
};

export default Background;