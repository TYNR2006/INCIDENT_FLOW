import { useEffect, useState } from 'react';
import { Shield, UserCheck, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { RoleBadge } from '../components/common/Badges';

export const Profile = () => {
  const { user, isAdmin, updateProfile } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [team, setTeam] = useState(user?.team || '');
  const [saving, setSaving] = useState(false);

  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      setLoadingUsers(true);
      authService
        .listUsers()
        .then(setUsers)
        .catch((err) => toast.error(getErrorMessage(err, 'Failed to load users')))
        .finally(() => setLoadingUsers(false));
    }
  }, [isAdmin, toast]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Name must be at least 2 characters');
      return;
    }
    if (team.trim().length < 2) {
      toast.error('Team must be at least 2 characters');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ name: name.trim(), team: team.trim() || 'Platform' });
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      const updated = await authService.updateUserRole(userId, { role: newRole });
      setUsers((prev) => prev.map((u) => (u._id === userId ? updated : u)));
      toast.success(`Updated ${updated.name}'s role to ${updated.role}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update role'));
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Profile & Team</h1>
        <p className="text-sm text-slate-500">
          Manage your engineering profile and workspace role permissions.
        </p>
      </div>

      {/* Profile Form */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">Your Account</h2>
          </div>
          <RoleBadge role={user?.role} />
        </div>

        <form onSubmit={handleProfileSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Team</label>
            <input
              type="text"
              value={team}
              onChange={(e) => setTeam(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex items-center justify-between pt-2">
            <span className="text-xs text-slate-500">Email: {user?.email}</span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Profile
            </button>
          </div>
        </form>
      </div>

      {/* Admin User Management */}
      {isAdmin && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="w-5 h-5 text-purple-600" />
            <h2 className="text-base font-semibold text-slate-900">User & Role Management</h2>
          </div>

          {loadingUsers ? (
            <p className="text-sm text-slate-500">Loading team members...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 pr-4">Team</th>
                    <th className="py-2.5">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td className="py-3 pr-4 font-medium text-slate-900">{u.name}</td>
                      <td className="py-3 pr-4 text-slate-600">{u.email}</td>
                      <td className="py-3 pr-4 text-slate-600">{u.team}</td>
                      <td className="py-3">
                        <select
                          aria-label={`Role for ${u.name}`}
                          disabled={u._id === user?._id}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u._id, e.target.value)}
                          className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-medium bg-white disabled:bg-slate-100"
                        >
                          <option value="ENGINEER">ENGINEER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
