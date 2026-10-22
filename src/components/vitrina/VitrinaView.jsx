import React, { useState, useEffect } from 'react';
import { productsService } from '../../services/productsService';
import ProductCard from './ProductCard';
import OrderModal from './OrderModal';
import { getProductImageUrl } from '../../utils/imageUrl';
import {
  Search,
  Loader2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  Layers,
  Flame,
  ShieldCheck,
  Truck,
  Zap,
  X,
} from 'lucide-react';

export default function VitrinaView({ onOrderPlaced, onSelectProduct }) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');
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

  // Filter and sort products
  const filteredProducts = products
    .filter((prod) => {
      const matchesCategory =
        selectedCategory === 'all' ||
        prod.category?.name_uz === selectedCategory;

      const matchesSearch =
        !searchQuery ||
        prod.name_uz.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'price_asc') return Number(a.price) - Number(b.price);
      if (sortBy === 'price_desc') return Number(b.price) - Number(a.price);
      if (sortBy === 'share_desc') return Number(b.edvirtiser_share || 0) - Number(a.edvirtiser_share || 0);
      return 0;
    });

  return (
    <div className="space-y-8 pb-20">
      {/* Luxury Bento Hero Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Main Hero Card (8 cols) */}
        <div className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-slate-950 text-white p-7 sm:p-10 shadow-xl border border-slate-800 flex flex-col justify-between min-h-[260px]">
          {/* Ambient Glows */}
          <div className="absolute -right-16 -top-16 w-80 h-80 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute left-1/3 -bottom-20 w-72 h-72 bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-4 max-w-xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-bold border border-emerald-500/30">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Yangi Avlod Savdo Vitrinasi</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.12] m-0">
              Yuqori konversiyali <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">top mahsulotlar</span> bir joyda
            </h1>

            <p className="text-slate-400 text-xs sm:text-sm leading-relaxed max-w-lg">
              CRM bazasiga ulangan jonli katalog. Tanlangan tovarni bir soniyada mijoz nomiga rasmiylashtiring va kuryer xizmatiga yo'naltiring.
            </p>
          </div>

          <div className="relative z-10 pt-6 flex flex-wrap items-center gap-6 border-t border-slate-800/80 mt-6">
            <div>
              <span className="text-2xl font-black text-white">{products.length}</span>
              <span className="text-[11px] text-slate-400 block">Faol mahsulotlar</span>
            </div>
            <div className="w-px h-8 bg-slate-800" />
            <div>
              <span className="text-2xl font-black text-emerald-400">{categories.length}</span>
              <span className="text-[11px] text-slate-400 block">Kategoriyalar</span>
            </div>
            <div className="w-px h-8 bg-slate-800" />
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-white block">Tezkor Buyurtma</span>
                <span className="text-[10px] text-slate-400">1-bosishda CRM ga tushadi</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side Feature Cards (4 cols) */}
        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
          <div className="rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-6 shadow-lg flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-xl pointer-events-none" />
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center">
              <Flame className="w-5 h-5 text-amber-300" />
            </div>
            <div className="space-y-1 mt-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">
                Hamkorlik Dasturi
              </span>
              <h3 className="text-lg font-extrabold leading-snug">
                Har bir sotuvdan yuqori reklamachi ulushi
              </h3>
              <p className="text-xs text-emerald-100/80">
                Shaffof hisob-kitob va jonli balans nazorati
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
                <Truck className="w-5 h-5 text-emerald-400" />
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                24/7 Logistika
              </span>
            </div>
            <div className="space-y-1 mt-4">
              <h3 className="text-base font-extrabold text-slate-900">
                O'zbekiston bo'ylab yetkazish
              </h3>
              <p className="text-xs text-slate-500">
                Barcha viloyat kuryerlariga avtomatik taqsimlash tizimi
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Category Carousel */}
      {categories.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center space-x-2">
              <Layers className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
                Kategoriyalar bo'yicha saralash
              </h2>
            </div>
            {selectedCategory !== 'all' && (
              <button
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center space-x-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Filtrni tozalash</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 overflow-x-auto pb-2 pt-1">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`group flex items-center space-x-3 px-4 py-3 rounded-2xl border text-left transition-all shrink-0 cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-900/15'
                  : 'bg-white text-slate-700 border-slate-200/90 hover:border-emerald-400'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs ${
                  selectedCategory === 'all'
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-100 text-slate-700 group-hover:bg-emerald-50 group-hover:text-emerald-600'
                }`}
              >
                ALL
              </div>
              <div>
                <p className="text-xs font-bold leading-tight">Barcha tovarlar</p>
                <p
                  className={`text-[10px] mt-0.5 ${
                    selectedCategory === 'all' ? 'text-slate-300' : 'text-slate-400'
                  }`}
                >
                  {products.length} ta mahsulot
                </p>
              </div>
            </button>

            {categories.map((cat, idx) => {
              const count = products.filter((p) => p.category?.name_uz === cat.name_uz).length;
              const isSelected = selectedCategory === cat.name_uz;
              const catImg = getProductImageUrl(cat.image);

              return (
                <button
                  key={cat.id || idx}
                  onClick={() => setSelectedCategory(cat.name_uz)}
                  className={`group flex items-center space-x-3 px-4 py-3 rounded-2xl border text-left transition-all shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                      : 'bg-white text-slate-700 border-slate-200/90 hover:border-emerald-400'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-white/20 flex items-center justify-center">
                    {catImg ? (
                      <img
                        src={catImg}
                        alt={cat.name_uz}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                      />
                    ) : (
                      <Layers className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-bold leading-tight whitespace-nowrap">
                      {cat.name_uz}
                    </p>
                    <p
                      className={`text-[10px] mt-0.5 ${
                        isSelected ? 'text-emerald-100' : 'text-slate-400'
                      }`}
                    >
                      {count} ta mahsulot
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Sort Control Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col md:flex-row gap-3 items-center justify-between">
        {/* Search input */}
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 absolute left-4 top-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Mahsulot nomi bo'yicha izlash..."
            className="w-full pl-11 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/10 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Sort & Refresh Controls */}
        <div className="flex items-center space-x-2.5 w-full md:w-auto justify-end">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-hidden focus:border-emerald-500 cursor-pointer"
          >
            <option value="default">Saralash: Standart</option>
            <option value="price_asc">Narxi: Arzondan qimmatga</option>
            <option value="price_desc">Narxi: Qimmatdan arzonga</option>
            <option value="share_desc">Ulushi: Eng yuqori bonus</option>
          </select>

          <button
            onClick={fetchData}
            title="Yangilash"
            className="flex items-center space-x-2 px-4 py-2.5 bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Yangilash</span>
          </button>
        </div>
      </div>

      {/* Content State: Loading, Error or Products Grid */}
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
          </div>
          <p className="text-xs font-semibold text-slate-500">Katalog yuklanmoqda...</p>
        </div>
      ) : error ? (
        <div className="p-8 bg-red-50 border border-red-200 rounded-3xl text-center space-y-3 max-w-lg mx-auto">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
          <p className="text-sm font-bold text-red-900">{error}</p>
          <button
            onClick={fetchData}
            className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            Qayta urinib ko'rish
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-slate-200/80 p-8 space-y-3">
          <div className="w-14 h-14 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
            <Search className="w-6 h-6" />
          </div>
          <h4 className="text-base font-extrabold text-slate-800">Mahsulot topilmadi</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Qidiruv so'rovi yoki tanlangan kategoriya bo'yicha hech qanday tovar chiqmadi.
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
