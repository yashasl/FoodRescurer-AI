const styles = {
  CRITICAL: 'bg-red-100 text-red-800 border border-red-200',
  URGENT: 'bg-orange-100 text-orange-800 border border-orange-200',
  NORMAL: 'bg-green-100 text-green-800 border border-green-200',
};

const dots = {
  CRITICAL: 'bg-red-500 animate-pulse',
  URGENT: 'bg-orange-500 animate-pulse',
  NORMAL: 'bg-green-500',
};

export default function UrgencyBadge({ level = 'NORMAL', size = 'sm' }) {
  const text = size === 'xs' ? 'text-xs px-1.5 py-0.5' : 'text-xs px-2.5 py-1';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-medium ${text} ${styles[level] || styles.NORMAL}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dots[level] || dots.NORMAL}`} />
      {level}
    </span>
  );
}
