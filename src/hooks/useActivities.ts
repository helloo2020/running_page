import { locationForRun } from '@/utils/utils';
import { distanceBandFor, periodForStart } from '@/utils/activityGroups';
import activities from '@/static/activities.json';

const summarizeActivities = () => {
  const cities: Record<string, number> = {};
  const countryCities: Record<string, Record<string, number>> = {};
  const countryDistances: Record<string, number> = {};
  const periodCounts: Record<string, number> = {};
  const distanceCounts: Record<string, number> = {};
  let totalMeters = 0;
  const provinces: Set<string> = new Set();
  const countries: Set<string> = new Set();
  const years = new Set<string>();

  activities.forEach((run) => {
    const location = locationForRun(run);

    totalMeters += run.distance;
    const period = periodForStart(run.start_date_local);
    periodCounts[period] = (periodCounts[period] || 0) + 1;
    const band = distanceBandFor(run.distance);
    if (band) distanceCounts[band.id] = (distanceCounts[band.id] || 0) + 1;

    const { city, province, country } = location;
    const countryName = country || (province || city ? '中国' : '');
    if (countryName) {
      countries.add(countryName);
      countryCities[countryName] ||= {};
      countryDistances[countryName] =
        (countryDistances[countryName] || 0) + run.distance;
    }

    // drop only one char city
    if (city.length > 1) {
      cities[city] = cities[city] ? cities[city] + run.distance : run.distance;
      if (countryName) {
        countryCities[countryName][city] = countryCities[countryName][city]
          ? countryCities[countryName][city] + run.distance
          : run.distance;
      }
    }
    if (province) provinces.add(province);
    const year = run.start_date_local.slice(0, 4);
    years.add(year);
  });

  const yearsArray = [...years].sort().reverse();

  return {
    activities,
    years: yearsArray,
    countries: [...countries],
    provinces: [...provinces],
    cities,
    countryCities,
    countryDistances,
    totalMeters,
    periodCounts,
    distanceCounts,
    thisYear: yearsArray[0] || '',
  };
};

// The activity snapshot is static for the lifetime of this page.
const summary = summarizeActivities();
const useActivities = () => summary;
export default useActivities;
