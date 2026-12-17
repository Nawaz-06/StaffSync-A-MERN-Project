import React from 'react';

const Card = ({ children, className = '', title, subtitle, footer }) => {
  return (
    <div className={`glass rounded-2xl overflow-hidden transition-shadow duration-200 hover:shadow-lg ${className}`}>
      {(title || subtitle) && (
        <div className="border-b border-slate-700 p-5 bg-white/70">
          {title && <h3 className="text-lg font-bold text-slate-100">{title}</h3>}
          {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
        </div>
      )}
      <div className="p-5 sm:p-6">{children}</div>
      {footer && (
        <div className="border-t border-slate-700 px-6 py-4 bg-white/70">
          {footer}
        </div>
      )}
    </div>
  );
};

export default Card;
