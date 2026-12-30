import React from "react";

interface InputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

const Input: React.FC<InputProps> = ({
  value,
  onChange,
  placeholder,
  className = "",
  disabled = false,
}) => {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      className={`w-full rounded-lg border border-slate-300/50 bg-white/10 px-4 py-3 font-semibold text-white placeholder:text-slate-400 backdrop-blur-xs transition-all duration-200 focus:border-blue-400 focus:bg-white/15 focus:outline-hidden focus:ring-2 focus:ring-blue-500/50 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    />
  );
};

export default Input;
