import React, { useState, useEffect } from 'react';
import { productsService } from '../../../services/productsService';
import { Menu, Plus, Search, RefreshCw, Loader2, Layers } from 'lucide-react';

export default function CategoriesAdminSection() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchCats = async () => {
    setLoading(true);
    try {
      const data = await productsService.getCategories();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCats();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center space-x-2">
            <Layers className="w-6 h-6 text-purple-600" />
            <span>Kategoriyalar Boshqaruvi</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Barcha tovar kategoriyalari (GET /api/products/categories/)
          </p>
        </div>

        <button
          onClick={fetchCats}
          className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs transition cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
            <p className="text-xs text-slate-500">Kategoriyalar yuklanmoqda...</p>
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#222d32] text-[#b8c7ce] uppercase font-semibold text-[11px] tracking-wider">
              <tr>
                <th className="px-5 py-3.5">#</th>
                <th className="px-5 py-3.5">Nomi (O'zbek)</th>
                <th className="px-5 py-3.5">Nomi (Rus)</th>
                <th className="px-5 py-3.5">Nomi (Ingliz)</th>
                <th className="px-5 py-3.5">Rasm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((cat, idx) => (
                <tr key={cat.id || idx} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-4 font-bold text-slate-800">#{idx + 1}</td>
                  <td className="px-5 py-4 font-bold text-slate-900">{cat.name_uz}</td>
                  <td className="px-5 py-4 text-slate-600">{cat.name_ru || '—'}</td>
                  <td className="px-5 py-4 text-slate-600">{cat.name_en || '—'}</td>
                  <td className="px-5 py-4 text-slate-400">
                    {cat.image ? (
                      <span className="text-blue-600">Mavjud</span>
                    ) : (
                      <span>Rasm yo'q</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
