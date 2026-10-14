import React, { useState } from 'react';
import { Package, TrendingUp, CheckCircle, ArrowRight, Eye } from 'lucide-react';
import { getProductImageUrl } from '../../utils/imageUrl';

export default function ProductCard({ product, onOrderClick, onDetailClick }) {
  const categoryName = product.category?.name_uz || 'Umumiy';
  const imageUrl = getProductImageUrl(product.image);
  const [imageError, setImageError] = useState(false);

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300 flex flex-col overflow-hidden">
      {/* Top Banner / Product Image (Clickable for detail) */}
      <div
        onClick={() => onDetailClick && onDetailClick(product.id)}
        className="relative h-48 bg-gradient-to-tr from-slate-100 to-slate-50 flex items-center justify-center border-b border-slate-100 overflow-hidden cursor-pointer"
      >
        {imageUrl && !imageError ? (
          <img
            src={imageUrl}
            alt={product.name_uz}
            onError={() => setImageError(true)}
            className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300 bg-white"
          />
        ) : (
          <div className="w-20 h-20 rounded-2xl bg-white shadow-md flex items-center justify-center text-blue-600 group-hover:scale-105 transition-transform">
            <Package className="w-10 h-10" />
          </div>
        )}

        {/* Hover overlay hint */}
        <div className="absolute inset-0 bg-slate-900/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
          <span className="bg-white/95 text-slate-800 text-xs font-semibold px-3 py-1.5 rounded-xl shadow-md flex items-center space-x-1.5">
            <Eye className="w-3.5 h-3.5 text-blue-600" />
            <span>Batafsil ko'rish</span>
          </span>
        </div>

        {/* Category badge */}
        <div className="absolute top-3 left-3 z-10">
          <span className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white/95 backdrop-blur-xs text-slate-700 shadow-2xs border border-slate-200">
            {categoryName}
          </span>
        </div>

        {/* Status badge */}
        {product.is_active && (
          <div className="absolute top-3 right-3 z-10 flex items-center space-x-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-medium shadow-2xs">
            <CheckCircle className="w-3 h-3 text-emerald-600" />
            <span>Sotuvda</span>
          </div>
        )}
      </div>

      {/* Product Content */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <h3
            onClick={() => onDetailClick && onDetailClick(product.id)}
            className="font-bold text-slate-900 text-base group-hover:text-blue-600 transition-colors line-clamp-1 cursor-pointer"
          >
            {product.name_uz}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">ID: #{product.id}</p>
          {product.description && (
            <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
              {product.description}
            </p>
          )}
        </div>

        {/* Pricing Info */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-slate-500">Narxi:</span>
            <span className="text-lg font-extrabold text-slate-900">
              {Number(product.price).toLocaleString()} $
            </span>
          </div>

          {Number(product.edvirtiser_share) > 0 && (
            <div className="flex items-center justify-between text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg">
              <span className="flex items-center space-x-1">
                <TrendingUp className="w-3.5 h-3.5 text-amber-600" />
                <span>Reklamachi ulushi:</span>
              </span>
              <span className="font-semibold">{Number(product.edvirtiser_share).toLocaleString()} $</span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2 pt-1">
          <button
            type="button"
            onClick={() => onDetailClick && onDetailClick(product.id)}
            className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer"
            title="Batafsil ma'lumot"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOrderClick(product)}
            className="flex-1 flex items-center justify-center space-x-2 py-2.5 px-4 bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer group-hover:shadow-md group-hover:shadow-blue-500/20"
          >
            <span>Buyurtma Berish</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
