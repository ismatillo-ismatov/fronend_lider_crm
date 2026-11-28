import React, { useEffect } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QRCodeSVG } from 'qrcode.react';
import { X, Printer, QrCode, MapPin, Phone, User, Package, MessageSquare } from 'lucide-react';
import { getRegionLabel } from '../../services/usersService';

export function formatOrderApiError(err, fallback = 'Xatolik yuz berdi') {
  const data = err?.response?.data;
  if (!data) {
    return err?.message || fallback;
  }
  if (typeof data === 'string') {
    return data;
  }
  if (typeof data.detail === 'string' && data.detail.trim()) {
    return data.detail;
  }
  if (typeof data.error === 'string' && data.error.trim()) {
    return data.error;
  }
  if (typeof data.message === 'string' && data.message.trim()) {
    return data.message;
  }
  if (typeof data === 'object') {
    const parts = [];
    Object.entries(data).forEach(([field, val]) => {
      if (Array.isArray(val) && val.length > 0) {
        parts.push(`${field}: ${val.map((v) => String(v)).join(', ')}`);
      } else if (val && typeof val === 'string') {
        parts.push(`${field}: ${val}`);
      } else if (val && typeof val === 'object') {
        parts.push(`${field}: ${JSON.stringify(val)}`);
      }
    });
    if (parts.length > 0) {
      return parts.join(' | ');
    }
  }
  return err?.message || fallback;
}

