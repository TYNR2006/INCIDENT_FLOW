import { api } from './api';

export const incidentService = {
  async getDashboardStats() {
    const { data } = await api.get('/dashboard/stats');
    return data.data;
  },

  async listIncidents(params = {}) {
    const { data } = await api.get('/incidents', { params });
    return data.data;
  },

  async getIncident(id) {
    const { data } = await api.get(`/incidents/${id}`);
    return data.data.incident;
  },

  async createIncident(payload) {
    const { data } = await api.post('/incidents', payload);
    return data.data.incident;
  },

  async updateIncident(id, payload) {
    const { data } = await api.patch(`/incidents/${id}`, payload);
    return data.data.incident;
  },

  async assignIncident(id, assignedTo) {
    const { data } = await api.patch(`/incidents/${id}/assign`, { assignedTo });
    return data.data.incident;
  },

  async deleteIncident(id) {
    await api.delete(`/incidents/${id}`);
  },

  async getComments(incidentId) {
    const { data } = await api.get(`/incidents/${incidentId}/comments`);
    return data.data.comments;
  },

  async addComment(incidentId, content) {
    const { data } = await api.post(`/incidents/${incidentId}/comments`, { content });
    return data.data.comment;
  },

  async getIncidentActivity(incidentId) {
    const { data } = await api.get(`/activity/incident/${incidentId}`);
    return data.data.activities;
  },

  async getAllActivity(limit = 25) {
    const { data } = await api.get('/activity', { params: { limit } });
    return data.data.activities;
  },
};
