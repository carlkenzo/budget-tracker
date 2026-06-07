const ProgressBar = ({ amountPaid, totalDue }) => {
  const percentage = totalDue > 0 ? (amountPaid / totalDue) * 100 : 0;
  const cappedPercentage = Math.min(percentage, 100);

  const getProgressColor = (pct) => {
    if (pct === 0) return 'bg-gray-300';
    if (pct < 50) return 'bg-red-500';
    if (pct < 100) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'PHP',
    }).format(amount);
  };

  return (
    <div className="w-full">
      <div 
        className="relative w-full bg-gray-200 rounded-full h-4 overflow-hidden"
        title={`${formatAmount(amountPaid)} / ${formatAmount(totalDue)} (${cappedPercentage.toFixed(1)}%)`}
      >
        <div 
          className={`h-4 rounded-full transition-all duration-300 ${getProgressColor(cappedPercentage)}`}
          style={{ width: `${cappedPercentage}%` }}
        />
      </div>
      <div className="text-xs text-gray-600 mt-1 text-center">
        {cappedPercentage.toFixed(1)}%
      </div>
    </div>
  );
};

export default ProgressBar;
