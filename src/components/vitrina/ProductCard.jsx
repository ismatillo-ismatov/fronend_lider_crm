import React, { useState } from 'react';
import { Package, TrendingUp, CheckCircle, ArrowRight, ImageOff } from 'lucide-react';
import { getProductImageUrl } from '../../utils/imageUrl';

export default function ProductCard({ product, onOrderClick }) {
  const categoryName = product.category?.name_uz || 'Umumiy';
  const imageUrl = getProductImageUrl(product.image);
  const [imageError, setImageError] = useState(false);

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300 flex flex-col overflow-hidden">
      {/* Top Banner / Product Image */}
      <div className="relative h-48 bg-gradient-to-tr from-slate-100 to-slate-50 flex items-center justify-center border-b border-slate-100 overflow-hidden">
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
          <h3 className="font-bold text-slate-900 text-base group-hover:text-blue-600 transition-colors line-clamp-2">
            {product.name_uz}
          </h3>
          <p className="text-xs text-slate-400 mt-1">ID: #{product.id}</p>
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

        {/* Action Button */}
        <button
          onClick={() => onOrderClick(product)}
          className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer group-hover:shadow-md group-hover:shadow-blue-500/20"
        >
          <span>Buyurtma Berish</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
