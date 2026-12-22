import {
  lazy,
  Suspense,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { totalStat } from '@assets/index';
import { loadSvgComponent } from '@/utils/svgUtils';
import useActivities from '@/hooks/useActivities';
import { RunIds } from '@/utils/utils';

const GridSvg = lazy(() => loadSvgComponent(totalStat, './grid.svg'));
const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

type DailyRecords = Record<string, { distance: number; ids: number[] }>;

// Match the original generated calendar: blue <=10km, yellow-to-red >10km,
// red >=20km. The warm gradient uses the complete daily distance range.
const activityColor = (distance: number, min: number, max: number) => {
  if (distance >= 20) return '#ff0000';
  if (distance <= 10) return '#4dd2ff';
  const fraction = max > min ? (distance - min) / (max - min) : 0;
  return `rgb(255, ${Math.round(255 * (1 - fraction))}, 0)`;
};

const smallScreen = window.matchMedia('(max-width: 700px)');
const subscribeToLayout = (onChange: () => void) => {
  smallScreen.addEventListener('change', onChange);
  return () => smallScreen.removeEventListener('change', onChange);
};

const CalendarChart = ({
  year,
  compact,
  latestDay,
  daily,
  selectedDay,
  setSelectedDay,
  minDistance,
  maxDistance,
}: {
  year: string;
  daily: DailyRecords;
  selectedDay: string;
  setSelectedDay: (_day: string) => void;
  minDistance: number;
  maxDistance: number;
  compact: boolean;
  latestDay?: string;
}) => {
  const strip = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLButtonElement>(null);
  const targetDay = selectedDay || latestDay;
  useLayoutEffect(() => {
    const viewport = strip.current;
    const day = target.current;
    if (!compact || !viewport || !day) return;

    // Keep the last run near the right edge. Picking a visible day should not move the strip.
    const reveal = () => {
      const left = day.offsetLeft;
      const right = left + day.offsetWidth;
      const width = viewport.clientWidth;
      if (selectedDay) {
        if (left < viewport.scrollLeft || right > viewport.scrollLeft + width) {
          viewport.scrollLeft = left - (width - day.offsetWidth) / 2;
        }
        return;
      }
      // Leave context after the latest run and avoid slicing through a month name.
      const start = Math.min(viewport.scrollWidth, right + 40) - width;
      const labels = viewport.querySelectorAll<HTMLElement>(
        '.calendar-months span'
      );
      const clipped = Array.from(labels).find(
        (label) =>
          label.offsetLeft < start &&
          label.offsetLeft + label.scrollWidth > start
      );
      viewport.scrollLeft = clipped
        ? Math.max(right - width + 4, clipped.offsetLeft - 4)
        : start;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [compact, selectedDay, latestDay]);

  const start = new Date(Number(year), 0, 1, 12);
  const end = new Date(Number(year) + 1, 0, 1, 12);
  const offset = (start.getDay() + 6) % 7;
  const dayCount = Math.round((end.getTime() - start.getTime()) / 86400000);
  const total = Math.ceil((dayCount + offset) / 7) * 7;
  const cells = Array.from({ length: total }, (_, index) => {
    const date = new Date(Number(year), 0, index - offset + 1, 12);
    if (date < start || date >= end) return null;
    const key = dateKey(date);
    const entry = daily[key];
    return {
      key,
      entry,
      color: entry
        ? activityColor(entry.distance, minDistance, maxDistance)
        : undefined,
    };
  });
  const weeks = total / 7;
  const columns = {
    gridTemplateColumns: `repeat(${weeks}, var(--week-size, minmax(0, 1fr)))`,
  };
  return (
    <div className="calendar-chart">
      <div className="calendar-weekdays" aria-hidden="true">
        <span>一</span>
        <span>三</span>
        <span>五</span>
        <span>日</span>
      </div>
      <div
        className="calendar-scroll"
        ref={strip}
        tabIndex={compact ? 0 : undefined}
        role="group"
        aria-label={
          compact ? `${year} 年活动日历，可左右滑动` : `${year} 年活动日历`
        }
      >
        <div className="calendar-months" style={columns}>
          {Array.from({ length: 12 }, (_, month) => {
            const day = Math.round(
              (new Date(Number(year), month, 1, 12).getTime() -
                start.getTime()) /
                86400000
            );
            return (
              <span
                key={month}
                style={{
                  gridColumnStart: Math.floor((day + offset) / 7) + 1,
                }}
              >
                {month + 1}月
              </span>
            );
          })}
        </div>
        <div className="calendar-grid" style={columns}>
          {cells.map((cell, index) =>
            cell ? (
              <button
                key={cell.key}
                ref={cell.key === targetDay ? target : undefined}
                type="button"
                className="calendar-cell"
                style={{ background: cell.color ?? 'var(--heat-0)' }}
                disabled={!cell.entry}
                aria-pressed={selectedDay === cell.key}
                aria-label={`${cell.key}，${cell.entry ? `${cell.entry.ids.length} 次活动，${cell.entry.distance.toFixed(1)} 公里` : '无记录'}`}
                title={`${cell.key} · ${cell.entry ? cell.entry.distance.toFixed(1) + ' 公里' : '无记录'}`}
                onClick={() => setSelectedDay(cell.key)}
              />
            ) : (
              <span key={`empty-${index}`} />
            )
          )}
        </div>
      </div>
    </div>
  );
};

const SVGStat = ({
  locateActivity,
}: {
  locateActivity: (_ids: RunIds) => void;
}) => {
  const { activities, years, thisYear } = useActivities();
  const compact = useSyncExternalStore(
    subscribeToLayout,
    () => smallScreen.matches
  );
  const [year, setYear] = useState(thisYear);
  const [showRoutes, setShowRoutes] = useState(true);
  const [selectedDay, setSelectedDay] = useState('');
  const daily = useMemo(() => {
    const result: Record<string, { distance: number; ids: number[] }> = {};
    activities.forEach((activity) => {
      const date = activity.start_date_local.slice(0, 10);
      result[date] ||= { distance: 0, ids: [] };
      result[date].distance += activity.distance / 1000;
      result[date].ids.push(activity.run_id);
    });
    return result;
  }, [activities]);
  const yearRuns = activities.filter(
    (activity) => year === 'all' || activity.start_date_local.startsWith(year)
  );
  const distance =
    yearRuns.reduce((sum, activity) => sum + activity.distance, 0) / 1000;
  const distances = Object.values(daily).map((entry) => entry.distance);
  const minDistance = Math.min(...distances);
  const maxDistance = Math.max(...distances);
  const recordedDays = useMemo(
    () => Object.keys(daily).sort().reverse(),
    [daily]
  );
  const datePicker = (item: string) => (
    <select
      aria-label={`${item} 年有记录的日期`}
      value={selectedDay.startsWith(item) ? selectedDay : ''}
      onChange={(event) => setSelectedDay(event.target.value)}
    >
      <option value="">选择日期</option>
      {recordedDays
        .filter((day) => day.startsWith(item))
        .map((day) => (
          <option key={day} value={day}>
            {Number(day.slice(5, 7))}月{Number(day.slice(8))}日
          </option>
        ))}
    </select>
  );
  return (
    <section
      id="svgStat"
      className={`history-section${year === 'all' ? ' all-years' : ''}`}
    >
      <div className="calendar-panel">
        <div className="section-toolbar">
          <h2>活动日历</h2>
          <div className="calendar-year">
            {compact && year !== 'all' && datePicker(year)}
            <select
              aria-label="选择日历年份"
              value={year}
              onChange={(event) => {
                setYear(event.target.value);
                setSelectedDay('');
              }}
            >
              <option value="all">全部年份</option>
              {years.map((item) => (
                <option key={item} value={item}>
                  {item} 年
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="calendar-metrics">
          <span>
            <strong>
              {distance.toLocaleString('zh-CN', { maximumFractionDigits: 1 })}
            </strong>{' '}
            公里
          </span>
          <span>
            <strong>{yearRuns.length}</strong> 次活动
          </span>
          <span>
            <strong>
              {
                recordedDays.filter(
                  (key) => year === 'all' || key.startsWith(year)
                ).length
              }
            </strong>{' '}
            天有记录
          </span>
        </div>
        {(year === 'all' ? years : [year]).map((item) => {
          const selected = selectedDay.startsWith(item)
            ? daily[selectedDay]
            : undefined;
          return (
            <section
              key={item}
              className="calendar-year-block"
              aria-label={`${item} 年热力图`}
            >
              {year === 'all' && (
                <div className="calendar-year">
                  <h3>{item} 年</h3>
                  {compact && datePicker(item)}
                </div>
              )}
              <CalendarChart
                compact={compact}
                latestDay={recordedDays.find((date) => date.startsWith(item))}
                year={item}
                daily={daily}
                selectedDay={selected ? selectedDay : ''}
                setSelectedDay={setSelectedDay}
                minDistance={minDistance}
                maxDistance={maxDistance}
              />
              <div className="calendar-selection" aria-live="polite">
                {selected && (
                  <>
                    <span>
                      {selectedDay} · {selected.ids.length} 次活动 ·{' '}
                      {selected.distance.toFixed(1)} 公里
                    </span>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => locateActivity(selected.ids)}
                    >
                      查看日志 ↗
                    </button>
                  </>
                )}
              </div>
            </section>
          );
        })}
        <div className="calendar-footer">
          <span className="calendar-hint">
            {compact ? '左右滑动，点选日期' : '点击彩色日期查看记录'}
          </span>
          <span
            className="calendar-legend"
            aria-label="每日累计距离：蓝色不超过10公里，黄橙色超过10且小于20公里，红色20公里及以上"
          >
            <span>
              <i style={{ background: '#4dd2ff' }} />
              ≤10 km
            </span>
            <span>
              <i style={{ background: '#ffc400' }} />
              10–20 km
            </span>
            <span>
              <i style={{ background: '#ff0000' }} />
              ≥20 km
            </span>
          </span>
        </div>
      </div>
      <details
        className="route-gallery"
        open={showRoutes}
        onToggle={(event) => setShowRoutes(event.currentTarget.open)}
      >
        <summary>
          长距离路线<span>历年 10 公里以上的记录</span>
        </summary>
        {showRoutes && (
          <Suspense fallback={<p className="loading-note">正在加载路线图…</p>}>
            {/* Crop the generated 200 × 300 poster above the tracks at y=30.
                Override its print dimensions so the new viewBox sets the height. */}
            <GridSvg
              className="route-mosaic"
              viewBox="0 28 200 272"
              width="100%"
              height="auto"
            />
          </Suspense>
        )}
      </details>
    </section>
  );
};
export default SVGStat;
