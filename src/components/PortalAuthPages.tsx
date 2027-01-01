import React, { useState } from 'react';
import {
  ArrowLeft,
  Ban,
  BookOpen,
  CheckCircle2,
  Clock,
  Globe,
  GraduationCap,
  LogIn,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useData } from '../context/DataContext';
import { navigate } from '../lib/router';
import { getPortalHomePath } from '../utils/firestorePayloads';
import {
  reloadAndRefreshCurrentUser,
  resendVerificationEmail,
} from '../lib/firebase';
import { ALLOWED_IMAGE_MIMES, validateUploadFile } from '../services/aiClientService';
import crestImg from '../assets/images/jamia_crest_emblem_1797150206754.jpg';

const CREST_SRC = crestImg;

function formatAuthError(err: unknown, isRtl: boolean): string {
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
      ? 'براؤزر نے پاپ اپ بلاک کر دیا ہے۔ براہِ کرم پاپ اپ کی اجازت دیں۔'
      : 'Browser blocked the sign-in popup. Please allow popups for this site.';
  }
  if (code === 'auth/email-already-in-use') {
    return isRtl
      ? 'یہ ای میل پہلے سے رجسٹرڈ ہے۔ براہِ کرم لاگ ان کریں۔'
      : 'This email address is already registered. Please sign in instead.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return isRtl
      ? 'ای میل یا پاس ورڈ درست نہیں ہے۔'
      : 'Invalid email address or password.';
  }
  if (code === 'auth/weak-password') {
    return isRtl
      ? 'پاس ورڈ کم از کم ۶ حروف کا ہونا چاہیے۔'
      : 'Password must be at least 6 characters long.';
  }
  if (code === 'auth/operation-not-allowed') {
    return isRtl
      ? 'فائر بیس کنسول میں ای میل/پاس ورڈ لاگ ان ابھی فعال نہیں ہے۔ منتظم سے اسے فعال کرنے کو کہیں۔'
      : 'Email/Password sign-in is not enabled in Firebase Authentication yet. Please enable it in Firebase Console or use Google sign-in.';
  }
  if (code === 'auth/unauthorized-domain') {
    return isRtl
      ? 'یہ ڈومین فائر بیس میں مجاز نہیں ہے۔'
      : 'This domain is not authorized in Firebase Authentication settings yet.';
  }
  return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
}

