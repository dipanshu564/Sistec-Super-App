import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, BookOpen, Briefcase, ShoppingBag, Search, User } from 'lucide-react';
import { cn } from '../lib/utils';

const BottomNav: React.FC = () => {
  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/department', icon: BookOpen, label: 'Dept' },
    { to: '/placements', icon: Briefcase, label: 'Jobs' },
    { to: '/marketplace', icon: ShoppingBag, label: 'Shop' },
    { to: '/lost-found', icon: Search, label: 'Lost' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white/80 pb-safe pt-2 backdrop-blur-lg">
      <div className="mx-auto flex max-w-md justify-around px-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center gap-1 px-3 py-1 transition-colors",
                isActive ? "text-emerald-600" : "text-slate-400 hover:text-slate-600"
              )
            }
          >
            <item.icon size={20} />
            <span className="text-[10px] font-medium uppercase tracking-wider">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;
