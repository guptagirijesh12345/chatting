import React, { useEffect, useState } from 'react';
import { Save, Zap, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../lib/api';

export default function AdminSettings() {
  const [form, setForm] = useState({
    llmProvider: 'smart_fallback',
    llmApiKey: '',
    llmModel: 'gpt-4o-mini',
    llmBaseUrl: '',
    temperature: 0.85,
    enableNaturalTypingDelay: true,
    enableVoiceMessages: true,
    enableImageReplies: true,
    defaultRadiusKm: 100,
  });
  const [status, setStatus] = useState('');
  const [testResult, setTestResult] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest('/api/admin/settings')
      .then((data) => {
        if (data.settings) setForm((prev) => ({ ...prev, ...data.settings }));
      })
      .catch(console.error);
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus('');
    try {
      const data = await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setForm((prev) => ({ ...prev, ...data.settings }));
      setStatus('Settings saved successfully!');
    } catch (err) {
      setStatus(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTestResult({ loading: true });
    try {
      const res = await apiRequest('/api/admin/settings/test-llm', { method: 'POST' });
      setTestResult({ ok: true, text: `[${res.mode}] ${res.reply}` });
    } catch (err) {
      setTestResult({ ok: false, text: err.message });
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold">AI Brain &amp; Platform Settings</h2>
        <p className="text-sm text-zinc-400">
          Connect an external LLM API (OpenAI, Gemini, Groq, OpenRouter) or use the built-in Hinglish Human-like Engine
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-[#12121D] border border-white/10 rounded-2xl p-6 space-y-5"
      >
        {status && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm">
            {status}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">AI Brain Provider</label>
            <select
              value={form.llmProvider}
              onChange={(e) => setForm({ ...form, llmProvider: e.target.value })}
              className="w-full bg-[#090910] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm"
            >
              <option value="smart_fallback">Built-in Smart Hinglish Engine (No Key Needed)</option>
              <option value="openai">OpenAI (GPT-4o / GPT-4o-mini)</option>
              <option value="gemini">Google Gemini</option>
              <option value="groq">Groq (Llama 3.3 70B)</option>
              <option value="openrouter">OpenRouter</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Model Name</label>
            <input
              value={form.llmModel}
              onChange={(e) => setForm({ ...form, llmModel: e.target.value })}
              placeholder="gpt-4o-mini / gemini-2.0-flash"
              className="w-full bg-[#090910] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">LLM API Key</label>
            <input
              type="password"
              value={form.llmApiKey}
              onChange={(e) => setForm({ ...form, llmApiKey: e.target.value })}
              placeholder="sk-... or AIza..."
              className="w-full bg-[#090910] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Custom Base URL (Optional)
            </label>
            <input
              value={form.llmBaseUrl}
              onChange={(e) => setForm({ ...form, llmBaseUrl: e.target.value })}
              placeholder="https://api.openai.com/v1"
              className="w-full bg-[#090910] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Creativity / Temperature ({form.temperature})
            </label>
            <input
              type="range"
              min="0"
              max="1.2"
              step="0.05"
              value={form.temperature}
              onChange={(e) => setForm({ ...form, temperature: Number(e.target.value) })}
              className="w-full accent-pink-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Default Discovery Radius (km)
            </label>
            <input
              type="number"
              min={5}
              max={500}
              value={form.defaultRadiusKm}
              onChange={(e) => setForm({ ...form, defaultRadiusKm: Number(e.target.value) })}
              className="w-full bg-[#090910] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2">
          {[
            { key: 'enableNaturalTypingDelay', label: 'Natural human typing delay & read receipts' },
            { key: 'enableVoiceMessages', label: 'Allow AI voice note replies' },
            { key: 'enableImageReplies', label: 'Allow AI photo/selfie replies from gallery' },
          ].map((item) => (
            <label key={item.key} className="flex items-center gap-3 text-sm text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form[item.key])}
                onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                className="w-4 h-4 accent-pink-500 rounded"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white text-sm font-semibold flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>

          <button
            type="button"
            onClick={handleTest}
            className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-medium flex items-center gap-2"
          >
            <Zap className="w-4 h-4 text-amber-400" />
            Test AI Brain
          </button>
        </div>

        {testResult && !testResult.loading && (
          <div
            className={`px-4 py-3 rounded-xl border text-sm flex items-start gap-2 ${
              testResult.ok
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
            }`}
          >
            {testResult.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{testResult.text}</span>
          </div>
        )}
      </form>
    </div>
  );
}