function AuthShell({
  portalLabel,
  accentClass,
  icon,
  children,
}: {
  portalLabel: string;
  accentClass: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  const { lang, setLang, t, isRtl } = useI18n();

  return (
    <div className="min-h-screen bg-[#F9F8F4] text-[#112A26] flex flex-col">
      <header className="border-b border-[#E2E8E5] bg-white px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8E5] text-xs font-medium text-[#334E49] hover:bg-[#F1F5F4] shrink-0"
          >
            <ArrowLeft className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
            <span className="hidden sm:inline">{t('backToPortals')}</span>
          </button>
          <img
            src={CREST_SRC}
            alt="Jamia Crest"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border border-[#E2E8E5] shrink-0"
          />
          <span className={`font-bold text-sm sm:text-base text-[#0B4F4A] truncate ${isRtl ? 'font-urdu' : ''}`}>
            {t('appName')}
          </span>
        </div>

        <div className="flex items-center gap-1.5 bg-[#F1F5F4] p-0.5 rounded-lg border border-[#E2E8E5] shrink-0">
          <Globe className="w-3.5 h-3.5 text-[#4B635E] mx-1 hidden sm:block" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
              lang === 'en' ? 'bg-white text-[#0B4F4A] shadow-xs' : 'text-[#4B635E]'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang('ur')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap font-urdu ${
              lang === 'ur' ? 'bg-white text-[#0B4F4A] shadow-xs' : 'text-[#4B635E]'
            }`}
          >
            اردو
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-2xl bg-white border border-[#E2E8E5] rounded-2xl overflow-hidden shadow-xs">
          <div className={`px-6 py-5 text-white flex items-center gap-3 ${accentClass}`}>
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              {icon}
            </div>
            <div className="min-w-0">
              <div className="text-xs text-emerald-100/90">{t('appName')}</div>
              <h1 className={`text-lg sm:text-xl font-bold truncate ${isRtl ? 'font-urdu leading-[1.8]' : ''}`}>
                {portalLabel}
              </h1>
            </div>
          </div>
          <div className="p-6 sm:p-8">{children}</div>
        </div>
      </main>
    </div>
  );
}

export function RegistrationStatusScreen({ portal }: { portal: 'student' | 'teacher' | 'admin' }) {
  const { t, isRtl } = useI18n();
  const {
    firebaseUser,
    userProfile,
    myStudentRegistration,
    myTeacherRegistration,
    refreshUserProfile,
    signOut,
  } = useData();
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const isEmailVerified = firebaseUser?.emailVerified === true;
  const isInactive = userProfile?.status === 'inactive';
  const studentRegStatus = myStudentRegistration?.status;
  const teacherRegStatus = myTeacherRegistration?.status;
  const effectiveStatus =
    userProfile?.registrationStatus || studentRegStatus || teacherRegStatus || 'pending';
  const isRejected = !isInactive && effectiveStatus === 'rejected';
  const remarks =
    userProfile?.rejectionRemarks ||
    myStudentRegistration?.rejectionRemarks ||
    myTeacherRegistration?.rejectionRemarks ||
    '';
  const accountType =
    userProfile?.accountType || (myTeacherRegistration ? 'teacher' : myStudentRegistration ? 'student' : portal);

  const title = isInactive
    ? t('accountInactiveTitle')
    : isRejected
    ? t('registrationRejectedTitle')
    : t('pendingApprovalTitle');

  const description = isInactive
    ? t('accountInactiveDesc')
    : isRejected
    ? isRtl
      ? 'آپ کی رجسٹریشن درخواست منظور نہیں کی جا سکی۔ نیچے دیے گئے مہتممہ کے ریمارکس ملاحظہ کریں۔'
      : 'Your registration application was not approved. Please review the Administrator remarks below.'
    : accountType === 'teacher'
    ? t('teacherRegSuccessMsg')
    : accountType === 'student'
    ? t('studentRegSuccessMsg')
    : t('pendingApprovalDesc');

  const handleRefresh = async () => {
    setChecking(true);
    setVerifyFeedback(null);
    try {
      await reloadAndRefreshCurrentUser();
      await refreshUserProfile();
    } catch (err) {
      setVerifyFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to refresh account status.',
      });
    } finally {
      setChecking(false);
    }
  };

  const handleResendVerification = async () => {
    setResending(true);
    setVerifyFeedback(null);
    try {
      await resendVerificationEmail();
      setVerifyFeedback({
        type: 'ok',
        text: isRtl
          ? 'تصدیقی ای میل دوبارہ بھیج دی گئی ہے۔ براہِ کرم اپنا ان باکس اور اسپام فولڈر چیک کریں۔'
          : 'Verification email sent. Please check your inbox and spam folder.',
      });
    } catch (err) {
      setVerifyFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : isRtl
            ? 'تصدیقی ای میل بھیجنے میں دشواری پیش آئی۔'
            : 'Could not resend verification email. Please try again later.',
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      portalLabel={title}
      accentClass={isRejected || isInactive ? 'bg-[#7F1D1D]' : 'bg-[#0D5C53]'}
      icon={
        isInactive || isRejected ? <Ban className="w-5 h-5" /> : <Clock className="w-5 h-5" />
      }
    >
      <div className="space-y-5">
        <div
          className={`p-4 rounded-xl border text-sm leading-relaxed ${
            isInactive || isRejected
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          {description}
        </div>

        {firebaseUser && !isEmailVerified && (
          <div className="p-4 rounded-xl border border-amber-300 bg-amber-50/70 space-y-2 text-xs text-amber-950">
            <div className="font-bold">
              {isRtl ? 'ای میل کی تصدیق زیر التواء ہے' : 'Email verification pending'}
            </div>
            <p>
              {isRtl
                ? 'منظوری کے بعد ڈیش بورڈ تک رسائی کے لیے اپنے ای میل ایڈریس کی تصدیق کریں۔'
                : 'Please verify your email address to activate full portal access once approved by the Administrator.'}
            </p>
            <button
              type="button"
              disabled={resending}
              onClick={handleResendVerification}
              className="px-3 py-1.5 rounded-lg bg-amber-800 text-white font-semibold hover:bg-amber-900 disabled:opacity-60"
            >
              {resending
                ? t('loading')
                : isRtl
                ? 'تصدیقی ای میل دوبارہ بھیجیں'
                : 'Resend Verification Email'}
            </button>
          </div>
        )}

        {verifyFeedback && (
          <div
            className={`p-3 rounded-xl border text-xs ${
              verifyFeedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {verifyFeedback.text}
          </div>
        )}

        {isRejected && remarks && (
          <div className="p-4 rounded-xl border border-red-200 bg-white space-y-1">
            <div className="text-xs font-bold text-red-800">{t('rejectionRemarksLabel')}</div>
            <p className="text-sm text-[#112A26]">{remarks}</p>
          </div>
        )}

        <div className="p-4 rounded-xl bg-[#F9F8F4] border border-[#E2E8E5] text-xs text-[#4B635E] space-y-1.5">
          <div>
            <strong>{t('fullName')}:</strong>{' '}
            {userProfile?.displayName || firebaseUser?.displayName || '-'}
          </div>
          <div>
            <strong>{t('emailAddress')}:</strong> {firebaseUser?.email || '-'}{' '}
            {firebaseUser && (
              <span className={isEmailVerified ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                ({isEmailVerified ? (isRtl ? 'تصدیق شدہ' : 'Verified') : (isRtl ? 'غیر تصدیق شدہ' : 'Unverified')})
              </span>
            )}
          </div>
          <div>
            <strong>{t('registrationStatusLabel')}:</strong>{' '}
            <span className="font-semibold uppercase">
              {isInactive ? t('inactive') : effectiveStatus}
            </span>
          </div>
          <div>
            <strong>UID:</strong> <span className="font-mono-num">{firebaseUser?.uid || '-'}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            disabled={checking}
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? t('loading') : t('checkApprovalStatus')}</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              navigate('/');
            }}
            className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-sm font-medium text-[#112A26] hover:bg-[#F1F5F4]"
          >
            {t('signOut')}
          </button>
        </div>
      </div>
    </AuthShell>
  );
}

export function StudentLoginPage() {
  const { t, isRtl } = useI18n();
  const { signInEmailPassword, firebaseUser, userProfile } = useData();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (firebaseUser && userProfile && userProfile.role === 'pending') {
    return <RegistrationStatusScreen portal="student" />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError(t('requiredFieldError'));
      return;
    }
    setSubmitting(true);
    try {
      const profile = await signInEmailPassword(email, password);
      if (profile && profile.role !== 'pending' && profile.status === 'active') {
        navigate(getPortalHomePath(profile.role), true);
      }
    } catch (err) {
      setError(formatAuthError(err, isRtl));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      portalLabel={t('studentLogin')}
      accentClass="bg-[#0D5C53]"
      icon={<GraduationCap className="w-5 h-5" />}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}
        <div>
          <label className="block text-xs font-semibold text-[#334E49] mb-1.5">{t('emailAddress')}</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0D5C53]"
            placeholder="student@example.com"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#334E49] mb-1.5">{t('passwordLabel')}</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0D5C53]"
            placeholder="••••••••"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] disabled:opacity-60"
        >
          <LogIn className="w-4 h-4" />
          <span>{submitting ? t('loading') : t('signInWithEmail')}</span>
        </button>

        <div className="pt-3 text-center">
          <button
            type="button"
            onClick={() => navigate('/student/register')}
            className="text-xs font-semibold text-[#0D5C53] hover:underline"
          >
            {t('noAccountRegister')}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}

export function StudentRegisterPage() {
  const { t, isRtl } = useI18n();
  const { registerStudent, classes, signOut } = useData();
  const [form, setForm] = useState({
    fullName: '',
    fatherName: '',
    dob: '',
    address: '',
    phone: '',
    guardianPhone: '',
    email: '',
    password: '',
    confirmPassword: '',
    requestedClassId: '',
    additionalInfo: '',
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <AuthShell
        portalLabel={t('studentRegister')}
        accentClass="bg-[#0D5C53]"
        icon={<CheckCircle2 className="w-5 h-5" />}
      >
        <div className="space-y-5 text-center">
          <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <p className="text-sm font-medium text-[#112A26] leading-relaxed">
            {t('studentRegSuccessMsg')}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/student/login')}
              className="px-4 py-2.5 rounded-xl bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D]"
            >
              {t('studentLogin')}
            </button>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                navigate('/');
              }}
              className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-sm font-medium text-[#112A26] hover:bg-[#F1F5F4]"
            >
              {t('backToPortals')}
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (
      !form.fullName.trim() ||
      !form.fatherName.trim() ||
      !form.dob ||
      !form.address.trim() ||
      !form.phone.trim() ||
      !form.guardianPhone.trim() ||
      !form.email.trim() ||
      !form.password ||
      !form.confirmPassword ||
      !form.requestedClassId.trim()
    ) {
      setError(t('requiredFieldError'));
      return;
    }
    setSubmitting(true);
    try {
      await registerStudent({ ...form, photoFile });
      setSubmitted(true);
    } catch (err) {
      setError(formatAuthError(err, isRtl));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      portalLabel={t('studentRegister')}
      accentClass="bg-[#0D5C53]"
      icon={<GraduationCap className="w-5 h-5" />}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('fullName')} *</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('fatherName')} *</label>
            <input
              type="text"
              required
              value={form.fatherName}
              onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('dob')} *</label>
            <input
              type="date"
              required
              value={form.dob}
              onChange={(e) => setForm({ ...form, dob: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('requestedClass')} *</label>
            {classes.length > 0 ? (
              <select
                required
                value={form.requestedClassId}
                onChange={(e) => setForm({ ...form, requestedClassId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm bg-white"
              >
                <option value="">{t('selectClass')}</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isRtl ? c.nameUr : c.nameEn}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={form.requestedClassId}
                onChange={(e) => setForm({ ...form, requestedClassId: e.target.value })}
                placeholder={t('requestedClassPlaceholder')}
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
              />
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('phone')} *</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('guardianPhone')} *</label>
            <input
              type="tel"
              required
              value={form.guardianPhone}
              onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('address')} *</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('emailAddress')} *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('passwordLabel')} *</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('confirmPasswordLabel')} *</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('profilePhotograph')}</label>
            <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-[#CBD5E1] text-xs text-[#4B635E] cursor-pointer hover:bg-[#F9F8F4]">
              <Upload className="w-4 h-4 text-[#0D5C53]" />
              <span className="truncate">{photoFile ? photoFile.name : isRtl ? 'تصویر منتخب کریں (اختیاری)' : 'Upload photo (optional)'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  if (file) {
                    const check = validateUploadFile(file, ALLOWED_IMAGE_MIMES);
                    if (!check.valid) {
                      setError(check.error || 'Invalid photo file.');
                      setPhotoFile(null);
                      return;
                    }
                    setError(null);
                  }
                  setPhotoFile(file);
                }}
              />
            </label>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('additionalInfo')}</label>
            <textarea
              rows={2}
              value={form.additionalInfo}
              onChange={(e) => setForm({ ...form, additionalInfo: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-[#0D5C53] text-white text-sm font-semibold hover:bg-[#09433D] disabled:opacity-60"
        >
          {submitting ? t('loading') : t('submitApplication')}
        </button>

        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => navigate('/student/login')}
            className="text-xs font-semibold text-[#0D5C53] hover:underline"
          >
            {t('haveAccountLogin')}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}

export function TeacherLoginPage() {
  const { t, isRtl } = useI18n();
  const { signInEmailPassword, firebaseUser, userProfile } = useData();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (firebaseUser && userProfile && userProfile.role === 'pending') {
    return <RegistrationStatusScreen portal="teacher" />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError(t('requiredFieldError'));
      return;
    }
    setSubmitting(true);
    try {
      const profile = await signInEmailPassword(email, password);
      if (profile && profile.role !== 'pending' && profile.status === 'active') {
        navigate(getPortalHomePath(profile.role), true);
      }
    } catch (err) {
      setError(formatAuthError(err, isRtl));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      portalLabel={t('teacherLogin')}
      accentClass="bg-[#0B4F4A]"
      icon={<BookOpen className="w-5 h-5" />}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}
        <div>
          <label className="block text-xs font-semibold text-[#334E49] mb-1.5">{t('emailAddress')}</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0B4F4A]"
            placeholder="teacher@example.com"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#334E49] mb-1.5">{t('passwordLabel')}</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0B4F4A]"
            placeholder="••••••••"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B4F4A] text-white text-sm font-semibold hover:bg-[#083B37] disabled:opacity-60"
        >
          <LogIn className="w-4 h-4" />
          <span>{submitting ? t('loading') : t('signInWithEmail')}</span>
        </button>

        <div className="pt-3 text-center">
          <button
            type="button"
            onClick={() => navigate('/teacher/register')}
            className="text-xs font-semibold text-[#0B4F4A] hover:underline"
          >
            {t('noAccountRegister')}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}

export function TeacherRegisterPage() {
  const { t, isRtl } = useI18n();
  const { registerTeacher, signOut } = useData();
  const [form, setForm] = useState({
    fullName: '',
    fatherName: '',
    dob: '',
    address: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    qualifications: '',
    teachingExperience: '',
    specialization: '',
    additionalInfo: '',
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <AuthShell
        portalLabel={t('teacherRegister')}
        accentClass="bg-[#0B4F4A]"
        icon={<CheckCircle2 className="w-5 h-5" />}
      >
        <div className="space-y-5 text-center">
          <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <p className="text-sm font-medium text-[#112A26] leading-relaxed">
            {t('teacherRegSuccessMsg')}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/teacher/login')}
              className="px-4 py-2.5 rounded-xl bg-[#0B4F4A] text-white text-sm font-semibold hover:bg-[#083B37]"
            >
              {t('teacherLogin')}
            </button>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                navigate('/');
              }}
              className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-sm font-medium text-[#112A26] hover:bg-[#F1F5F4]"
            >
              {t('backToPortals')}
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (
      !form.fullName.trim() ||
      !form.fatherName.trim() ||
      !form.dob ||
      !form.address.trim() ||
      !form.phone.trim() ||
      !form.email.trim() ||
      !form.password ||
      !form.confirmPassword ||
      !form.qualifications.trim() ||
      !form.teachingExperience.trim() ||
      !form.specialization.trim()
    ) {
      setError(t('requiredFieldError'));
      return;
    }
    setSubmitting(true);
    try {
      await registerTeacher({ ...form, photoFile });
      setSubmitted(true);
    } catch (err) {
      setError(formatAuthError(err, isRtl));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      portalLabel={t('teacherRegister')}
      accentClass="bg-[#0B4F4A]"
      icon={<BookOpen className="w-5 h-5" />}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('fullName')} *</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('fatherName')} *</label>
            <input
              type="text"
              required
              value={form.fatherName}
              onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('dob')} *</label>
            <input
              type="date"
              required
              value={form.dob}
              onChange={(e) => setForm({ ...form, dob: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('phone')} *</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('address')} *</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('qualifications')} *</label>
            <input
              type="text"
              required
              value={form.qualifications}
              onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('teachingExperience')} *</label>
            <input
              type="text"
              required
              value={form.teachingExperience}
              onChange={(e) => setForm({ ...form, teachingExperience: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('specializationSubjects')} *</label>
            <input
              type="text"
              required
              value={form.specialization}
              onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('emailAddress')} *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('passwordLabel')} *</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('confirmPasswordLabel')} *</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('profilePhotograph')}</label>
            <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-[#CBD5E1] text-xs text-[#4B635E] cursor-pointer hover:bg-[#F9F8F4]">
              <Upload className="w-4 h-4 text-[#0B4F4A]" />
              <span className="truncate">{photoFile ? photoFile.name : isRtl ? 'تصویر منتخب کریں (اختیاری)' : 'Upload photo (optional)'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  if (file) {
                    const check = validateUploadFile(file, ALLOWED_IMAGE_MIMES);
                    if (!check.valid) {
                      setError(check.error || 'Invalid photo file.');
                      setPhotoFile(null);
                      return;
                    }
                    setError(null);
                  }
                  setPhotoFile(file);
                }}
              />
            </label>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#334E49] mb-1">{t('additionalInfo')}</label>
            <textarea
              rows={2}
              value={form.additionalInfo}
              onChange={(e) => setForm({ ...form, additionalInfo: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-[#0B4F4A] text-white text-sm font-semibold hover:bg-[#083B37] disabled:opacity-60"
        >
          {submitting ? t('loading') : t('submitApplication')}
        </button>

        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => navigate('/teacher/login')}
            className="text-xs font-semibold text-[#0B4F4A] hover:underline"
          >
            {t('haveAccountLogin')}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}

export function AdminLoginPage() {
  const { t, isRtl } = useI18n();
  const { signInGoogle, firebaseUser, userProfile } = useData();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (firebaseUser && userProfile && userProfile.role === 'pending') {
    return <RegistrationStatusScreen portal="admin" />;
  }

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInGoogle();
    } catch (err) {
      setError(formatAuthError(err, isRtl));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      portalLabel={t('adminLogin')}
      accentClass="bg-[#083B37]"
      icon={<ShieldCheck className="w-5 h-5" />}
    >
      <div className="space-y-5">
        <p className="text-sm text-[#4B635E] leading-relaxed">
          {isRtl
            ? 'ایڈمن پینل تک رسائی صرف تصدیق شدہ انتظامی گوگل اکاؤنٹس کے لیے مخصوص ہے۔ عوامی رجسٹریشن کی اجازت نہیں ہے۔'
            : 'Access to the Admin Panel is strictly restricted to verified, authorized Administrator Google accounts. Public admin registration is disabled.'}
        </p>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogle}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#083B37] text-white text-sm font-semibold hover:bg-[#052926] disabled:opacity-60"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{submitting ? t('loading') : t('signInWithGoogle')}</span>
        </button>
      </div>
    </AuthShell>
  );
}
