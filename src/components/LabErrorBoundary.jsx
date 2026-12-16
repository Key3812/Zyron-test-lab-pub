import React from 'react';
import { AlertTriangle, ArrowLeft } from 'lucide-react';

/**
 * Open Lab uchun yengil xato chegarasi.
 * 3D-szene yoki biror panel render paytasida tashlab ketuvchi xato bo'lsa,
 * butun ilova ochiq ekraniga o'tmasligi uchun faqat laboratoriya zonasini
 * o'rniga xabar va "Orqaga" tugmasini ko'rsatadi.
 */
export class LabErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Konsol da to'liq stack ko'rinishini saqlab qolish uchun.
    console.error('[OpenLab] render xatosi:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="h-[calc(100vh-3.75rem)] min-h-[640px] w-full flex items-center justify-center bg-[#0B0817] p-5">
          <div className="w-full max-w-md glass-panel rounded-2xl p-6 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 border border-rose-400/35">
              <AlertTriangle className="h-5 w-5 text-rose-300" />
            </span>
            <h1 className="mt-3 text-base font-bold text-crisp">
              Ochiq laboratoriya yuklanmadi
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              3D-szene yoki obyekt parametrlarini tayyorlashda kutilmagan xato yuz berdi.
              Sahifani qayta yuklamsizdan laboratoriya chiqib ketishining yo&apos;l bo&apos;lishi uchun
              orqaga qayting.
            </p>
            <button
              type="button"
              onClick={this.props.onBack}
              className="interactive-press copper-cta mt-4 w-full px-4 py-2.5 rounded-xl text-xs font-bold"
            >
              <ArrowLeft className="mr-1.5 inline h-4 w-4" />
              Orqaga
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}