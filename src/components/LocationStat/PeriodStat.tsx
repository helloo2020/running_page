import { useState } from 'react';
import { Link } from 'react-router-dom';
import useActivities from '@/hooks/useActivities';
import { distanceBands, timePeriods } from '@/utils/activityGroups';

const longestFirst = [...distanceBands]
  .reverse()
  .map(({ id, rangeLabel }) => ({ id, label: rangeLabel }));

const PeriodStat = () => {
  const [byDistance, setByDistance] = useState(true);
  const { activities, distanceCounts, periodCounts } = useActivities();
  const groups = byDistance ? longestFirst : timePeriods;
  const counts = byDistance ? distanceCounts : periodCounts;

  return (
    <section className="stat-section">
      <div className="section-toolbar">
        <h2>运动类型</h2>
        <div
          className="log-type log-segment"
          role="group"
          aria-label="运动分类方式"
        >
          <button
            type="button"
            aria-pressed={byDistance}
            onClick={() => setByDistance(true)}
          >
            距离
          </button>
          <button
            type="button"
            aria-pressed={!byDistance}
            onClick={() => setByDistance(false)}
          >
            时段
          </button>
        </div>
      </div>
      <ul className="activity-breakdown" aria-live="polite">
        {groups.map(({ id, label }) => {
          const count = counts[id] || 0;
          const filter: Record<string, string> = byDistance
            ? { view: 'distance', distance: id }
            : { period: id };
          const params = new URLSearchParams({
            year: 'all',
            type: 'all',
            ...filter,
          });
          return (
            <li key={id}>
              <Link to={`/log?${params}`}>
                <span>{label}</span>
                <span className="activity-track" aria-hidden="true">
                  {count > 0 && (
                    <span
                      style={{ width: `${(100 * count) / activities.length}%` }}
                    />
                  )}
                </span>
                <span>{count} 次</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default PeriodStat;
