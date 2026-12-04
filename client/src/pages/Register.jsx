import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { setCredentials } from '../store/authSlice.js';
import { ThemeToggle } from '../components/ThemeToggle.jsx';
import api from '../api/client.js';
import { School, UserPlus, ArrowLeft, AlertCircle, LogIn } from 'lucide-react';

export const Register = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);

  // If already logged in, reroute immediately to home dashboard
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/app', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [password, setPassword] = useState('');
  const requestedRole = searchParams.get('role');
  const [role, setRole] = useState(['Applicant', 'Student', 'Teacher'].includes(requestedRole) ? requestedRole : 'Applicant');
  const [teacherSerialNumber, setTeacherSerialNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isAlreadyRegistered, setIsAlreadyRegistered] = useState(false);
  const [notice, setNotice] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!fullName || !email || !password || !whatsappNumber) {
      setError('Please fill in all required fields.');
      return;
    }
    if (password.length < 10) {
      setError('Password must be at least 10 characters.');
      return;
    }
    if (role === 'Teacher' && !teacherSerialNumber.trim()) {
      setError('Enter the teacher serial number issued by your administrator.');
      return;
    }

    setLoading(true);
    setError('');
    setNotice('');
    setIsAlreadyRegistered(false);

    try {
      const payload = {
        full_name: fullName,
        email: email.trim().toLowerCase(),
        password,
        whatsapp_number: whatsappNumber.trim(),
      };

      if (role === 'Teacher') {
        const res = await api.post('/staff/teacher-requests', {
          ...payload,
          teacher_serial_number: teacherSerialNumber.trim(),
        });
        setNotice(res.data.message);
        return;
      }

      const res = await api.post('/auth/register', { ...payload, role });

      dispatch(setCredentials(res.data));
      navigate('/app', { replace: true });
    } catch (err) {
      if (err.response?.status === 409 || err.response?.data?.message?.includes('already registered')) {
        setIsAlreadyRegistered(true);
        setError('This email is already registered in AcadeMe.');
      } else {
        const message = err.response?.data?.message || err.message || 'Registration failed';
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredentialResponse = async (response) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/google', {
        credential: response.credential,
        role,
      });
      dispatch(setCredentials(res.data));
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Google registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = () => {
    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

    if (!googleClientId || !window.google?.accounts?.id) {
      setError('Google sign-in is unavailable until a Google Client ID is configured.');
      return;
    }

    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: handleGoogleCredentialResponse,
      auto_select: false,
    });
    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        setError('Google sign-in could not open. Please use the registration form or try again.');
      }
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 sm:p-10 bg-slate-50 dark:bg-zinc-950 transition-colors duration-200">
      <div className="w-full max-w-xl p-8 sm:p-12 rounded-3xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl space-y-8">
        {/* Header Navigation with Breathing Room */}
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center space-x-2 text-xs font-medium text-slate-500 hover:text-indigo-600 dark:hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>

          <div className="flex items-center space-x-3">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              Live Enrollment
            </span>
            <ThemeToggle />
          </div>
        </div>

        {/* Brand Icon & Heading */}
        <div className="text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30">
            <School className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Create Your School Account
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
            Students and applicants can register directly. Teachers must use a serial number issued by an administrator and wait for approval.
          </p>
        </div>

        {/* Error Alert in Rose Red */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs space-y-2">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0" />
              <span className="font-semibold">{error}</span>
            </div>
            {isAlreadyRegistered && (
              <div className="pt-2 flex items-center justify-between border-t border-rose-200/60 dark:border-rose-800/60">
                <span className="text-xs">Already have an account?</span>
                <Link
                  to="/login"
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs flex items-center space-x-1"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Go to Sign In</span>
                </Link>
              </div>
            )}
          </div>
        )}

        {notice && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
            {notice}
          </div>
        )}

        {/* Role Selector Tabs with Breathing Room */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider block">
            Select Your Role in School:
          </label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'Student', label: 'Student' },
              { id: 'Applicant', label: 'Parent / Applicant' },
              { id: 'Teacher', label: 'Teacher' },
            ].map((r) => (
              <button
                type="button"
                key={r.id}
                onClick={() => setRole(r.id)}
                className={`py-3 px-3 rounded-2xl text-xs font-bold border transition ${
                  role === r.id
                    ? 'bg-indigo-50 border-indigo-500 text-indigo-700 dark:bg-indigo-950 dark:border-indigo-500 dark:text-indigo-300 shadow-sm'
                    : 'bg-slate-50 dark:bg-zinc-950 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:border-slate-300'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Form Inputs with Generous Padding */}
        <form onSubmit={handleRegister} className="space-y-5">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Dr. Rajesh Kulkarni"
              className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition"
              required
            />
          </div>

          {role === 'Teacher' && (
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block mb-1.5">Teacher Serial Number</label>
              <input
                type="text"
                value={teacherSerialNumber}
                onChange={(e) => setTeacherSerialNumber(e.target.value.toUpperCase())}
                placeholder="e.g. TCH-2026-001"
                className="w-full bg-slate-50 dark:bg-zinc-950 border border-teal-300 dark:border-teal-800 rounded-2xl px-4 py-3 text-sm font-semibold uppercase text-slate-900 dark:text-white placeholder:normal-case placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:border-teal-500 transition"
                required
              />
              <p className="mt-2 text-xs text-teal-700 dark:text-teal-300">Your account will be created only after the administrator permits this request.</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rajesh@greenwood.edu"
                className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block mb-1.5">
                WhatsApp Phone Number
              </label>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block mb-1.5">
              Password (at least 10 characters)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-6 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm rounded-2xl shadow-lg shadow-indigo-600/30 transition flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            <UserPlus className="w-4 h-4" />
            <span>{loading ? (role === 'Teacher' ? 'Sending Teacher Request...' : 'Creating Your Account...') : (role === 'Teacher' ? 'Request Teacher Access' : `Register Account as ${role}`)}</span>
          </button>
        </form>

        {role !== 'Teacher' && <div className="relative flex items-center justify-center pt-2">
          <div className="border-t border-slate-200 dark:border-zinc-800 w-full" />
          <span className="bg-white dark:bg-zinc-900 px-4 text-xs font-bold uppercase tracking-wider text-slate-400">
            or Quick Sign-In
          </span>
          <div className="border-t border-slate-200 dark:border-zinc-800 w-full" />
        </div>}

        {/* Google SSO Button */}
        {role !== 'Teacher' && <button
          type="button"
          onClick={handleGoogleSignUp}
          disabled={loading}
          className="w-full py-3 px-4 bg-slate-50 hover:bg-slate-100 dark:bg-zinc-950 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-200 font-semibold text-sm rounded-2xl shadow-sm transition flex items-center justify-center space-x-3"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>}

        <p className="text-center text-sm text-slate-500 dark:text-zinc-400">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">
            Sign In here
          </Link>
        </p>
      </div>
    </div>
  );
};
