import React from 'react';
import { Search } from 'lucide-react';

const SearchBar = ({
  value,
  onChange,
  placeholder = 'Search...',
  onSearch,
  className = '',
}) => {
  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSearch) onSearch(value);
  };

  return (
    <form onSubmit={handleSubmit} className={`relative flex items-center ${className}`}>
      <div className="pointer-events-none absolute left-3.5 text-slate-400">
        <Search size={18} />
      </div>
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-700 bg-white py-2.5 pl-11 pr-4 text-sm text-slate-100 shadow-sm transition-all duration-200 placeholder:text-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-emerald-600"
      />
    </form>
  );
};

export default SearchBar;
