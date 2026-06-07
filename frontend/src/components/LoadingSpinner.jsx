function LoadingSpinner({ size = 'md', text = '' }) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className={`${sizeClasses[size]} border-4 border-jpcs-blue-100 border-t-jpcs-cyan rounded-full animate-spin`}
        role="status"
        aria-label="Loading"
      />
      {text && <p className="text-jpcs-gray-dark text-sm font-medium">{text}</p>}
    </div>
  );
}

export default LoadingSpinner;
