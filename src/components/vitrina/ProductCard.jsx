import React, { useState } from 'react';
import { Package, Sparkles, ArrowUpRight, ShoppingBag, Eye } from 'lucide-react';
import { getProductImageUrl } from '../../utils/imageUrl';

export default function ProductCard({ product, onOrderClick, onDetailClick }) {
  const categoryName = product.category?.name_uz || 'Umumiy';
  const imageUrl = getProductImageUrl(product.image);
  const [imageError, setImageError] = useState(false);

  return (
    <div className="group bg-white rounded-3xl border border-slate-200/80 hover:border-emerald-500/50 hover:shadow-2xl hover:shadow-emerald-950/8 transition-all duration-300 flex flex-col overflow-hidden relative">
      {/* Product Image Area */}
      <div
        onClick={() => onDetailClick && onDetailClick(product.id)}
        className="relative h-56 bg-[#f8fafc] flex items-center justify-center overflow-hidden cursor-pointer p-4 border-b border-slate-100"
      >
        {imageUrl && !imageError ? (
          <img
            src={imageUrl}
            alt={product.name_uz}
            onError={() => setImageError(true)}
            className="w-full h-full object-contain group-hover:scale-108 transition-transform duration-500"
          />
        ) : (
          <div className="w-20 h-20 rounded-3xl bg-white shadow-sm border border-slate-200 flex items-center justify-center text-emerald-600 group-hover:scale-105 transition-transform">
            <Package className="w-10 h-10" />
          </div>
        )}

        {/* Top Left: Category Pill */}
        <div className="absolute top-3.5 left-3.5 z-10">
          <span className="px-3 py-1 text-[11px] font-bold rounded-full bg-slate-900/80 backdrop-blur-md text-white shadow-xs">
            {categoryName}
          </span>
        </div>

        {/* Top Right: Quick View Icon */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onDetailClick) onDetailClick(product.id);
          }}
          className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-slate-900 text-slate-700 hover:text-white border border-slate-200/80 flex items-center justify-center shadow-xs transition-colors cursor-pointer"
          title="Batafsil ko'rish"
        >
          <Eye className="w-4 h-4" />
        </button>

        {/* Bottom Left: Advertiser Bonus Pill */}
        {Number(product.edvirtiser_share) > 0 && (
          <div className="absolute bottom-3 left-3.5 z-10 flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-amber-400/95 text-slate-950 text-[11px] font-extrabold shadow-sm">
            <Sparkles className="w-3 h-3 fill-slate-950" />
            <span>Bonus: ${Number(product.edvirtiser_share).toLocaleString()}</span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
            <span>ARTIKUL: #{product.id}</span>
            {product.is_active && (
              <span className="text-emerald-600 flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Omborda bor</span>
              </span>
            )}
          </div>

          <h3
            onClick={() => onDetailClick && onDetailClick(product.id)}
            className="font-extrabold text-slate-900 text-base group-hover:text-emerald-600 transition-colors line-clamp-1 cursor-pointer"
          >
            {product.name_uz}
          </h3>

          {product.description && (
            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
              {product.description}
            </p>
          )}
        </div>

        {/* Price & Order CTA */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Sotuv narxi
            </span>
            <span className="text-xl font-black text-slate-900 tracking-tight">
              ${Number(product.price).toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onOrderClick(product)}
            className="flex items-center space-x-2 py-2.5 px-4 bg-emerald-600 hover:bg-slate-900 text-white text-xs font-bold rounded-2xl transition-all cursor-pointer shadow-md shadow-emerald-600/15 hover:shadow-slate-900/20"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Buyurtma</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
