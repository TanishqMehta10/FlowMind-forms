import React from 'react';
import { Send } from 'lucide-react';

interface SubmitButtonProps {
  isLoading: boolean;
  disabled: boolean;
  label?: string;
}

export const SubmitButton: React.FC<SubmitButtonProps> = ({
  isLoading,
  disabled,
  label = 'Submit Response',
}) => {
  return (
    <button
      type="submit"
      disabled={disabled || isLoading}
      className="w-full flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-6 rounded-xl shadow transition-all disabled:opacity-55 disabled:cursor-not-allowed text-sm"
    >
      {isLoading ? (
        <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
      ) : (
        <Send className="h-4 w-4" />
      )}
      <span>{isLoading ? 'Submitting Form...' : label}</span>
    </button>
  );
};
export default SubmitButton;
