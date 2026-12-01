interface ProgressRingProps {
  completionPercentage: number;
  sizeInPixels?: number;
  strokeWidthInPixels?: number;
}

/** A circular progress indicator with the percentage in the middle. Animates when it first appears. */
export function ProgressRing({ completionPercentage, sizeInPixels = 84, strokeWidthInPixels = 8 }: ProgressRingProps) {
  const clampedPercentage = Math.max(0, Math.min(100, completionPercentage));
  const radius = (sizeInPixels - strokeWidthInPixels) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="progress-ring" style={{ width: sizeInPixels, height: sizeInPixels }} role="img" aria-label={`${clampedPercentage}% complete`}>
      <svg width={sizeInPixels} height={sizeInPixels} viewBox={`0 0 ${sizeInPixels} ${sizeInPixels}`}>
        <circle className="progress-ring__track" cx={sizeInPixels / 2} cy={sizeInPixels / 2} r={radius} strokeWidth={strokeWidthInPixels} fill="none" />
        <circle
          className="progress-ring__fill"
          cx={sizeInPixels / 2}
          cy={sizeInPixels / 2}
          r={radius}
          strokeWidth={strokeWidthInPixels}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clampedPercentage / 100)}
          transform={`rotate(-90 ${sizeInPixels / 2} ${sizeInPixels / 2})`}
        />
      </svg>
      <span className="progress-ring__label">{clampedPercentage}%</span>
    </div>
  );
}
