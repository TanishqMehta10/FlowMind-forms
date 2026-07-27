import React from 'react';
import { useAuthStore } from '../../../store/useAuthStore';

export const DashboardHeader: React.FC = () => {
  const user = useAuthStore((state) => state.user);

  return (
    <div className="text-left">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 m-0">
        Welcome back, {user ? user.first_name : 'User'}!
      </h1>
      <p className="text-sm text-slate-500 mt-1">
        Here is your operational overview for today.
      </p>
    </div>
  );
};
