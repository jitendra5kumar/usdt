const getPeriodRange = (period = "All Time") => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  if (period === "Today") {
    return { start: startOfToday, end: now };
  }

  if (period === "Yesterday") {
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);
    return { start: startOfYesterday, end: startOfToday };
  }

  if (period === "This Week") {
    const startOfWeek = new Date(startOfToday);
    const day = startOfWeek.getDay();
    const diff = day === 0 ? 6 : day - 1; // Monday start
    startOfWeek.setDate(startOfWeek.getDate() - diff);
    return { start: startOfWeek, end: now };
  }

  return { start: null, end: null };
};

/**
 * Daily bonus cycle resets at 03:20 IST (UTC+05:30 => 21:50 UTC previous day).
 */
const getDailyBonusCycleBounds = () => {
  const now = new Date();
  // Convert current time to IST (+5:30 = 330 minutes)
  const istOffsetMs = 330 * 60 * 1000;
  const istNow = new Date(now.getTime() + istOffsetMs);

  const cycleStartIst = new Date(istNow);
  cycleStartIst.setUTCHours(3, 20, 0, 0);

  if (istNow < cycleStartIst) {
    cycleStartIst.setUTCDate(cycleStartIst.getUTCDate() - 1);
  }

  const cycleEndIst = new Date(cycleStartIst);
  cycleEndIst.setUTCDate(cycleEndIst.getUTCDate() + 1);

  const yyyy = cycleStartIst.getUTCFullYear();
  const mm = String(cycleStartIst.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(cycleStartIst.getUTCDate()).padStart(2, "0");
  const cycleDate = `${yyyy}-${mm}-${dd}`;

  return {
    cycleDate,
    startUtc: new Date(cycleStartIst.getTime() - istOffsetMs),
    endUtc: new Date(cycleEndIst.getTime() - istOffsetMs),
  };
};

module.exports = { getPeriodRange, getDailyBonusCycleBounds };
