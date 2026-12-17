import React from 'react';

const Table = ({ headers = [], data = [], renderRow, className = '', emptyMessage = 'No data available' }) => {
  return (
    <div className={`w-full overflow-x-auto rounded-2xl border border-slate-700 bg-white shadow-sm ${className}`}>
      <table className="min-w-full divide-y divide-slate-700">
        <thead className="bg-slate-950/70">
          <tr>
            {headers.map((header, idx) => (
              <th
                key={idx}
                scope="col"
                className="px-5 py-3.5 text-left text-[11px] font-bold text-slate-400 uppercase tracking-[0.12em]"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-700">
          {data.length > 0 ? (
            data.map((item, index) => renderRow(item, index))
          ) : (
            <tr>
              <td
                colSpan={headers.length}
                className="px-6 py-10 text-center text-sm text-slate-400 bg-slate-950/40"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
