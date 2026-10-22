import React, { useState, useEffect } from 'react';
import { productsService } from '../../../services/productsService';
import { getProductImageUrl } from '../../../utils/imageUrl';
import { Boxes, Search, Package, CheckCircle, XCircle, RefreshCw, Loader2, ExternalLink } from 'lucide-react';

export default function ProductsAdminSection({ onSelectProduct }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const data = await productsService.getProducts();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const filtered = products.filter((p) =>
    p.name_uz.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category?.name_uz?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Mahsulotlar va Offerlar
            </h2>
            <p className="text-xs text-slate-500">
              Barcha faol tovarlar va reklamachi bonuslari
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Qidirish..."
              className="pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-emerald-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          </div>

          <button
            onClick={fetchProducts}
            title="Yangilash"
            className="p-2.5 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl text-xs transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-xs font-semibold text-slate-500">Mahsulotlar yuklanmoqda...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-bold text-[11px] tracking-wider">
                <tr>
                  <th className="px-5 py-4"># ID</th>
                  <th className="px-5 py-4">Rasm</th>
                  <th className="px-5 py-4">Nomi</th>
                  <th className="px-5 py-4">Kategoriya</th>
                  <th className="px-5 py-4">Sotuv Narxi</th>
                  <th className="px-5 py-4">Bonus Ulushi</th>
                  <th className="px-5 py-4">Holati</th>
                  <th className="px-5 py-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((prod) => {
                  const img = getProductImageUrl(prod.image);
                  return (
                    <tr key={prod.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4 font-extrabold text-slate-900">#{prod.id}</td>
                      <td className="px-5 py-4">
                        <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden">
                          {img ? (
                            <img src={img} alt={prod.name_uz} className="w-full h-full object-contain p-1" />
                          ) : (
                            <Package className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">{prod.name_uz}</p>
                        {prod.description && (
                          <p className="text-[11px] text-slate-400 line-clamp-1 max-w-xs">{prod.description}</p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold text-[11px]">
                          {prod.category?.name_uz || 'Umumiy'}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-black text-slate-900 text-sm">
                        ${Number(prod.price).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 font-extrabold text-amber-600">
                        ${Number(prod.edvirtiser_share).toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        {prod.is_active ? (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                            <CheckCircle className="w-3 h-3 text-emerald-600" />
                            <span>Sotuvda</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-bold text-[10px]">
                            <XCircle className="w-3 h-3 text-slate-400" />
                            <span>Nofaol</span>
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => onSelectProduct && onSelectProduct(prod.id)}
                          className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white font-bold rounded-xl text-xs transition cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Ko'rish</span>
                        </button>
                      </td>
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
