import React from 'react';
import { audioService } from '../../services/audioService';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent';
}

export const Button: React.FC<ButtonProps> = ({ children, className = '', variant = 'primary', onClick, ...props }) => {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    audioService.playClick();
    if (onClick) onClick(e);
  };

  const baseStyles = "relative overflow-hidden font-display uppercase tracking-widest text-sm font-bold py-3 px-6 rounded-lg transition-all duration-300 silver-glow active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-slate-900 text-white border border-gray-400 hover:bg-slate-800",
    secondary: "bg-transparent text-gray-300 border border-gray-600 hover:bg-slate-800 hover:text-white",
    accent: "bg-gradient-to-r from-yellow-600 to-yellow-500 text-black border-none hover:from-yellow-500 hover:to-yellow-400 shadow-[0_0_15px_rgba(234,179,8,0.4)]"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${className}`} 
      onClick={handleClick}
      {...props}
    >
      {children}
    </button>
  );
};

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input: React.FC<InputProps> = ({ label, className = '', ...props }) => {
  return (
    <div className="mb-4 w-full">
      {label && <label className="block text-gray-400 text-xs uppercase tracking-wider mb-2 font-display">{label}</label>}
      <input 
        className={`w-full bg-slate-800/50 border border-gray-600 rounded p-3 text-white focus:outline-none focus:border-gray-300 focus:shadow-[0_0_10px_rgba(192,192,192,0.2)] transition-all font-mono ${className}`}
        {...props}
      />
    </div>
  );
};

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => {
  return (
    <div className={`bg-slate-900/80 backdrop-blur-md silver-border rounded-xl p-6 shadow-2xl ${className}`}>
      {children}
    </div>
  );
};
