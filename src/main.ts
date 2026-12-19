import {
  band,
  chrome,
  counters,
  depth,
  enter,
  marquee,
  media,
  menu,
  parallax,
  playWhenVisible,
  pointer,
  reveals,
  services,
  splitHeadings,
  statement,
  steps,
  tour,
} from "./effects";
import { startScroll } from "./scroll";

// DOM changes first, then effects. `services` is registered first because it sets the
// height of its section, which moves everything below it.
splitHeadings();
media();
services();
tour();
statement();
steps();
band();
parallax();
depth();
marquee();
chrome();
startScroll();

enter();
reveals();
counters();
playWhenVisible();
menu();
pointer();

for (const el of document.querySelectorAll("[data-year]")) el.textContent = String(new Date().getFullYear());

// Tells the stall guard in index.html that the script is running.
document.documentElement.setAttribute("data-ready", "");
