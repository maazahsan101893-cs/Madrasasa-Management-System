import React, { useState } from 'react';
import { Globe, LogIn, ShieldCheck, BookOpen, GraduationCap, Users, RefreshCw, Ban } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';

const CREST_SRC = '/src/assets/images/jamia_crest_emblem_1797150206754.jpg';
const BANNER_SRC = '/src/assets/images/jamia_portal_banner_1797150207792.jpg';

function formatGoogleAuthError(err: unknown, isRtl: boolean): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return isRtl
      ? 'گوگل لاگ ان ونڈو بند کر دی گئی۔ دوبارہ کوشش کریں۔'
      : 'Google sign-in popup was closed before completing. Please try again.';
  }
  if (code === 'auth/popup-blocked') {
    return isRtl
      ? 'براؤزر نے پاپ اپ ونڈو بلاک کر دی ہے۔ براہِ کرم اس سائٹ کے لیے پاپ اپ کی اجازت دیں۔'
      : 'Browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return isRtl
      ? 'یہ ڈومین فائر بیس میں مجاز نہیں ہے۔ منتظم سے فائر بیس کنسول میں ڈومین شامل کرنے کو کہیں۔'
      : 'This domain is not authorized in Firebase Authentication settings yet.';
  }
  return err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
}

export function AuthScreen() {
  const { lang, setLang, t, isRtl } = useI18n();
  const {
    signInGoogle,
    enterSandbox,
    firebaseUser,
    userProfile,
    signOut,
    activeRole,
    authError: contextAuthError,
    refreshUserProfile,
  } = useData();
  const [signingIn, setSigningIn] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [localAuthError, setLocalAuthError] = useState<string | null>(null);

  const combinedAuthError = localAuthError || contextAuthError;

  const handleGoogleSignIn = async () => {
    setLocalAuthError(null);
    setSigningIn(true);
    try {
      await signInGoogle();
    } catch (err) {
      setLocalAuthError(formatGoogleAuthError(err, isRtl));
    } finally {
      setSigningIn(false);
    }
  };

  const handleCheckApproval = async () => {
    setCheckingStatus(true);
    setLocalAuthError(null);
    try {
      await refreshUserProfile();
    } finally {
      setCheckingStatus(false);
    }
  };

  const isInactiveUser = Boolean(firebaseUser && userProfile?.status === 'inactive');
  const isPendingUser = Boolean(
    firebaseUser && (!userProfile || activeRole === 'pending') && !isInactiveUser
  );

  return (
    <div className="min-h-screen bg-[#F9F8F4] text-[#112A26] flex flex-col">
      <header className="border-b border-[#E2E8E5] bg-white px-6 py-4 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={CREST_SRC}
            alt="Jamia Crest"
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-lg object-cover border border-[#E2E8E5] shrink-0"
          />
          <span className={`font-bold text-lg text-[#0B4F4A] truncate ${isRtl ? 'font-urdu' : 'font-display'}`}>
            {t('appName')}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Globe className="w-4 h-4 text-[#4B635E]" aria-hidden="true" />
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <section className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#E2E8E5] bg-white flex flex-col">
          <div className="relative h-64 sm:h-72 lg:flex-1 lg:min-h-[20rem] w-full bg-[#0B4F4A] overflow-hidden">
            <img
              src={BANNER_SRC}
              alt="Jamia Sayeda Fatima Uz Zahra Lil Banat Courtyard"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#082E2B]/85 via-[#082E2B]/30 to-transparent flex flex-col justify-end p-6 text-white">
              <p className="text-xs tracking-wide text-emerald-100/90 mb-1">
                {t('appSubtitle')}
              </p>
              <h1 className={`text-2xl sm:text-3xl font-bold leading-snug ${isRtl ? 'font-urdu' : 'font-display'}`}>
                {t('appName')}
              </h1>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-[#E2E8E5]">
            <div>
              <div className="flex items-center gap-2 text-[#0D5C53] font-semibold text-sm mb-1">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>{isRtl ? 'نصاب و امتحانات' : 'Curriculum & Exams'}</span>
              </div>
              <p className="text-xs text-[#4B635E] leading-relaxed">
                {isRtl
                  ? 'صرف، نحو، فقہ، ترجمۃ القرآن اور عقائد کی مکمل نگرانی۔'
                  : 'Sarf, Nahw, Fiqh, Tarjuma & Aqeeda tracking with 6 exam cycles.'}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-[#0D5C53] font-semibold text-sm mb-1">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{isRtl ? 'محفوظ کردار سازی' : 'Role-Based Security'}</span>
              </div>
              <p className="text-xs text-[#4B635E] leading-relaxed">
                {isRtl
                  ? 'مہتممہ، معلمات اور سرپرست کے لیے الگ الگ محفوظ رسائی۔'
                  : 'Strict Firestore rules isolating Admin, Ustadha, and Guardian data.'}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-[#0D5C53] font-semibold text-sm mb-1">
                <GraduationCap className="w-4 h-4 shrink-0" />
                <span>{isRtl ? 'اے آئی پرچہ و جانچ' : 'AI Paper & Grading'}</span>
              </div>
              <p className="text-xs text-[#4B635E] leading-relaxed">
                {isRtl
                  ? 'اے آئی معاون پرچہ سازی، او سی آر جانچ اور دو لسانی رزلٹ کارڈ۔'
                  : 'Question bank assembly, OCR answer review, and bilingual PDF report cards.'}
              </p>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-[#E2E8E5] rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          {isInactiveUser || isPendingUser ? (
            <div className="space-y-4 my-auto">
              <div
                className={`w-12 h-12 rounded-xl border flex items-center justify-center ${
                  isInactiveUser
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : 'bg-amber-50 border-amber-200 text-amber-700'
                }`}
              >
                {isInactiveUser ? <Ban className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
              </div>
              <h2 className="text-xl font-bold text-[#112A26]">
                {isInactiveUser ? t('accountInactiveTitle') : t('pendingApprovalTitle')}
              </h2>
              <p className="text-sm text-[#4B635E] leading-relaxed">
                {isInactiveUser ? t('accountInactiveDesc') : t('pendingApprovalDesc')}
              </p>

              {combinedAuthError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {combinedAuthError}
                </div>
              )}

              <div className="text-xs text-[#4B635E] bg-[#F9F8F4] border border-[#E2E8E5] p-3 rounded-lg space-y-1">
                <div>
                  <strong>{isRtl ? 'نام:' : 'Name:'}</strong>{' '}
                  {userProfile?.displayName || firebaseUser?.displayName || '-'}
                </div>
                <div>
                  <strong>{isRtl ? 'ای میل:' : 'Email:'}</strong> {firebaseUser?.email}
                </div>
                <div>
                  <strong>UID:</strong> <span className="font-mono-num">{firebaseUser?.uid}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  disabled={checkingStatus}
                  onClick={handleCheckApproval}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D5C53] text-white text-sm font-medium hover:bg-[#09433D] disabled:opacity-60"
                >
                  <RefreshCw className={`w-4 h-4 ${checkingStatus ? 'animate-spin' : ''}`} />
                  <span>{checkingStatus ? t('loading') : t('checkApprovalStatus')}</span>
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] text-sm font-medium text-[#112A26] hover:bg-[#F1F5F4]"
                >
                  {t('signOut')}
                </button>
                <button
                  type="button"
                  onClick={() => enterSandbox('admin')}
                  className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] text-sm font-medium text-[#0D5C53] hover:bg-[#F3F8F7]"
                >
                  {t('exploreSandbox')}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6 my-auto">
              <div>
                <h2 className="text-xl font-bold text-[#112A26] mb-1">
                  {isRtl ? 'پورٹل میں خوش آمدید' : 'Sign in to Portal'}
                </h2>
                <p className="text-sm text-[#4B635E]">
                  {isRtl
                    ? 'لائیو فائر بیس ڈیٹا بیس تک رسائی کے لیے اپنے گوگل اکاؤنٹ سے لاگ ان کریں۔'
                    : 'Anyone can sign in with Google. An administrator assigns your portal role after your first login.'}
                </p>
              </div>

              {combinedAuthError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {combinedAuthError}
                </div>
              )}

              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-3 px-5 py-3 rounded-xl bg-[#0D5C53] text-white font-semibold text-sm hover:bg-[#09433D] transition-colors disabled:opacity-60"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>{signingIn ? t('loading') : t('signInWithGoogle')}</span>
              </button>

              <div className="border-t border-[#E2E8E5] pt-6">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#4B635E] mb-3">
                  <Users className="w-4 h-4" />
                  <span>{t('selectRolePreview')}</span>
                </div>
                <div className="grid grid-cols-1 gap-2.5">
                  <button
                    type="button"
                    onClick={() => enterSandbox('admin')}
                    className="w-full text-start px-4 py-3 rounded-xl border border-[#CBD5E1] hover:border-[#0D5C53] hover:bg-[#F3F8F7] transition-colors flex items-center justify-between"
                  >
                    <span className="text-sm font-semibold text-[#112A26]">{t('roleAdmin')}</span>
                    <span className="text-xs text-[#0D5C53] font-medium">{t('exploreSandbox')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => enterSandbox('teacher')}
                    className="w-full text-start px-4 py-3 rounded-xl border border-[#CBD5E1] hover:border-[#0D5C53] hover:bg-[#F3F8F7] transition-colors flex items-center justify-between"
                  >
                    <span className="text-sm font-semibold text-[#112A26]">{t('roleTeacher')}</span>
                    <span className="text-xs text-[#0D5C53] font-medium">{t('exploreSandbox')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => enterSandbox('guardian')}
                    className="w-full text-start px-4 py-3 rounded-xl border border-[#CBD5E1] hover:border-[#0D5C53] hover:bg-[#F3F8F7] transition-colors flex items-center justify-between"
                  >
                    <span className="text-sm font-semibold text-[#112A26]">{t('roleGuardian')}</span>
                    <span className="text-xs text-[#0D5C53] font-medium">{t('exploreSandbox')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="pt-6 border-t border-[#E2E8E5] text-xs text-[#64748B] flex items-center justify-between">
            <span>{t('appName')}</span>
            <span>{isRtl ? 'اردو / انگریزی' : 'Bilingual Edition'}</span>
          </div>
        </section>
      </main>
    </div>
  );
}
