import { Sparkles, AlertTriangle, Bot } from 'lucide-react';

export default function AICard({ title, content, type = 'info', aiUsed = true, disclaimer }) {
  const colors = {
    info: 'bg-blue-50 border-blue-200 text-blue-900',
    warning: 'bg-orange-50 border-orange-200 text-orange-900',
    critical: 'bg-red-50 border-red-200 text-red-900',
    success: 'bg-green-50 border-green-200 text-green-900',
  };

  return (
    <div className={`rounded-xl border p-4 ${colors[type]}`}>
      <div className="flex items-start gap-2">
        <div className="mt-0.5">
          {type === 'warning' || type === 'critical' ? <AlertTriangle className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-sm font-semibold">{title}</p>
            {!aiUsed && <span className="text-xs bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded">Rule-based</span>}
            {aiUsed && <span className="text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded flex items-center gap-1"><Bot className="w-3 h-3" />AI</span>}
          </div>
          <p className="text-sm leading-relaxed">{content}</p>
          {disclaimer && <p className="text-xs mt-2 opacity-70 italic">{disclaimer}</p>}
        </div>
      </div>
    </div>
  );
}
