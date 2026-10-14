import React, { useState, useEffect } from 'react';
import { productsService } from '../../../services/productsService';
import { getProductImageUrl } from '../../../utils/imageUrl';
import { Boxes, Plus, Search, Package, CheckCircle, XCircle, RefreshCw, Loader2, ExternalLink } from 'lucide-react';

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
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center space-x-2">
            <Boxes className="w-6 h-6 text-blue-600" />
            <span>Mahsulotlar Boshqaruvi</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Barcha tovarlar ro'yxati, narxlari va qoldiqlar nazorati (GET /api/products/products/)
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Mahsulot qidirish..."
              className="pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-blue-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          </div>

          <button
            onClick={fetchProducts}
            title="Yangilash"
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-xs text-slate-500">Mahsulotlar yuklanmoqda...</p>
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#222d32] text-[#b8c7ce] uppercase font-semibold text-[11px] tracking-wider">
              <tr>
                <th className="px-5 py-3.5"># ID</th>
                <th className="px-5 py-3.5">Rasm</th>
                <th className="px-5 py-3.5">Nomi</th>
                <th className="px-5 py-3.5">Kategoriya</th>
                <th className="px-5 py-3.5">Narx</th>
                <th className="px-5 py-3.5">Reklamachi ulushi</th>
                <th className="px-5 py-3.5">Holati</th>
                <th className="px-5 py-3.5 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((prod) => {
                const img = getProductImageUrl(prod.image);
                return (
                  <tr key={prod.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-slate-800">#{prod.id}</td>
                    <td className="px-5 py-3.5">
                      <div className="w-12 h-12 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden">
                        {img ? (
                          <img src={img} alt={prod.name_uz} className="w-full h-full object-contain p-1" />
                        ) : (
                          <Package className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{prod.name_uz}</p>
                      {prod.description && (
                        <p className="text-[11px] text-slate-400 line-clamp-1 max-w-xs">{prod.description}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-600">
                      {prod.category?.name_uz || 'Umumiy'}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      {Number(prod.price).toLocaleString()} $
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-amber-600">
                      {Number(prod.edvirtiser_share).toLocaleString()} $
                    </td>
                    <td className="px-5 py-3.5">
                      {prod.is_active ? (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-semibold text-[10px]">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          <span>Sotuvda</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold text-[10px]">
                          <XCircle className="w-3 h-3 text-slate-400" />
                          <span>Nofaol</span>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => onSelectProduct && onSelectProduct(prod.id)}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 font-medium rounded-lg text-xs transition cursor-pointer"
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
        )}
      </div>
    </div>
  );
}
