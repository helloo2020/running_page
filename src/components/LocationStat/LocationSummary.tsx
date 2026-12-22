import useActivities from '@/hooks/useActivities';

const LocationSummary = () => {
  const { activities, totalMeters, years, countries, provinces, cities } =
    useActivities();
  const places = [
    { label: '跑步年数', value: years.length },
    { label: '国家', value: countries.length },
    { label: '省份', value: provinces.length },
    { label: '城市', value: Object.keys(cities).length },
  ];
  return (
    <section className="stat-section lifetime-summary">
      <div className="summary-heading">
        <h2>我的统计</h2>
        {years.length > 0 && (
          <span>
            {years.length > 1 ? `${years[years.length - 1]} — ` : ''}
            {years[0]}
          </span>
        )}
      </div>
      <dl className="lifetime-totals">
        <div>
          <dt className="sr-only">总里程</dt>
          <dd>
            {(totalMeters / 1000).toLocaleString('zh-CN', {
              maximumFractionDigits: 1,
            })}
            <span>公里</span>
          </dd>
        </div>
        <div>
          <dt className="sr-only">总次数</dt>
          <dd>
            {activities.length.toLocaleString('zh-CN')}
            <span>次</span>
          </dd>
        </div>
      </dl>
      <dl className="lifetime-places">
        {places.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

export default LocationSummary;