export function getOrderFullAddress(order) {
  if (!order) return '';
  const regionPart = order.region ? getRegionLabel(order.region) : '';
  const districtPart = order.district ? String(order.district).trim() : '';
  const addressPart = order.address ? String(order.address).trim() : '';

  const parts = [];
  if (regionPart && !addressPart.toLowerCase().includes(regionPart.toLowerCase())) {
    parts.push(regionPart);
  }
  if (districtPart && !addressPart.toLowerCase().includes(districtPart.toLowerCase())) {
    parts.push(districtPart);
  }
  if (addressPart) {
    parts.push(addressPart);
  }
  return parts.join(', ');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function triggerThermalPrint(order) {
  if (!order || typeof document === 'undefined') return;

  const orderId = order.pk || order.id || '—';
  const rawQrCode = order.qr_code ? String(order.qr_code).trim() : '';
  const qrValueForSvg = rawQrCode || `LIDER-${orderId}`;
  const displayQrText = rawQrCode || `LIDER-${orderId}`;
  const fullAddress = getOrderFullAddress(order) || 'Kiritilmagan';
  const commentText = order.comment ? String(order.comment).trim() : '';
  const productName =
    order.product_name || (order.product ? `Tovar #${order.product}` : "Noma'lum tovar");
  const formattedPrice = `${Number(order.price || 0).toLocaleString()} so'm`;
  const dateStr = order.created_at
    ? new Date(order.created_at).toLocaleString('uz-UZ')
    : '—';

  const qrSvgMarkup = renderToStaticMarkup(
    <QRCodeSVG
      value={qrValueForSvg}
      size={148}
      level="M"
      includeMargin={true}
      bgColor="#ffffff"
      fgColor="#000000"
    />
  );

  const htmlContent = `<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8" />
  <title>Chek #${escapeHtml(orderId)} - ${escapeHtml(displayQrText)}</title>
  <style>
    @page {
      size: 80mm auto;
      margin: 3mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Courier New', Courier, monospace, sans-serif;
      background: #ffffff;
      color: #000000;
      width: 72mm;
      max-width: 100%;
      margin: 0 auto;
      padding: 4px;
      font-size: 12px;
      line-height: 1.35;
    }
    .receipt {
      border: 1.5px solid #000;
      padding: 8px;
    }
    .header {
      text-align: center;
      border-bottom: 1.5px dashed #000;
      padding-bottom: 6px;
      margin-bottom: 6px;
    }
    .brand {
      font-size: 16px;
      font-weight: 900;
      letter-spacing: 1px;
      text-transform: uppercase;
    }
    .subtitle {
      font-size: 10px;
      font-weight: 700;
      margin-top: 2px;
    }
    .order-id-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-weight: 900;
      font-size: 14px;
      border-bottom: 1px dashed #000;
      padding-bottom: 5px;
      margin-bottom: 6px;
    }
    .order-date {
      font-size: 10px;
      font-weight: 600;
    }
    .row {
      margin-bottom: 5px;
      word-break: break-word;
    }
    .label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      display: block;
    }
    .value {
      font-size: 12px;
      font-weight: 800;
    }
    .divider {
      border-top: 1px dashed #000;
      margin: 6px 0;
    }
    .price-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-top: 1.5px solid #000;
      border-bottom: 1.5px solid #000;
      padding: 5px 0;
      margin: 6px 0;
      font-size: 14px;
      font-weight: 900;
    }
    .qr-section {
      text-align: center;
      padding-top: 4px;
    }
    .qr-wrapper {
      display: inline-block;
      padding: 4px;
      background: #fff;
    }
    .qr-code-text {
      display: block;
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 1px;
      margin-top: 3px;
    }
    .footer {
      text-align: center;
      font-size: 9px;
      margin-top: 6px;
      border-top: 1px dashed #000;
      padding-top: 4px;
    }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="header">
      <div class="brand">LIDER MARKET</div>
      <div class="subtitle">POST CONTROL • YETKAZIB BERISH CHEKI</div>
    </div>

    <div class="order-id-box">
      <span>BUYURTMA #${escapeHtml(orderId)}</span>
      <span class="order-date">${escapeHtml(dateStr)}</span>
    </div>

    <div class="row">
      <span class="label">Mijoz:</span>
      <span class="value">${escapeHtml(order.customer_name || '—')}</span>
    </div>

    <div class="row">
      <span class="label">Telefon:</span>
      <span class="value">${escapeHtml(order.customer_phone || '—')}</span>
    </div>

    <div class="row">
      <span class="label">Manzil:</span>
      <span class="value">${escapeHtml(fullAddress)}</span>
    </div>

    ${
      commentText
        ? `<div class="row">
      <span class="label">Izoh:</span>
      <span class="value">${escapeHtml(commentText)}</span>
    </div>`
        : ''
    }

    <div class="divider"></div>

    <div class="row">
      <span class="label">Mahsulot:</span>
      <span class="value">${escapeHtml(productName)}</span>
    </div>

    <div class="price-box">
      <span>TO'LOV SUMMASI:</span>
      <span>${escapeHtml(formattedPrice)}</span>
    </div>

    <div class="qr-section">
      <div class="qr-wrapper">${qrSvgMarkup}</div>
      <span class="qr-code-text">${escapeHtml(displayQrText)}</span>
    </div>

    <div class="footer">
      Xaridingiz uchun rahmat! • Post Control QR
    </div>
  </div>
</body>
</html>`;

  try {
    let printFrame = document.getElementById('lider-thermal-print-frame');
    if (printFrame) {
      printFrame.remove();
    }
    printFrame = document.createElement('iframe');
    printFrame.id = 'lider-thermal-print-frame';
    printFrame.style.position = 'fixed';
    printFrame.style.right = '0';
    printFrame.style.bottom = '0';
    printFrame.style.width = '0';
    printFrame.style.height = '0';
    printFrame.style.border = '0';
    document.body.appendChild(printFrame);

    const frameDoc = printFrame.contentWindow?.document || printFrame.contentDocument;
    if (frameDoc) {
      frameDoc.open();
      frameDoc.write(htmlContent);
      frameDoc.close();

      setTimeout(() => {
        try {
          printFrame.contentWindow?.focus();
          printFrame.contentWindow?.print();
        } catch (e) {
          console.error('Print error:', e);
        }
      }, 150);
    }
  } catch (err) {
    console.error('Thermal print iframe error:', err);
  }
}

export default function OrderReceiptModal({ order, onClose, autoPrint = true }) {
  useEffect(() => {
    if (order && autoPrint) {
      const timer = setTimeout(() => {
        triggerThermalPrint(order);
      }, 120);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [order, autoPrint]);

  if (!order) return null;

  const orderId = order.pk || order.id || '—';
  const rawQrCode = order.qr_code ? String(order.qr_code).trim() : '';
  const qrValueForSvg = rawQrCode || `LIDER-${orderId}`;
  const fullAddress = getOrderFullAddress(order);
  const productName =
    order.product_name || (order.product ? `Tovar #${order.product}` : "Noma'lum tovar");
  const dateStr = order.created_at
    ? new Date(order.created_at).toLocaleString('uz-UZ')
    : '—';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-950 text-white">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-emerald-600 rounded-xl">
              <Printer className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm leading-tight">
                Termoprinter Cheki #{orderId}
              </h3>
              <p className="text-[11px] text-slate-400">Post Control QR • 80mm / 58mm</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Thermal Receipt Preview Body */}
        <div className="p-5 bg-slate-100 max-h-[75vh] overflow-y-auto">
          <div className="bg-white border-2 border-slate-900 rounded-xl p-4 font-mono text-slate-950 shadow-sm space-y-3">
            <div className="text-center border-b-2 border-dashed border-slate-900 pb-2.5">
              <p className="text-base font-black tracking-wider uppercase">LIDER MARKET</p>
              <p className="text-[10px] font-bold text-slate-600">
                POST CONTROL • YETKAZIB BERISH CHEKI
              </p>
            </div>

            <div className="flex items-center justify-between border-b border-dashed border-slate-400 pb-2 text-xs">
              <span className="font-black text-sm">BUYURTMA #{orderId}</span>
              <span className="text-[10px] font-semibold text-slate-600">{dateStr}</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-start space-x-2">
                <User className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Mijoz ismi:
                  </span>
                  <span className="font-extrabold text-slate-950">
                    {order.customer_name || '—'}
                  </span>
                </div>
              </div>

              <div className="flex items-start space-x-2">
                <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Telefon:
                  </span>
                  <span className="font-extrabold text-slate-950">
                    {order.customer_phone || '—'}
                  </span>
                </div>
              </div>

              <div className="flex items-start space-x-2">
                <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Manzil:
                  </span>
                  <span className="font-extrabold text-slate-950">
                    {fullAddress || 'Manzil kiritilmagan'}
                  </span>
                </div>
              </div>

              {order.comment && (
                <div className="flex items-start space-x-2">
                  <MessageSquare className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      Izoh:
                    </span>
                    <span className="font-bold text-slate-800">{order.comment}</span>
                  </div>
                </div>
              )}

              <div className="border-t border-dashed border-slate-400 pt-2 flex items-start space-x-2">
                <Package className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Mahsulot:
                  </span>
                  <span className="font-extrabold text-slate-950">{productName}</span>
                </div>
              </div>
            </div>

            <div className="border-y-2 border-slate-900 py-2 flex items-center justify-between text-sm font-black">
              <span>NARXI:</span>
              <span>{Number(order.price || 0).toLocaleString()} so&apos;m</span>
            </div>

            {/* QR Code Block */}
            <div className="pt-1 flex flex-col items-center justify-center space-y-2 text-center">
              <div
                className="bg-white p-3 rounded-lg inline-block border border-slate-300"
                style={{ backgroundColor: '#ffffff' }}
              >
                <QRCodeSVG
                  value={qrValueForSvg}
                  size={136}
                  level="M"
                  includeMargin={false}
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              </div>
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-black tracking-wider">
                <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                <span>{rawQrCode || qrValueForSvg}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-white border-t border-slate-200 flex items-center space-x-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs rounded-2xl transition cursor-pointer"
          >
            Yopish
          </button>
          <button
            type="button"
            onClick={() => triggerThermalPrint(order)}
            className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-slate-900 text-white font-bold text-xs rounded-2xl shadow-lg shadow-emerald-600/20 transition flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Chop etish</span>
          </button>
        </div>
      </div>
    </div>
  );
}
