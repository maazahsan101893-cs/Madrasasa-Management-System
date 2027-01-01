import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Globe,
  GraduationCap,
  ShieldCheck,
  UserPlus,
  LogIn,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { navigate } from '../lib/router';

import crestImg from '../assets/images/jamia_crest_emblem_1797150206754.jpg';
import bannerImg from '../assets/images/jamia_portal_banner_1797150207792.jpg';

const CREST_SRC = crestImg;
const BANNER_SRC = bannerImg;

export function PortalLanding() {
  const { lang, setLang, t, isRtl } = useI18n();

  return (
    <div className="min-h-screen bg-[#F9F8F4] text-[#112A26] flex flex-col">
      <header className="border-b border-[#E2E8E5] bg-white px-4 sm:px-6 py-4 flex items-center justify-between gap-4 sticky top-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={CREST_SRC}
            alt="Jamia Crest"
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-lg object-cover border border-[#E2E8E5] shrink-0"
          />
          <div className="min-w-0">
            <span className={`font-bold text-base sm:text-lg text-[#0B4F4A] block truncate ${isRtl ? 'font-urdu leading-[1.8]' : ''}`}>
              {t('appName')}
            </span>
            <span className="text-[11px] text-[#4B635E] hidden sm:block">{t('appSubtitle')}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Globe className="w-4 h-4 text-[#4B635E] hidden sm:block" aria-hidden="true" />
          <div className="flex items-center bg-[#F1F5F4] p-1 rounded-lg border border-[#E2E8E5]">
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                lang === 'en' ? 'bg-white text-[#0B4F4A] shadow-xs' : 'text-[#4B635E] hover:text-[#112A26]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLang('ur')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 font-urdu ${
                lang === 'ur' ? 'bg-white text-[#0B4F4A] shadow-xs' : 'text-[#4B635E] hover:text-[#112A26]'
              }`}
            >
              اردو
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {/* Hero Banner */}
        <section className="relative rounded-2xl overflow-hidden border border-[#E2E8E5] bg-[#0B4F4A] min-h-[220px] sm:min-h-[270px] flex items-end">
          <img
            src={BANNER_SRC}
            alt="Jamia Sayeda Fatima Uz Zahra Lil Banat"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="relative z-10 w-full bg-gradient-to-t from-[#062724]/90 via-[#082E2B]/55 to-transparent p-6 sm:p-10 text-white">
            <p className="text-xs sm:text-sm text-emerald-100 font-medium mb-1">
              {t('appSubtitle')}
            </p>
            <h1 className={`text-2xl sm:text-4xl font-bold leading-snug ${isRtl ? 'font-urdu leading-[1.8]' : ''}`}>
              {t('appName')}
            </h1>
            <p className="text-sm text-emerald-50/90 mt-2 max-w-2xl">
              {t('portalChooserSubtitle')}
            </p>
          </div>
        </section>

        {/* Three Separate Portal Cards */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className={`text-xl font-bold text-[#0B4F4A] ${isRtl ? 'font-urdu' : ''}`}>
              {t('portalChooserTitle')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Student Portal Card */}
            <article className="bg-white border border-[#E2E8E5] rounded-2xl p-6 flex flex-col justify-between hover:border-[#0D5C53] transition-colors">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-[#EEF6F5] border border-[#CBE2DF] flex items-center justify-center text-[#0D5C53]">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <h3 className={`text-lg font-bold text-[#0B4F4A] ${isRtl ? 'font-urdu' : ''}`}>
                  {t('studentPortalTitle')}
                </h3>
                <p className="text-xs text-[#4B635E] leading-relaxed">
                  {t('studentPortalDesc')}
                </p>
              </div>

              <div className="pt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={() => navigate('/student/login')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] transition-colors"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>{t('studentLogin')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/student/register')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-[#0B4F4A] text-sm font-medium hover:bg-[#F3F8F7] transition-colors"
                >
                  <UserPlus className="w-4 h-4 shrink-0" />
                  <span>{t('studentRegister')}</span>
                </button>
              </div>
            </article>

            {/* Teacher Portal Card */}
            <article className="bg-white border border-[#E2E8E5] rounded-2xl p-6 flex flex-col justify-between hover:border-[#0D5C53] transition-colors">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-[#F0F7F5] border border-[#CBDCD7] flex items-center justify-center text-[#0B4F4A]">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className={`text-lg font-bold text-[#0B4F4A] ${isRtl ? 'font-urdu' : ''}`}>
                  {t('teacherPortalTitle')}
                </h3>
                <p className="text-xs text-[#4B635E] leading-relaxed">
                  {t('teacherPortalDesc')}
                </p>
              </div>

              <div className="pt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={() => navigate('/teacher/login')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B4F4A] text-white text-sm font-semibold hover:bg-[#083B37] transition-colors"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>{t('teacherLogin')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/teacher/register')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-[#0B4F4A] text-sm font-medium hover:bg-[#F3F8F7] transition-colors"
                >
                  <UserPlus className="w-4 h-4 shrink-0" />
                  <span>{t('teacherRegister')}</span>
                </button>
              </div>
            </article>

            {/* Admin Panel Card (Login Only — No Public Registration) */}
            <article className="bg-white border border-[#E2E8E5] rounded-2xl p-6 flex flex-col justify-between hover:border-[#083B37] transition-colors">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-[#E8F0EE] border border-[#C6D5D1] flex items-center justify-center text-[#083B37]">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className={`text-lg font-bold text-[#083B37] ${isRtl ? 'font-urdu' : ''}`}>
                  {t('adminPanelTitle')}
                </h3>
                <p className="text-xs text-[#4B635E] leading-relaxed">
                  {t('adminPanelDesc')}
                </p>
              </div>

              <div className="pt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={() => navigate('/admin/login')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#083B37] text-white text-sm font-semibold hover:bg-[#052926] transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{t('adminLogin')}</span>
                  <ArrowRight className={`w-4 h-4 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
                <p className="text-[11px] text-[#64748B] text-center pt-1">
                  {isRtl
                    ? 'صرف مجاز انتظامی اکاؤنٹس کے لیے رسائی'
                    : 'Restricted to authorized administrators'}
                </p>
              </div>
            </article>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E2E8E5] bg-white px-6 py-4 text-xs text-[#64748B] flex flex-wrap items-center justify-between gap-2">
        <span>{t('appName')}</span>
        <span>{isRtl ? 'اردو / انگریزی' : 'English / Urdu Portal'}</span>
      </footer>
    </div>
  );
}
