import { useState } from 'react';
import { Save } from 'lucide-react';
import AppShell from '../components/AppShell';
import { api, getErrMsg } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, updateUserLocal } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [targetRole, setTargetRole] = useState(user?.targetRole || 'Full Stack Developer');
  const [experienceLevel, setExperienceLevel] = useState(user?.experienceLevel || 'Fresher');
  const [skillsText, setSkillsText] = useState((user?.skills || []).join(', '));
  const [bio, setBio] = useState(user?.bio || '');
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.put('/api/auth/profile', {
        name,
        targetRole,
        experienceLevel,
        skills,
        bio
      });
      updateUserLocal(res.data.user);
      setStatus({ ok: true, text: 'Profile updated successfully.' });
    } catch (err) {
      setStatus({ ok: false, text: getErrMsg(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Profile &amp; Preferences</h1>
        <p className="mt-1 text-sm text-slate-400">Customize your target role and technical profile.</p>
      </div>

      <form onSubmit={handleSave} className="iq-glass max-w-2xl rounded-2xl p-6 sm:p-8 space-y-4">
        {status && (
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
              status.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            {status.text}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Full Name</label>
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Email (Read-Only)</label>
            <input
              disabled
              value={user?.email || ''}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090D18]/40 px-4 py-2.5 text-sm text-slate-400"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Target Role</label>
            <input
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Experience Level</label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
            >
              <option value="Fresher">Fresher</option>
              <option value="Junior (1-2 yrs)">Junior (1-2 yrs)</option>
              <option value="Mid-Level (3-5 yrs)">Mid-Level (3-5 yrs)</option>
              <option value="Senior (5+ yrs)">Senior (5+ yrs)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Skills (comma-separated)
          </label>
          <input
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            placeholder="JavaScript, React, Node.js, MongoDB"
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Career Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="iq-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </AppShell>
  );
}
