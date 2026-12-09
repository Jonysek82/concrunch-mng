const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isValidDateOnly = (value) => {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const getFestivalConfig = (env = process.env) => {
  const { FESTIVAL_START_DATE: startDate, FESTIVAL_END_DATE: endDate } = env;
  if (!isValidDateOnly(startDate) || !isValidDateOnly(endDate)) {
    throw new Error('FESTIVAL_START_DATE and FESTIVAL_END_DATE must be valid dates in YYYY-MM-DD format');
  }
  if (startDate > endDate) {
    throw new Error('FESTIVAL_START_DATE must be on or before FESTIVAL_END_DATE');
  }
  return { startDate, endDate };
};

const isFestivalDate = (value, config = getFestivalConfig()) =>
  isValidDateOnly(value) && value >= config.startDate && value <= config.endDate;

module.exports = { getFestivalConfig, isFestivalDate, isValidDateOnly };
