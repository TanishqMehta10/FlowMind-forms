import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <h1 className="text-9xl font-black text-slate-200">404</h1>
      <h2 className="text-3xl font-bold text-slate-900 mt-4">Page Not Found</h2>
      <p className="text-slate-600 mt-2 mb-6 max-w-md">
        The page you are looking for does not exist, has been removed, or is temporarily unavailable.
      </p>
      <Link to="/dashboard">
        <Button variant="primary">
          Back to Dashboard
        </Button>
      </Link>
    </div>
  );
};
