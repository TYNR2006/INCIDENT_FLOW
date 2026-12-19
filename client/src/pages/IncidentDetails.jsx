import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Edit3,
  History,
  MessageSquare,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import { incidentService } from '../services/incidentService';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { RoleBadge, SeverityBadge, StatusBadge } from '../components/common/Badges';
import { ErrorBanner, LoadingSpinner } from '../components/common/Feedback';

const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const STATUSES = ['OPEN', 'INVESTIGATING', 'RESOLVED'];

export const IncidentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const toast = useToast();

  const [incident, setIncident] = useState(null);
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', description: '' });
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [incData, commData, actData] = await Promise.all([
        incidentService.getIncident(id),
        incidentService.getComments(id),
        incidentService.getIncidentActivity(id),
      ]);
      setIncident(incData);
      setEditForm({ title: incData.title, description: incData.description });
      setComments(commData);
      setActivities(actData);

      if (isAdmin) {
        const userList = await authService.listUsers();
        setUsers(userList.filter((u) => u.isActive));
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load incident details'));
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const canModify =
    incident &&
    (isAdmin ||
      incident.reporter?._id === user?._id ||
      incident.assignedTo?._id === user?._id);

  const handleFieldUpdate = async (patch, successMsg) => {
    setSavingUpdate(true);
    try {
      const updated = await incidentService.updateIncident(id, patch);
      setIncident(updated);
      const freshActivity = await incidentService.getIncidentActivity(id);
      setActivities(freshActivity);
      toast.success(successMsg);
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, 'Update failed'));
      return false;
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleAssign = async (assignedTo) => {
    setSavingUpdate(true);
    try {
      const updated = await incidentService.assignIncident(id, assignedTo || null);
      setIncident(updated);
      const freshActivity = await incidentService.getIncidentActivity(id);
      setActivities(freshActivity);
      toast.success('Assignment updated');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Assignment failed'));
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (editForm.title.trim().length < 3 || editForm.description.trim().length < 10) {
      toast.error('Title (min 3 chars) and description (min 10 chars) are required');
      return;
    }
    const saved = await handleFieldUpdate(
      { title: editForm.title.trim(), description: editForm.description.trim() },
      'Incident details updated'
    );
    if (saved) setEditing(false);
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    setCommentError('');
    if (!commentText.trim()) {
      setCommentError('Comment cannot be empty.');
      return;
    }
    setPostingComment(true);
    try {
      const created = await incidentService.addComment(id, commentText.trim());
      setComments((prev) => [...prev, created]);
      setCommentText('');
      const freshActivity = await incidentService.getIncidentActivity(id);
      setActivities(freshActivity);
      toast.success('Comment posted');
    } catch (err) {
      setCommentError(getErrorMessage(err, 'Failed to post comment'));
    } finally {
      setPostingComment(false);
    }
  };

  const handleDelete = async () => {
    try {
      await incidentService.deleteIncident(id);
      toast.success('Incident deleted');
      navigate('/incidents');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete incident'));
    }
  };

  if (loading) return <LoadingSpinner label="Loading incident details..." />;
  if (error) return <ErrorBanner message={error} onRetry={loadAll} />;
  if (!incident) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/incidents"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Incidents
        </Link>

        <div className="flex items-center gap-2">
          {canModify && incident.status !== 'RESOLVED' && (
            <button
              type="button"
              disabled={savingUpdate}
              onClick={() => handleFieldUpdate({ status: 'RESOLVED' }, 'Incident marked as resolved')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              Resolve Incident
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-sm font-medium hover:bg-rose-100"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          )}
        </div>
      </div>

      {confirmDelete && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-rose-900">
            Permanently delete {incident.incidentId} and all associated comments/logs?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Incident Details + Comments */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-sm font-semibold text-indigo-600">
                  {incident.incidentId}
                </span>
                <SeverityBadge severity={incident.severity} />
                <StatusBadge status={incident.status} />
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                  {incident.category}
                </span>
              </div>
              {canModify && !editing && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-indigo-600"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
              )}
            </div>

            {editing ? (
              <form onSubmit={handleSaveEdit} className="space-y-4 mt-4">
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-medium"
                />
                <textarea
                  rows={4}
                  value={editForm.description}
                  onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingUpdate}
                    className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            ) : (
              <>
                <h1 className="text-xl font-bold text-slate-900">{incident.title}</h1>
                <p className="mt-3 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {incident.description}
                </p>
              </>
            )}
          </div>

          {/* Comments */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="w-4 h-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Investigation Notes & Comments ({comments.length})
              </h2>
            </div>

            {comments.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                No comments yet. Share investigation findings or status updates below.
              </p>
            ) : (
              <div className="space-y-4 mb-6">
                {comments.map((c) => (
                  <div
                    key={c._id}
                    className="p-4 rounded-lg bg-slate-50 border border-slate-200/80"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {c.author?.name || 'Unknown'}
                        </span>
                        {c.author?.role && <RoleBadge role={c.author.role} />}
                      </div>
                      <span className="text-xs text-slate-500">
                        {new Date(c.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{c.content}</p>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddComment} className="space-y-2">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add investigation update, root cause note, or mitigation step..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {commentError && <p className="text-xs text-rose-600">{commentError}</p>}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={postingComment}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  {postingComment ? 'Posting...' : 'Post Comment'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right: Triage Controls & Activity Timeline */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Incident Controls</h2>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Status</label>
              <select
                disabled={!canModify || savingUpdate}
                value={incident.status}
                onChange={(e) =>
                  handleFieldUpdate({ status: e.target.value }, 'Status updated')
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white disabled:bg-slate-100"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Severity</label>
              <select
                disabled={!canModify || savingUpdate}
                value={incident.severity}
                onChange={(e) =>
                  handleFieldUpdate({ severity: e.target.value }, 'Severity updated')
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white disabled:bg-slate-100"
              >
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Assigned Engineer
              </label>
              {isAdmin ? (
                <select
                  disabled={savingUpdate}
                  value={incident.assignedTo?._id || ''}
                  onChange={(e) => handleAssign(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="">Unassigned</option>
                  {users
                    .filter((u) => u.role === 'ENGINEER')
                    .map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.team})
                    </option>
                    ))}
                </select>
              ) : (
                <p className="text-sm font-medium text-slate-800 py-1.5">
                  {incident.assignedTo?.name || 'Unassigned'}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> Reporter
                </span>
                <span className="font-medium text-slate-900">
                  {incident.reporter?.name || 'Unknown'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Team</span>
                <span className="font-medium text-slate-900">{incident.team}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Created
                </span>
                <span>{new Date(incident.createdAt).toLocaleString()}</span>
              </div>
              {incident.resolvedAt && (
                <div className="flex items-center justify-between text-emerald-700">
                  <span>Resolved</span>
                  <span>{new Date(incident.resolvedAt).toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Activity History */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center gap-2 mb-4">
              <History className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-semibold text-slate-900">Activity History</h2>
            </div>

            {activities.length === 0 ? (
              <p className="text-xs text-slate-500">No activity recorded.</p>
            ) : (
              <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
                {activities.map((act) => (
                  <li key={act._id} className="text-xs">
                    <p className="font-semibold text-slate-900">
                      {act.action.replaceAll('_', ' ')}
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      by <span className="font-medium">{act.user?.name || 'System'}</span>
                      {act.previousValue && act.newValue && (
                        <span>
                          {' '}
                          ({act.previousValue} → {act.newValue})
                        </span>
                      )}
                      {!act.previousValue && act.newValue && <span> ({act.newValue})</span>}
                    </p>
                    {act.details && <p className="text-slate-500 mt-0.5">{act.details}</p>}
                    <p className="text-slate-400 mt-0.5">
                      {new Date(act.createdAt).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
