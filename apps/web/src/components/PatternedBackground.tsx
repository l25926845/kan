const PatternedBackground = () => (
  <div className="absolute inset-0 h-full w-full overflow-hidden">
    {/* Aurora blobs follow the active accent theme (CSS variables). */}
    <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-accent-500/15 blur-3xl dark:bg-accent-400/10" />
    <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-accent-700/15 blur-3xl dark:bg-accent-600/10" />
    <div className="absolute right-1/4 top-1/3 h-72 w-72 rounded-full bg-accent-300/10 blur-3xl dark:bg-accent-500/10" />
    <svg className="h-full w-full">
      <pattern
        id="pattern"
        x="10"
        y="10"
        width="14.423223834988539"
        height="14.423223834988539"
        patternUnits="userSpaceOnUse"
        patternTransform="translate(-0.45072574484339184,-0.45072574484339184)"
      >
        <circle
          cx="0.45072574484339184"
          cy="0.45072574484339184"
          r="0.45072574484339184"
          fill="#3e3e3e"
        ></circle>
      </pattern>
      <rect x="0" y="0" width="100%" height="100%" fill="url(#pattern)"></rect>
    </svg>
  </div>
);

export default PatternedBackground;
