import React, { useState, useEffect } from 'react';
import { productsService } from '../../../services/productsService';
import { getProductImageUrl } from '../../../utils/imageUrl';
import { RefreshCw, Loader2, Layers } from 'lucide-react';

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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Kategoriyalar Boshqaruvi
            </h2>
            <p className="text-xs text-slate-500">
              Katalogdagi barcha tovar guruhlari
            </p>
          </div>
        </div>

        <button
          onClick={fetchCats}
          className="p-2.5 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl text-xs transition cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-xs font-semibold text-slate-500">Kategoriyalar yuklanmoqda...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-bold text-[11px] tracking-wider">
                <tr>
                  <th className="px-5 py-4">#</th>
                  <th className="px-5 py-4">Rasm</th>
                  <th className="px-5 py-4">Nomi (O'zbek)</th>
                  <th className="px-5 py-4">Nomi (Rus)</th>
                  <th className="px-5 py-4">Nomi (Ingliz)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((cat, idx) => {
                  const catImg = getProductImageUrl(cat.image);
                  return (
                    <tr key={cat.id || idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4 font-extrabold text-slate-900">#{idx + 1}</td>
                      <td className="px-5 py-4">
                        <div className="w-11 h-11 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
                          {catImg ? (
                            <img src={catImg} alt={cat.name_uz} className="w-full h-full object-cover" />
                          ) : (
                            <Layers className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 font-extrabold text-slate-900">{cat.name_uz}</td>
                      <td className="px-5 py-4 text-slate-500 font-medium">{cat.name_ru || '—'}</td>
                      <td className="px-5 py-4 text-slate-500 font-medium">{cat.name_en || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
