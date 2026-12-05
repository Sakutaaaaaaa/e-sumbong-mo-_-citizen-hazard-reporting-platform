import React, { useState } from 'react';
import {
  Shield,
  User,
  Building2,
  Lock,
  Mail,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import { AuthUser } from '../types';
import {
  DEMO_USERS,
  saveAuthSession,
  RegistrationData
} from '../utils/auth';
import { loginUserApi, registerUserApi } from '../services/userApi';
import { MONTALBAN_BARANGAYS } from '../data/mockData';

interface LoginPageProps {
  onLoginSuccess: (user: AuthUser) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [activeTab, setActiveTab] = useState<'resident' | 'staff' | 'register'>('resident');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Resident & Staff Form state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Registration Form state
  const [regData, setRegData] = useState<RegistrationData>({
    name: '',
    email: '',
    phone: '',
    barangay: MONTALBAN_BARANGAYS[0] || 'Barangay San Jose',
    password: '',
    confirmPassword: '',
  });

  const handleResidentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    const res = await loginUserApi(
      identifier || DEMO_USERS.resident.email,
      password || 'user1234',
      'citizen'
    );
    setIsLoading(false);

    if (res.success && res.user) {
      saveAuthSession(res.user, rememberMe);
      onLoginSuccess(res.user);
    } else {
      setErrorMsg(res.error || 'Invalid credentials. Please try again.');
    }
  };

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    const res = await loginUserApi(
      identifier || DEMO_USERS.dispatcher.staffId || '',
      password || 'admin1234',
      'admin'
    );
    setIsLoading(false);

    if (res.success && res.user) {
      saveAuthSession(res.user, rememberMe);
      onLoginSuccess(res.user);
    } else {
      setErrorMsg(res.error || 'Invalid staff credentials. Please check your Staff ID.');
    }
  };

  const handleRegistrationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    const res = await registerUserApi(regData);
    setIsLoading(false);

    if (res.success && res.user) {
      saveAuthSession(res.user, rememberMe);
      onLoginSuccess(res.user);
    } else {
      setErrorMsg(res.error || 'Please fill in all registration fields correctly.');
    }
  };

  // Quick 1-click Demo Logins
  const handleQuickLogin = (userKey: 'resident' | 'dispatcher' | 'engineer') => {
    const demo = DEMO_USERS[userKey];
    if (demo) {
      saveAuthSession(demo, true);
      onLoginSuccess(demo);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#172B3A] flex flex-col justify-between selection:bg-[#0F7375]/20 selection:text-[#163A5F]">
      {/* Top Banner / Municipal Header */}
      <header className="border-b border-[#102A45] bg-[#163A5F] text-white px-3 sm:px-4 py-2.5 sm:py-3 shadow-xs">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1.5 sm:gap-2 text-xs">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <span className="font-semibold tracking-wide text-white text-[11px] sm:text-xs">
              Bayan ng Montalban (Rodriguez), Lalawigan ng Rizal
            </span>
            <span className="text-white/40 hidden sm:inline">·</span>
            <span className="text-slate-300 hidden sm:inline">Official Public Safety & Triage Portal</span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 text-[11px] text-slate-200">
            <span className="hidden xs:inline">MDRRMO 24/7:</span>
            <a
              href="tel:0289480288"
              className="font-mono font-bold px-2 py-0.5 rounded bg-[#805500] hover:bg-[#694500] text-white transition-colors"
            >
              (02) 8948-0288
            </a>
            <span className="text-white/30">|</span>
            <a
              href="tel:911"
              className="font-mono font-bold px-2.5 py-1 rounded bg-[#C62828] text-white hover:bg-[#A92020] transition-colors"
            >
              911
            </a>
          </div>
        </div>
      </header>

      {/* Main Authentication Section */}
      <main className="flex-1 flex items-center justify-center px-3 sm:px-4 py-5 sm:py-12">
        <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-stretch">
          {/* Left Panel: Municipal Context & Features */}
          <div className="order-2 lg:order-1 lg:col-span-5 bg-gradient-to-br from-[#E9F1F7] via-[#F4F7FA] to-[#E6F3F3] border border-[#D7E0E8] border-t-4 border-t-[#163A5F] rounded-2xl p-5 sm:p-8 flex flex-col justify-between text-[#172B3A] shadow-lg relative overflow-hidden">
            <div className="absolute -top-24 -left-24 w-64 h-64 bg-[#0F7375]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -right-24 w-56 h-56 bg-[#163A5F]/10 rounded-full blur-3xl pointer-events-none" />

            <div className="space-y-5 relative z-10">
              <div className="space-y-2.5">
                <img
                  src="/assets/aistudio/logo_transparent_counters_f5d52fae.png"
                  alt="iUlat Montalban"
                  className="h-14 sm:h-16 w-auto object-contain object-left select-none"
                />
                <h1 className="sr-only">iUlat Montalban</h1>
                <div>
                  <p className="inline-block px-2.5 py-0.5 rounded bg-[#805500] text-white text-[12px] leading-[16px] font-bold">
                    Citizen Hazard Reporting & Dispatch
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <h2 className="text-[20px] leading-[28px] font-bold text-[#163A5F]">
                  Mabilisang Aksyon sa mga Panganib sa Montalban
                </h2>
                <p className="text-[14px] leading-[20px] font-normal text-[#475569]">
                  Ang opisyal na digital platform ng Bayan ng Rodriguez (Montalban), Rizal para sa
                  mga sumbong sa lubak, pagbaha sa ilog at kanal, nakalaylay na kable, at sirang ilaw
                  sa kalsada.
                </p>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-[#D7E0E8] text-xs">
                <div className="flex items-start gap-2 text-[#172B3A]">
                  <CheckCircle2 className="w-4 h-4 text-[#0F7375] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#163A5F]">Geo-Referenced Triage:</strong> Awtomatikong naiuugnay sa mapa at municipal departments.
                  </span>
                </div>
                <div className="flex items-start gap-2 text-[#172B3A]">
                  <CheckCircle2 className="w-4 h-4 text-[#0F7375] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#163A5F]">Tracking & Notifications:</strong> May IUM ticket ID at live update sa status ng repair.
                  </span>
                </div>
                <div className="flex items-start gap-2 text-[#172B3A]">
                  <CheckCircle2 className="w-4 h-4 text-[#0F7375] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#163A5F]">ISO 25010 Evaluated:</strong> Ligtas, mabilis, at de-kalidad na software ng komunidad.
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Demo Launchers (Desktop left column) */}
            <div className="hidden lg:block pt-6 mt-6 border-t border-[#D7E0E8] relative z-10">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#805500] block mb-2">
                Fast Demo Access (1-Click)
              </span>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleQuickLogin('resident')}
                  className="w-full min-h-[44px] text-left p-2.5 rounded-xl bg-[#FFFFFF]/80 hover:bg-[#FFFFFF] border border-[#D7E0E8] hover:border-[#0F7375] text-xs font-semibold text-[#163A5F] shadow-2xs transition-all flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-[#805500]" />
                    <div>
                      <div>Resident (Mahathir Kusain)</div>
                      <div className="text-[10px] text-[#64748B] font-normal">Brgy. San Jose, Montalban</div>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#805500]" />
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('dispatcher')}
                  className="w-full min-h-[44px] text-left p-2.5 rounded-xl bg-[#FFFFFF]/80 hover:bg-[#FFFFFF] border border-[#D7E0E8] hover:border-[#0F7375] text-xs font-semibold text-[#163A5F] shadow-2xs transition-all flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#0F7375]" />
                    <div>
                      <div>LGU MDRRMO Triage Lead</div>
                      <div className="text-[10px] text-[#64748B] font-normal">Staff ID: MDRRMO-DISP-08</div>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#0F7375]" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Panel: Interactive Form Box */}
          <div className="order-1 lg:order-2 lg:col-span-7 bg-[#FFFFFF] rounded-2xl border border-[#D7E0E8] shadow-lg p-4 sm:p-8 flex flex-col justify-between">
            <div>
              {/* Compact Mobile Brand Header */}
              <div className="flex lg:hidden items-center justify-between gap-3 pb-4 mb-4 border-b border-[#D7E0E8]">
                <div className="flex flex-col gap-1">
                  <img
                    src="/assets/aistudio/logo_transparent_counters_f5d52fae.png"
                    alt="iUlat Montalban"
                    className="h-10 w-auto object-contain object-left select-none"
                  />
                  <div className="text-[11px] text-[#0F7375] font-semibold">
                    Citizen Hazard Reporting & Dispatch
                  </div>
                </div>
              </div>

              {/* Tab Selector */}
              <div className="grid grid-cols-3 sm:flex items-center p-1 bg-[#F4F7FA] border border-[#D7E0E8] rounded-xl gap-1 mb-5 text-[11px] sm:text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('resident');
                    setErrorMsg('');
                  }}
                  className={`min-h-[42px] sm:min-h-0 flex-1 py-2 px-1.5 sm:px-2 rounded-lg whitespace-nowrap transition-all flex items-center justify-center gap-1 sm:gap-1.5 ${
                    activeTab === 'resident'
                      ? 'bg-[#163A5F] text-white shadow-xs'
                      : 'text-[#64748B] hover:text-[#172B3A]'
                  }`}
                >
                  <User className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'resident' ? 'text-[#D99516]' : 'text-[#0F7375]'}`} />
                  <span className="sm:hidden">Citizen</span>
                  <span className="hidden sm:inline">Mamamayan (Citizen)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('staff');
                    setErrorMsg('');
                  }}
                  className={`min-h-[42px] sm:min-h-0 flex-1 py-2 px-1.5 sm:px-2 rounded-lg whitespace-nowrap transition-all flex items-center justify-center gap-1 sm:gap-1.5 ${
                    activeTab === 'staff'
                      ? 'bg-[#163A5F] text-white shadow-xs'
                      : 'text-[#64748B] hover:text-[#172B3A]'
                  }`}
                >
                  <Shield className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'staff' ? 'text-[#D99516]' : 'text-[#0F7375]'}`} />
                  <span className="sm:hidden">LGU Staff</span>
                  <span className="hidden sm:inline">LGU Command Staff</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('register');
                    setErrorMsg('');
                  }}
                  className={`min-h-[42px] sm:min-h-0 flex-1 py-2 px-1.5 sm:px-2 rounded-lg whitespace-nowrap transition-all flex items-center justify-center gap-1 sm:gap-1.5 ${
                    activeTab === 'register'
                      ? 'bg-[#163A5F] text-white shadow-xs'
                      : 'text-[#64748B] hover:text-[#172B3A]'
                  }`}
                >
                  <span>Magparehistro</span>
                </button>
              </div>

              {/* Error feedback banner */}
              {errorMsg && (
                <div className="mb-4 p-3 rounded-xl bg-[#C62828]/10 border border-[#C62828]/30 text-xs text-[#C62828] flex items-start gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 text-[#C62828] shrink-0 mt-0.5" />
                  <span className="leading-snug">{errorMsg}</span>
                </div>
              )}

              {/* TAB 1: RESIDENT CITIZEN LOGIN */}
              {activeTab === 'resident' && (
                <form onSubmit={handleResidentSubmit} className="space-y-4">
                  <div>
                    <h3 className="text-[20px] leading-[28px] font-bold text-[#172B3A]">
                      Mag-login bilang Mamamayan
                    </h3>
                    <p className="text-[14px] leading-[20px] font-normal text-[#64748B]">
                      Isumbong ang mga panganib sa iyong barangay at subaybayan ang aksyon ng Munisipyo.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#172B3A] mb-1">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-3.5" />
                        <input
                          type="text"
                          required
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder="kusainmatt@gmail.com"
                          className="w-full min-h-[44px] pl-9 pr-3 py-2.5 text-[14px] leading-[20px] font-normal bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375] focus:border-[#0F7375] transition"
                        />
                      </div>
                      <span className="text-[10px] text-[#64748B] mt-1 block">
                        Tip: Gamitin ang demo email <code className="text-[#0F7375] font-mono font-semibold">kusainmatt@gmail.com</code> (password: <code className="text-[#0F7375] font-mono font-semibold">user1234</code>)
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-[#172B3A]">Password</label>
                        <span className="text-[11px] text-[#0F7375] font-semibold hover:underline cursor-pointer">
                          Nakalimutan ang password?
                        </span>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-3.5" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Ilagay ang iyong password"
                          className="w-full min-h-[44px] pl-9 pr-11 py-2.5 text-[14px] leading-[20px] font-normal bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375] focus:border-[#0F7375] transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label="Toggle password visibility"
                          className="absolute right-1 top-0.5 min-w-[40px] min-h-[40px] flex items-center justify-center text-[#64748B] hover:text-[#172B3A]"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <label className="flex items-center gap-2.5 cursor-pointer text-[#64748B] min-h-[36px]">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="w-4 h-4 accent-[#0F7375] rounded-sm border-[#D7E0E8] focus:ring-[#0F7375]"
                        />
                        <span>Tandaan ang device na ito</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full min-h-[48px] py-3 px-4 bg-[#163A5F] hover:bg-[#102D4B] disabled:opacity-60 text-white rounded-xl text-[14px] leading-[20px] font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 mt-2 active:scale-[0.99]"
                    >
                      {isLoading ? (
                        <span>Nagla-login...</span>
                      ) : (
                        <>
                          <span>Pumasok sa iUlat Montalban</span>
                          <ArrowRight className="w-4 h-4 text-[#D99516]" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 2: LGU STAFF / MUNICIPAL DISPATCH LOGIN */}
              {activeTab === 'staff' && (
                <form onSubmit={handleStaffSubmit} className="space-y-4">
                  <div>
                    <h3 className="text-[20px] leading-[28px] font-bold text-[#172B3A]">
                      LGU Command Center Staff Login
                    </h3>
                    <p className="text-[14px] leading-[20px] font-normal text-[#64748B]">
                      Para sa mga triage officer, engineering inspectors, at field responders ng Bayan ng Rodriguez.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#172B3A] mb-1">
                        Staff ID o Opisyal na Email
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-[#64748B] absolute left-3 top-3.5" />
                        <input
                          type="text"
                          required
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder="MDRRMO-DISP-08 o meo.montalban@gmail.com"
                          className="w-full min-h-[44px] pl-9 pr-3 py-2.5 text-[14px] leading-[20px] font-normal bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375] focus:border-[#0F7375] transition"
                        />
                      </div>
                      <span className="text-[10px] text-[#64748B] mt-1 block">
                        Tip: Gamitin ang Staff ID <code className="text-[#0F7375] font-mono font-semibold">MDRRMO-DISP-08</code> o <code className="text-[#0F7375] font-mono font-semibold">MEO-ENG-14</code> (password: <code className="text-[#0F7375] font-mono font-semibold">admin1234</code>)
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-[#172B3A]">Password</label>
                        <span className="text-[11px] text-[#0F7375] font-semibold hover:underline cursor-pointer">
                          Humiling ng IT reset
                        </span>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-3.5" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Ilagay ang iyong staff password"
                          className="w-full min-h-[44px] pl-9 pr-11 py-2.5 text-[14px] leading-[20px] font-normal bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375] focus:border-[#0F7375] transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label="Toggle password visibility"
                          className="absolute right-1 top-0.5 min-w-[40px] min-h-[40px] flex items-center justify-center text-[#64748B] hover:text-[#172B3A]"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <label className="flex items-center gap-2.5 cursor-pointer text-[#64748B] min-h-[36px]">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="w-4 h-4 accent-[#0F7375] rounded-sm border-[#D7E0E8] focus:ring-[#0F7375]"
                        />
                        <span>Panatilihing naka-login sa terminal</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full min-h-[48px] py-3 px-4 bg-[#163A5F] hover:bg-[#102D4B] disabled:opacity-60 text-white rounded-xl text-[14px] leading-[20px] font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 mt-2 active:scale-[0.99]"
                    >
                      {isLoading ? (
                        <span>Pinapatunayan ang Staff Credentials...</span>
                      ) : (
                        <>
                          <Shield className="w-4 h-4 text-[#D99516]" />
                          <span>Pumasok sa Operations Command Center</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: REGISTER NEW CITIZEN */}
              {activeTab === 'register' && (
                <form onSubmit={handleRegistrationSubmit} className="space-y-3.5">
                  <div>
                    <h3 className="text-[20px] leading-[28px] font-bold text-[#172B3A]">
                      Rehistrasyon ng Mamamayan ng Montalban
                    </h3>
                    <p className="text-[14px] leading-[20px] font-normal text-[#64748B]">
                      Maging aktibong bahagi sa pagpapanatili ng kaligtasan at kaayusan ng Rodriguez, Rizal.
                    </p>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-[#172B3A] mb-1">
                        Buong Pangalan *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        value={regData.name}
                        onChange={(e) => setRegData({ ...regData, name: e.target.value })}
                        placeholder="Halimbawa: Juan D. Dela Cruz"
                        className="w-full min-h-[44px] px-3 py-2 text-[14px] leading-[20px] font-normal bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#172B3A] mb-1">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          value={regData.email}
                          onChange={(e) => setRegData({ ...regData, email: e.target.value })}
                          placeholder="juan@gmail.com"
                          className="w-full min-h-[44px] px-3 py-2 text-[14px] leading-[20px] font-normal bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#172B3A] mb-1">
                          Mobile Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={regData.phone}
                          onChange={(e) => setRegData({ ...regData, phone: e.target.value })}
                          placeholder="0917 123 4567"
                          className="w-full min-h-[44px] px-3 py-2 text-[14px] leading-[20px] font-normal bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-[#172B3A] mb-1">
                        Barangay sa Montalban *
                      </label>
                      <select
                        value={regData.barangay}
                        onChange={(e) => setRegData({ ...regData, barangay: e.target.value })}
                        className="w-full min-h-[44px] px-3 py-2 text-[14px] leading-[20px] font-normal bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                      >
                        {MONTALBAN_BARANGAYS.map((b: string) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#172B3A] mb-1">
                          Password (min 6 chars) *
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={regData.password}
                          onChange={(e) => setRegData({ ...regData, password: e.target.value })}
                          placeholder="••••••••"
                          className="w-full min-h-[44px] px-3 py-2 text-[14px] leading-[20px] font-normal bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#172B3A] mb-1">
                          Kumpirmahin ang Password *
                        </label>
                        <input
                          type="password"
                          required
                          value={regData.confirmPassword}
                          onChange={(e) => setRegData({ ...regData, confirmPassword: e.target.value })}
                          placeholder="••••••••"
                          className="w-full min-h-[44px] px-3 py-2 text-[14px] leading-[20px] font-normal bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:bg-[#FFFFFF] focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full min-h-[48px] py-3 px-4 bg-[#0F7375] hover:bg-[#0B5A5C] disabled:opacity-60 text-white rounded-xl text-[14px] leading-[20px] font-bold shadow-md transition-all flex items-center justify-center gap-2 mt-2 active:scale-[0.99]"
                    >
                      {isLoading ? (
                        <span>Kinukumpleto ang Rehistrasyon...</span>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Magrehistro at Magpatuloy sa iUlat</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* Mobile Fast Demo Access */}
              <div className="lg:hidden mt-5 pt-4 border-t border-[#D7E0E8]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#163A5F] block mb-2.5">
                  Fast Demo Access (1-Tap Mobile)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('resident')}
                    className="w-full min-h-[48px] text-left px-3.5 py-2.5 rounded-xl bg-[#F4F7FA] hover:bg-[#0F7375]/10 border border-[#D7E0E8] text-xs font-semibold text-[#172B3A] transition-all flex items-center justify-between active:scale-[0.99]"
                  >
                    <div className="flex items-center gap-2.5">
                      <User className="w-4 h-4 text-[#0F7375] shrink-0" />
                      <div>
                        <div className="font-bold text-[#163A5F]">Citizen Demo</div>
                        <div className="text-[10px] text-[#64748B]">Mahathir Kusain · San Jose</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#0F7375] shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('dispatcher')}
                    className="w-full min-h-[48px] text-left px-3.5 py-2.5 rounded-xl bg-[#F4F7FA] hover:bg-[#163A5F]/10 border border-[#D7E0E8] text-xs font-semibold text-[#172B3A] transition-all flex items-center justify-between active:scale-[0.99]"
                  >
                    <div className="flex items-center gap-2.5">
                      <Shield className="w-4 h-4 text-[#163A5F] shrink-0" />
                      <div>
                        <div className="font-bold text-[#163A5F]">LGU Staff Demo</div>
                        <div className="text-[10px] text-[#64748B]">MDRRMO-DISP-08</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#163A5F] shrink-0" />
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom info link */}
            <div className="mt-6 pt-4 border-t border-[#D7E0E8] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#64748B]">
              <span>Bayan ng Rodriguez · ISO/IEC 25010 Evaluated</span>
              <div className="flex items-center gap-3">
                <span className="hover:text-[#163A5F] cursor-pointer">Privacy Notice</span>
                <span>·</span>
                <span className="hover:text-[#163A5F] cursor-pointer">Citizen Charter</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Hotlines Bar */}
      <footer className="border-t border-[#D7E0E8] bg-[#FFFFFF] text-[#64748B] text-xs py-4 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="text-[11px]">
            <span className="text-[#163A5F] font-bold">iUlat Montalban</span> · Citizen Hazard Reporting System of Rodriguez, Rizal
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
            <span>PNP Rodriguez: <strong className="text-[#172B3A]">(02) 8941-0176</strong></span>
            <span>·</span>
            <span>BFP Rodriguez: <strong className="text-[#172B3A]">(02) 8948-0322</strong></span>
            <span>·</span>
            <span>MHO Ambulance: <strong className="text-[#172B3A]">(02) 8948-0333</strong></span>
          </div>
        </div>
      </footer>
    </div>
  );
};