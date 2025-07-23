import time
from collections import defaultdict
from datetime import datetime

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options

# --- Setup ---
options = Options()
options.add_argument("--start-maximized")
options.add_argument("--user-data-dir=/home/ryan/.config/google-chrome")
options.add_argument("--profile-directory=Default")
driver = webdriver.Chrome(options=options)

driver.get("https://outlook.office.com/calendar/view/week")
input("Log in and press Enter once calendar is visible...")

# --- Scrape events ---
time.sleep(3)  # wait for event DOM to render

events = driver.find_elements(By.CSS_SELECTOR, '[data-chrome-event]')

busy = defaultdict(list)
for event in events:
    aria = event.get_attribute("aria-label")
    if not aria:
        continue
    # Example: "Meeting with Bob, Monday, 9:00 AM to 10:00 AM"
    match = None
    try:
        parts = aria.split(", ")
        day = parts[1]
        times = parts[2].replace(" to ", "–")
        busy[day].append(times)
    except Exception:
        continue

# --- Build table ---
days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
print("| Day       | Busy Times |")
print("|-----------|-------------|")
for day in days:
    times = ", ".join(busy[day]) if busy[day] else "Available all day"
    print(f"| {day:<9} | {times} |")

driver.quit()

