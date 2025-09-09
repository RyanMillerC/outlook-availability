console.log("Ryan's script loaded!");

document.addEventListener("DOMContentLoaded", async () => {
  console.log("Ryan's script - DOMContentLoaded");
  const startTime = "9:00 AM"; // Earliest daily availability
  const endTime = "4:00 PM";   // Latest daily availability

  function roundDown30(mins) {
    return Math.floor(mins / 30) * 30;
  }

  function roundUp30(mins) {
    return Math.ceil(mins / 30) * 30;
  }

  function timeToMinutes(t) {
    const match = t.match(/(\d{1,2}):(\d{2}) (AM|PM)/);
    if (!match) return NaN;
    const [, hour, minute, ampm] = match;
    let h = parseInt(hour);
    const m = parseInt(minute);
    if (ampm === "PM" && h !== 12) h += 12;
    if (ampm === "AM" && h === 12) h = 0;
    return h * 60 + m;
  }

  function minutesToTime(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const ampm = h >= 12 ? "PM" : "AM";
    const hr = h % 12 || 12;
    return `${hr}:${m.toString().padStart(2, "0")} ${ampm}`;
  }

  const busy = {};
  const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

  const elements = [...document.querySelectorAll("*")].filter(
    el => el.getAttribute("aria-label")?.match(/\d{1,2}:\d{2} (AM|PM) to \d{1,2}:\d{2} (AM|PM)/)
  );

  console.log(elements);

  elements.forEach(el => {
    const aria = el.getAttribute("aria-label");
    const parts = aria.split(", ").map(p => p.trim());

    const timePart = parts.find(p =>
      /\d{1,2}:\d{2} (AM|PM) to \d{1,2}:\d{2} (AM|PM)/.test(p)
    );

    const dayIndex = parts.findIndex(p =>
      /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/.test(p)
    );

    if (!timePart || dayIndex < 0 || !parts[dayIndex + 1] || !parts[dayIndex + 2]) return;

    const label = `${parts[dayIndex]}, ${parts[dayIndex + 1]} ${parts[dayIndex + 2]}`;
    const [startStr, endStr] = timePart.split(" to ");
    const start = timeToMinutes(startStr);
    const end = timeToMinutes(endStr);
    if (isNaN(start) || isNaN(end)) return;

    if (!busy[label]) busy[label] = [];
    busy[label].push([start, end]);
  });

  const workStart = timeToMinutes(startTime);
  const workEnd = timeToMinutes(endTime);
  const lines = [];

  Object.keys(busy)
    .sort((a, b) => new Date(a.split(", ")[1]) - new Date(b.split(", ")[1]))
    .forEach(label => {
      const dayName = label.split(",")[0];
      if (!weekdays.includes(dayName)) return;

      const dayBusy = busy[label].sort((a, b) => a[0] - b[0]);
      const merged = [];

      for (const [start, end] of dayBusy) {
        if (!merged.length || start > merged[merged.length - 1][1]) {
          merged.push([start, end]);
        } else {
          merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], end);
        }
      }

      const slots = [];
      let cur = workStart;

      for (const [start, end] of merged) {
        if (start > cur) {
          const freeStart = Math.max(cur, workStart);
          const freeEnd = Math.min(start, workEnd);
          const roundedStart = roundUp30(freeStart);
          const roundedEnd = roundDown30(freeEnd);
          if (roundedEnd > roundedStart) {
            slots.push([roundedStart, roundedEnd]);
          }
        }
        cur = Math.max(cur, end);
      }

      if (cur < workEnd) {
        const roundedStart = roundUp30(cur);
        const roundedEnd = roundDown30(workEnd);
        if (roundedEnd > roundedStart) {
          slots.push([roundedStart, roundedEnd]);
        }
      }

      if (slots.length) {
        const formatted = slots
          .map(([s, e]) => `${minutesToTime(s)}–${minutesToTime(e)}`)
          .join(",  ");
        lines.push({ label, formatted });
      }
    });

  // Build single output string with styling placeholders
  let output = "My availability is -\n\n";

  const styleBold = "font-weight: bold;";
  const styleNormal = "font-weight: normal;";

  const parts = [];
  lines.forEach(({ label, formatted }) => {
    parts.push(`%c${label}:%c ${formatted}`);
  });

  console.log(lines);

  // Compose styles array: alternating bold, normal
  const styles = [];
  for (let i = 0; i < lines.length; i++) {
    styles.push(styleBold, styleNormal);
  }

  console.log(output + parts.join("\n"), ...styles);

  //const pre = document.getElementById('output');
  //pre.textContent = output.replace(/%c/g, '');
  //pre.textContent = (output + parts.join("\n")).replace(/%c/g, '');
});
