import React from 'react';

interface RiskMeterProps {
  score: number;
  size?: number;
}

const RiskMeter: React.FC<RiskMeterProps> = ({ score, size = 160 }) => {
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  
  const getColor = () => {
    if (score <= 35) return 'hsl(var(--risk-low))';
    if (score <= 65) return 'hsl(var(--risk-medium))';
    return 'hsl(var(--risk-high))';
  };

  const getLabel = () => {
    if (score <= 35) return 'Low Risk';
    if (score <= 65) return 'Medium Risk';
    return 'High Risk';
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 100 100" className="transform -rotate-90">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
        <circle
          cx="50" cy="50" r={radius} fill="none"
          stroke={getColor()}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s ease-in-out', filter: `drop-shadow(0 0 6px ${getColor()})` }}
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center" style={{ width: size, height: size }}>
        <span className="font-mono text-3xl font-bold" style={{ color: getColor() }}>{score}</span>
        <span className="text-xs text-muted-foreground">{getLabel()}</span>
      </div>
    </div>
  );
};

export default RiskMeter;
