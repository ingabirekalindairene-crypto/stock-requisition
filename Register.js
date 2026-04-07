import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../utils/api';
import toast from 'react-hot-toast';

const DEPARTMENTS = ['Administration', 'Finance', 'HR', 'IT', 'Operations', 'Procurement', 'Sales', 'Marketing', 'Legal', 'Other'];

const checkPasswordStrength = (password) => {
  const checks = [
    { label: 'At least 8 characters', pass: password.length >= 8 },
    { label: 'One uppercase letter (A-Z)', pass: /[A-Z]/.test(password) },
    { label: 'One lowercase letter (a-z)', pass: /[a-z]/.test(password) },
    { label: 'One number (0-9)', pass: /[0-9]/.test(password) },
    {
      label: 'One special character (!@#$%...)',
      pass: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)
    },
  ];
  return checks;
};

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '', department: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [showChecks, setShowChecks] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const passwordChecks = checkPasswordStrength(form.password);
  const passwordValid = passwordChecks.every(c => c.pass);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!passwordValid) return toast.error('Please meet all password requirements');
    if (form.password !== form.confirmPassword) return toast.error('Passwords do not match');
    setLoading(true);
    try {
      await API.post('/auth/register', { ...form, role: 'employee' });
      toast.success('Account created! Please log in.');
      navigate('/login');
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      const reqs = err.response?.data?.requirements;
      if (reqs) {
        reqs.forEach(r => toast.error(r));
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-box" style={{ maxWidth: 480 }}>
        <div className="auth-logo">
          <h1>Stock<span>Req</span></h1>
          <p>Create your employee account</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">First Name <span className="required">*</span></label>
              <input type="text" name="firstName" className="form-control" placeholder="John" value={form.firstName} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name <span className="required">*</span></label>
              <input type="text" name="lastName" className="form-control" placeholder="Doe" value={form.lastName} onChange={handleChange} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email Address <span className="required">*</span></label>
            <input type="email" name="email" className="form-control" placeholder="you@company.com" value={form.email} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label className="form-label">Department</label>
            <select name="department" className="form-control" value={form.department} onChange={handleChange}>
              <option value="">Select department</option>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input type="tel" name="phone" className="form-control" placeholder="+250 700 000 000" value={form.phone} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label className="form-label">Password <span className="required">*</span></label>
            <input
              type="password" name="password" className="form-control"
              placeholder="Create a strong password"
              value={form.password}
              onChange={handleChange}
              onFocus={() => setShowChecks(true)}
              required
            />
            {/* Password strength checklist */}
            {showChecks && form.password.length > 0 && (
              <div style={{ marginTop: 8, padding: '10px 12px', background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)' }}>
                <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Password Requirements</p>
                {passwordChecks.map((c, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                    <span style={{ fontSize: 13, color: c.pass ? '#10b981' : '#ef4444' }}>{c.pass ? '✓' : '✗'}</span>
                    <span style={{ fontSize: 12, color: c.pass ? '#10b981' : 'var(--text-muted)' }}>{c.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="form-group">
            <label className="form-label">Confirm Password <span className="required">*</span></label>
            <input
              type="password" name="confirmPassword" className="form-control"
              placeholder="Repeat your password"
              value={form.confirmPassword}
              onChange={handleChange}
              required
              style={{ borderColor: form.confirmPassword && form.password !== form.confirmPassword ? 'var(--danger)' : '' }}
            />
            {form.confirmPassword && form.password !== form.confirmPassword && (
              <p className="form-error">Passwords do not match</p>
            )}
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 8, padding: '11px' }}
            disabled={loading || !passwordValid || form.password !== form.confirmPassword}
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary-light)', fontWeight: 500 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
