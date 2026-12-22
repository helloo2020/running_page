// Disjoint ranges in meters; each measured distance belongs to exactly one band.
export const distanceBands = [
  { id: 'under5', rangeLabel: '不足 5 km', label: '<5 km', min: 0, max: 5000 },
  { id: '5to10', rangeLabel: '5–10 km', label: '5 km+', min: 5000, max: 10000 },
  {
    id: '10tohalf',
    rangeLabel: '10 km 至半马',
    label: '10 km+',
    min: 10000,
    max: 21097.5,
  },
  {
    id: 'halftofull',
    rangeLabel: '半马至全马',
    label: '半马+',
    min: 21097.5,
    max: 42195,
  },
  {
    id: 'fullplus',
    rangeLabel: '全马及以上',
    label: '全马+',
    min: 42195,
    max: Infinity,
  },
];
export const distanceBandFor = (meters: number) =>
  distanceBands.find(({ min, max }) => meters >= min && meters < max);

export const matchesDistance = (meters: number, band: string) => {
  const range = distanceBands.find((item) => item.id === band);
  return !range || range === distanceBandFor(meters);
};

export const timePeriods = [
  { id: 'morning', label: '清晨' },
  { id: 'midday', label: '午间' },
  { id: 'afternoon', label: '午后' },
  { id: 'evening', label: '傍晚' },
  { id: 'night', label: '夜晚' },
] as const;

export const getTimePeriod = (id: string | null) =>
  timePeriods.find((item) => item.id === id);

// Use the recorded local hour, independent of distance and viewer time zone.
export const periodForStart = (startDateLocal: string) => {
  const hour = Number(startDateLocal.slice(11, 13));
  if (hour >= 0 && hour <= 10) return 'morning';
  if (hour > 10 && hour <= 14) return 'midday';
  if (hour > 14 && hour <= 18) return 'afternoon';
  if (hour > 18 && hour <= 21) return 'evening';
  return 'night';
};
