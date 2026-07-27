import React from 'react';

interface ValidationMessageProps {
  message?: string;
}

export const ValidationMessage: React.FC<ValidationMessageProps> = ({ message }) => {
  if (!message) return null;
  return (
    <p className="text-xs font-semibold text-rose-600 mt-1 text-left">
      {message}
    </p>
  );
};
export default ValidationMessage;
