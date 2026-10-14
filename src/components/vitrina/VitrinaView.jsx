import React, { useState, useEffect } from 'react';
import { productsService } from '../../services/productsService';
import ProductCard from './ProductCard';
import OrderModal from './OrderModal';
import { Search, SlidersHorizontal, Loader2, AlertCircle, ShoppingBag, RefreshCw } from 'lucide-react';

export default function VitrinaView({ onOrderPlaced, onSelectProduct }) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [orderingProduct, setOrderingProduct] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, prods] = await Promise.all([
        productsService.getCategories(),
        productsService.getProducts(),
      ]);
      setCategories(Array.isArray(cats) ? cats : []);
      setProducts(Array.isArray(prods) ? prods : []);
    } catch (err) {
      console.error(err);
      setError('Mahsulotlar va kategoriyalarni yuklashda xatolik yuz berdi. Backend (http://localhost:8000) ishlab turganligini tekshiring.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter products by category and search
  const filteredProducts = products.filter((prod) => {
    const matchesCategory =
      selectedCategory === 'all' ||
      prod.category?.name_uz === selectedCategory;

    const matchesSearch =
      !searchQuery ||
      prod.name_uz.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-8 pb-16">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-800 text-white p-8 sm:p-12 shadow-xl shadow-blue-500/10">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-medium border border-white/20">
            <ShoppingBag className="w-3.5 h-3.5 text-blue-300" />
            <span>Lider CRM Onlayn Vitrinasi</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white m-0">
            Mahsulotlar Katalogi
          </h1>
          <p className="text-blue-100 text-sm sm:text-base leading-relaxed">
            Bizning CRM tizimimizga biriktirilgan faol tovarlar ro'yxati. Istalgan mahsulotni tanlang va bir zumda yangi buyurtma yarating.
          </p>
        </div>

        {/* Decorative background circle */}
        <div className="absolute right-0 top-0 -mt-12 -mr-12 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          {/* Search input */}
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Mahsulot nomi bo'yicha qidirish..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-hidden focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all"
            />
          </div>

          {/* Refresh button */}
          <button
            onClick={fetchData}
            title="Qayta yuklash"
            className="self-end sm:self-auto flex items-center space-x-2 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Yangilash</span>
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 pt-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Barchasi ({products.length})
          </button>
          {categories.map((cat, idx) => {
            const count = products.filter((p) => p.category?.name_uz === cat.name_uz).length;
            return (
              <button
                key={cat.id || idx}
                onClick={() => setSelectedCategory(cat.name_uz)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat.name_uz
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat.name_uz} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Content State: Loading, Error or Products Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-sm text-slate-500">Mahsulotlar yuklanmoqda...</p>
        </div>
      ) : error ? (
        <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
          <p className="text-sm font-medium text-red-800">{error}</p>
          <button
            onClick={fetchData}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-xl transition cursor-pointer"
          >
            Qayta urinib ko'rish
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 p-8 space-y-3">
          <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
            <Search className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-slate-800">Mahsulot topilmadi</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Qidiruv so'rovi yoki tanlangan kategoriya bo'yicha hech qanday mahsulot topilmadi.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProducts.map((prod) => (
            <ProductCard
              key={prod.id}
              product={prod}
              onOrderClick={(p) => setOrderingProduct(p)}
              onDetailClick={(id) => onSelectProduct && onSelectProduct(id)}
            />
          ))}
        </div>
      )}

      {/* Order Modal */}
      {orderingProduct && (
        <OrderModal
          product={orderingProduct}
          onClose={() => setOrderingProduct(null)}
          onSuccess={() => {
            if (onOrderPlaced) onOrderPlaced();
          }}
        />
      )}
    </div>
  );
}
