document.getElementById('formatButton').addEventListener('click', () => {
  navigator.clipboard.readText().then(text => {
    const name = "Ryan Miller";
    const startHour = 9;
    const endHour = 17;

    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'text/html');
    const cells = Array.from(doc.querySelectorAll('td'));

    const busy = [];

    for (const cell of cells) {
      const textContent = cell.textContent.trim();
      const lines = textContent.split('\n').map(line => line.trim()).filter(line => line !== '');
      if (lines.length >= 9 && (lines[7] === 'Busy' || lines[7] === 'Out of Office')) {
        const timeRange = lines[1];
        const day = lines[2];
        const month = lines[3];
        const year = lines[4];
        busy.push({ day, month, year, timeRange });
      }
    }

    const grouped = {};

    for (const entry of busy) {
      const key = `${entry.day}, ${entry.month} ${entry.year}`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(entry.timeRange);
    }

    const availability = {};
    const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() - baseDate.getDay() + 1); // Monday

    for (let i = 0; i < 5; i++) {
      const date = new Date(baseDate);
      date.setDate(baseDate.getDate() + i);
      const options = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
      const key = date.toLocaleDateString('en-US', options);
      const busyTimes = (grouped[key] || []).map(t => {
        const [start, end] = t.split(' to ');
        return { start, end };
      });

      busyTimes.sort((a, b) => new Date(`1970/01/01 ${a.start}`) - new Date(`1970/01/01 ${b.start}`));

      let available = [];
      let currentStart = `${startHour}:00 AM`;

      function toMinutes(str) {
        const [time, meridian] = str.split(' ');
        let [h, m] = time.split(':');
        if (!m) m = '00';
        h = parseInt(h, 10);
        m = parseInt(m, 10);
        if (meridian === 'PM' && h !== 12) h += 12;
        if (meridian === 'AM' && h === 12) h = 0;
        return h * 60 + m;
      }

      function fromMinutes(mins) {
        let h = Math.floor(mins / 60);
        let m = mins % 60;
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12;
        if (h === 0) h = 12;
        return `${h}:${m.toString().padStart(2, '0')} ${ampm}`;
      }

      for (const { start, end } of busyTimes) {
        const startMin = toMinutes(start);
        const currentMin = toMinutes(currentStart);
        if (startMin > currentMin) {
          available.push(`${fromMinutes(currentMin)}–${fromMinutes(startMin)}`);
        }
        currentStart = end;
      }

      const endMin = endHour * 60;
      const currentEndMin = toMinutes(currentStart);
      if (currentEndMin < endMin) {
        available.push(`${fromMinutes(currentEndMin)}–${fromMinutes(endMin)}`);
      }

      const displayKey = `${date.toLocaleDateString('en-US', { weekday: 'long' })}, ${date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`;
      availability[displayKey] = available;
    }

    let output = "My availability is -\n\n";
    for (const [date, times] of Object.entries(availability)) {
      if (times.length === 0) continue;
      output += `%c${date}:  %c${times.join(',  ')}\n`;
    }

    const pre = document.getElementById('output');
    pre.textContent = output.replace(/%c/g, '');
  });
});

