'use strict';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp, initStore } = require('../server');

let server;
let baseUrl;
let userToken;
let adminToken;

async function req(path, opts = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers || {})
    }
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, data: json };
}

describe('INTERVIEWIQ API Integration Tests', () => {
  before(async () => {
    await initStore();
    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
  });

  it('GET /api/health returns 200 OK', async () => {
    const res = await req('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
    assert.equal(res.data.service, 'INTERVIEWIQ API');
  });

  it('Registers a user, logs in, and rejects unauthenticated /api/auth/me with 401', async () => {
    const unauth = await req('/api/auth/me');
    assert.equal(unauth.status, 401);

    const email = `tester_${Date.now()}@interviewiq.ai`;
    const reg = await req('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'Test User', email, password: 'Password123' })
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    userToken = reg.data.token;

    const me = await req('/api/auth/me', {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, email);
  });

  it('Enforces 403 Forbidden on admin routes for regular users and allows demo admin', async () => {
    const forbidden = await req('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.equal(forbidden.status, 403);

    const adminLogin = await req('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@interviewiq.ai', password: 'Admin@123' })
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.data.token;

    const adminDash = await req('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(adminDash.status, 200);
    assert.ok(adminDash.data.overview.totalQuestions >= 20);
  });

  it('Runs complete mock interview lifecycle: start -> answer -> next -> finish -> report -> delete', async () => {
    const start = await req('/api/interviews/start', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        jobRole: 'Backend Developer',
        experienceLevel: 'Fresher',
        interviewType: 'Technical',
        difficulty: 'Medium',
        totalQuestions: 2
      })
    });
    assert.equal(start.status, 201);
    const id = start.data.interview._id;
    const q1 = start.data.currentQuestion;

    const ans1 = await req(`/api/interviews/${id}/answer`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        questionId: q1._id,
        answer: 'We use stateless JWT validation paired with sliding-window rate limiting to return 429 cleanly.'
      })
    });
    assert.equal(ans1.status, 200);
    assert.ok(ans1.data.question.evaluation.technicalAccuracy >= 0);

    const nextQ = await req(`/api/interviews/${id}/next-question`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.equal(nextQ.status, 201);
    assert.equal(nextQ.data.done, false);

    const finish = await req(`/api/interviews/${id}/finish`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ durationSeconds: 180 })
    });
    assert.equal(finish.status, 200);
    assert.equal(finish.data.interview.status, 'completed');

    const report = await req(`/api/interviews/${id}/report`, {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.equal(report.status, 200);
    assert.ok(typeof report.data.feedback.overallScore === 'number');

    const del = await req(`/api/interviews/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.equal(del.status, 204);
  });

  it('Loads Question Bank, toggles bookmark, and fetches dashboard stats', async () => {
    const qRes = await req('/api/questions?topic=JavaScript', {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.equal(qRes.status, 200);
    assert.ok(qRes.data.questions.length > 0);

    const qId = qRes.data.questions[0]._id;
    const bm = await req(`/api/questions/${qId}/bookmark`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ mode: 'bookmark' })
    });
    assert.equal(bm.status, 200);
    assert.equal(bm.data.bookmarked, true);

    const dash = await req('/api/dashboard/stats', {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.stats.bookmarkedQuestions, 1);
  });
});
